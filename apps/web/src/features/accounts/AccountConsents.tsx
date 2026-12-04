"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { ChoiceField } from "@/components/ui/ChoiceField";
import { DataTable, dataTableFeatures } from "@/components/ui/data-table";
import { recordFormFailure, fieldText } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { consentSchema, type ConsentValues } from "./account-schemas";
import { useConsents, useRecordConsent } from "./account-detail-api";
import { accountConsentsColumns, type ConsentRow } from "./account-consents-columns";
import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { QueryGate } from "@/components/admin/QueryGate";

const emptyConsents: ConsentRow[] = [];
const initialSorting: SortingState = [{ id: "given_at", desc: true }];

export function AccountConsents({ userId }: { userId: string }) {
  const { locale, translate } = useMessages();
  const consents = useConsents(userId);
  const rows = consents.data ?? emptyConsents;
  const [recording, setRecording] = useState(false);
  const [sorting, setSorting] = useState<SortingState>(initialSorting);

  const columns = useMemo(
    () => accountConsentsColumns({ locale, translate, userId }),
    [locale, translate, userId],
  );

  const table = useTable({
    features: dataTableFeatures,
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: (updater: Updater<SortingState>) => {
      setSorting(typeof updater === "function" ? updater(sorting) : updater);
    },
    getRowId: (row) => `${row.document}-${row.version}-${row.given_at}`,
  });

  return (
    <section className="overflow-hidden rounded-xl border border-admin-border bg-admin-surface">
      <div className="flex flex-wrap items-center gap-3 border-b border-admin-rule px-6 py-4">
        <h2 className="min-w-0 grow text-body font-semibold">{translate("admin.consents")}</h2>
        <AdminButton tone="quiet" onClick={() => setRecording((open) => !open)}>
          {translate("admin.recordConsent")}
        </AdminButton>
      </div>
      <QueryGate
        query={consents}
        isEmpty={rows.length === 0 && !recording}
        emptyTitle="admin.emptyConsents"
        emptyMessage="admin.emptyConsentsBody"
        inset
      >
        {rows.length > 0 ? (
          <DataTable
            table={table}
            bare
            roomy
            minWidth="min-w-160"
            fetching={consents.isFetching && !consents.isLoading}
          />
        ) : null}
      </QueryGate>
      {recording ? <RecordConsent userId={userId} onDone={() => setRecording(false)} /> : null}
    </section>
  );
}

function RecordConsent({ userId, onDone }: { userId: string; onDone: () => void }) {
  const { locale, translate } = useMessages();
  const record = useRecordConsent(userId);
  const form = useForm<ConsentValues>({
    resolver: zodResolver(consentSchema),
    defaultValues: { document: "terms", version: "", givenBy: "" },
  });
  const document = useWatch({ control: form.control, name: "document" });
  const errors = form.formState.errors;

  return (
    <form
      noValidate
      className="flex flex-col gap-3 border-t border-admin-rule px-6 py-4"
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await record.mutateAsync(values);
          form.reset();
          onDone();
        } catch (error) {
          recordFormFailure(error, form.setError, translate, locale);
        }
      })}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <ChoiceField
          label={translate("admin.document")}
          value={document}
          onChange={(event) =>
            form.setValue("document", event.target.value as ConsentValues["document"], {
              shouldDirty: true,
            })
          }
        >
          <option value="terms">{translate("admin.pageSlug.terms")}</option>
          <option value="privacy">{translate("admin.pageSlug.privacy")}</option>
        </ChoiceField>
        <AdminTextInput
          label={translate("admin.version")}
          error={fieldText(errors.version?.message, translate)}
          {...form.register("version")}
        />
        <AdminTextInput
          label={translate("admin.givenBy")}
          hint={translate("admin.givenByHint")}
          error={fieldText(errors.givenBy?.message, translate)}
          {...form.register("givenBy")}
        />
      </div>
      {errors.root?.message ? (
        <p role="alert" className="text-caption text-admin-danger">
          {errors.root.message}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2.5">
        <AdminButton type="submit" pending={form.formState.isSubmitting}>
          {translate(
            errors.root?.type === "offline" ? "common.noConnection" : "admin.recordConsent",
          )}
        </AdminButton>
        <AdminButton type="button" tone="quiet" onClick={onDone}>
          {translate("admin.cancel")}
        </AdminButton>
      </div>
    </form>
  );
}
