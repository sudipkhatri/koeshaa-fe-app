"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { ChoiceField } from "@/components/ui/ChoiceField";
import { fieldText, recordFormFailure } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { ApiNote, ApiTag } from "@/components/admin/ApiNote";
import { useAcademicYears } from "@/features/curriculum";
import { formatDay, formatPaisa } from "@/lib/format";
import { contractCreateSchema, type ContractCreateValues } from "./organisation-schemas";
import {
  currentContract,
  useOrganisationContracts,
  useOrganisationSeats,
  useRecordContract,
} from "./organisation-seats-api";
import { QueryGate } from "@/components/admin/QueryGate";

export function OrganisationContract({ organisationId }: { organisationId: string }) {
  const { locale, translate } = useMessages();
  const seats = useOrganisationSeats(organisationId, true);
  const contracts = useOrganisationContracts(organisationId, true);
  const [adding, setAdding] = useState(false);
  const summary = seats.data;
  const contract = currentContract(contracts.data, summary?.academic_year?.id);
  const held = summary?.used ?? 0;
  const total = summary?.seats ?? 0;
  const fill = total > 0 ? Math.min(100, Math.round((held / total) * 100)) : 0;
  const pending = seats.isPending || contracts.isPending;
  const failed = seats.error ?? contracts.error;

  return (
    <section
      id="contract"
      className="flex flex-col gap-4 rounded-xl border border-admin-border bg-admin-surface p-5"
    >
      <h2 className="text-body font-semibold">{translate("admin.contract")}</h2>
      <QueryGate
        query={{
          isPending: pending,
          error: failed,
          refetch: async () => {
            const [seatResult] = await Promise.all([seats.refetch(), contracts.refetch()]);
            return seatResult;
          },
        }}
        isEmpty={false}
        emptyTitle="admin.notFoundTitle"
        emptyMessage="admin.notFoundBody"
      >
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <span className="text-caption text-admin-soft">{translate("admin.seatsHeld")}</span>
            <span className="text-heading font-bold tabular-nums">
              {held}{" "}
              <span className="text-small font-normal text-admin-soft">
                {translate("admin.seatsOfTotal", { total })}
              </span>
            </span>
          </div>
          <span
            className="block h-2 overflow-hidden rounded-full bg-admin-rule"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={held}
            aria-label={translate("admin.seatsHeld")}
          >
            <span className="block h-full rounded-full bg-primary" style={{ width: `${fill}%` }} />
          </span>
        </div>
        <dl className="flex flex-col gap-3 border-t border-admin-rule pt-3.5">
          <div className="flex justify-between gap-3">
            <dt className="text-caption text-admin-soft">{translate("admin.academicYear")}</dt>
            <dd className="font-medium">
              {summary?.academic_year?.label ?? translate("admin.noAcademicYear")}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-caption text-admin-soft">{translate("admin.pricePerSeat")}</dt>
            <dd className="font-medium">
              {contract ? formatPaisa(contract.price_per_seat_paisa, locale) : "—"}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-caption text-admin-soft">{translate("admin.contractEnds")}</dt>
            <dd className="font-medium">
              {summary?.ends_on
                ? formatDay(summary.ends_on, locale)
                : contract?.ends_on
                  ? formatDay(contract.ends_on, locale)
                  : "—"}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-caption text-admin-soft">{translate("admin.invoice")}</dt>
            <dd className="flex items-center gap-2 font-medium">
              — <ApiTag />
            </dd>
          </div>
        </dl>
        {adding ? (
          <AddSeatsForm
            organisationId={organisationId}
            defaultYearId={summary?.academic_year?.id ?? null}
            onDone={() => setAdding(false)}
          />
        ) : (
          <AdminButton tone="quiet" size="lg" onClick={() => setAdding(true)}>
            {translate("admin.addSeats")}
          </AdminButton>
        )}
        <ApiNote what={translate("admin.invoiceWhat")} />
      </QueryGate>
    </section>
  );
}

function preferredYearId(
  yearList: { id: string; is_current: boolean }[],
  defaultYearId: string | null,
): string {
  return (
    yearList.find((year) => year.id === defaultYearId)?.id ??
    yearList.find((year) => year.is_current)?.id ??
    yearList[0]?.id ??
    ""
  );
}

function AddSeatsForm({
  organisationId,
  defaultYearId,
  onDone,
}: {
  organisationId: string;
  defaultYearId: string | null;
  onDone: () => void;
}) {
  const { locale, translate } = useMessages();
  const years = useAcademicYears();
  const record = useRecordContract(organisationId);
  const yearList = years.data ?? [];
  const yearId = preferredYearId(yearList, defaultYearId);
  const form = useForm<ContractCreateValues>({
    resolver: zodResolver(contractCreateSchema),
    defaultValues: { academic_year_id: yearId, seats: 1, price_rupees: 0 },
  });
  const academicYearId = useWatch({ control: form.control, name: "academic_year_id" });

  useEffect(() => {
    if (!yearId || form.getValues("academic_year_id")) return;
    form.setValue("academic_year_id", yearId);
  }, [yearId, form]);

  if (years.isPending) {
    return <p className="text-caption text-admin-soft">{translate("ui.loading")}</p>;
  }

  return (
    <form
      noValidate
      aria-label={translate("admin.addSeats")}
      className="flex flex-col gap-3 border-t border-admin-rule pt-3.5"
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await record.mutateAsync(values);
          onDone();
        } catch (error) {
          recordFormFailure(error, form.setError, translate, locale);
        }
      })}
    >
      <ChoiceField
        label={translate("admin.academicYear")}
        error={fieldText(form.formState.errors.academic_year_id?.message, translate)}
        {...form.register("academic_year_id")}
        value={academicYearId || yearId}
      >
        <option value="">{translate("admin.pickYear")}</option>
        {yearList.map((year) => (
          <option key={year.id} value={year.id}>
            {year.label}
          </option>
        ))}
      </ChoiceField>
      <div className="flex flex-wrap gap-3">
        <AdminTextInput
          className="grow basis-28"
          type="number"
          inputMode="numeric"
          min={1}
          max={5000}
          label={translate("admin.seats")}
          error={fieldText(form.formState.errors.seats?.message, translate)}
          {...form.register("seats", { valueAsNumber: true })}
        />
        <AdminTextInput
          className="grow basis-28"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          label={translate("admin.pricePerSeatNpr")}
          error={fieldText(form.formState.errors.price_rupees?.message, translate)}
          {...form.register("price_rupees", { valueAsNumber: true })}
        />
      </div>
      {form.formState.errors.root?.message ? (
        <p role="alert" className="text-caption text-admin-danger">
          {form.formState.errors.root.message}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2.5">
        <AdminButton type="submit" size="lg" pending={form.formState.isSubmitting}>
          {translate(
            form.formState.errors.root?.type === "offline"
              ? "common.noConnection"
              : "admin.addSeats",
          )}
        </AdminButton>
        <AdminButton tone="quiet" size="lg" onClick={onDone}>
          {translate("admin.cancel")}
        </AdminButton>
      </div>
    </form>
  );
}
