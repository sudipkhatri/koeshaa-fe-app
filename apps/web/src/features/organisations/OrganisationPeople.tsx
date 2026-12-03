"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { ChoiceField } from "@/components/ui/ChoiceField";
import { DataTable, dataTableFeatures } from "@/components/ui/data-table";
import { recordFormFailure, fieldText } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { flattenPages } from "@/lib/pagination";
import {
  organisationPeopleColumns,
  type OrganisationMemberRow,
} from "./organisation-people-columns";
import { LoadMore, QueryGate } from "@/components/admin/QueryGate";
import { lookupAccount, useAddMember, useMembers } from "./organisations-api";

const ROLES = ["school_admin", "school_staff"] as const;

const addSchema = z.object({
  account: z.string().trim().min(1, { error: "admin.accountInvalid" }),
  role: z.enum(ROLES),
  title: z.string().trim().max(80),
});

type AddValues = z.infer<typeof addSchema>;

const emptyMembers: OrganisationMemberRow[] = [];
const initialSorting: SortingState = [{ id: "joined_at", desc: true }];

export function OrganisationPeople({ organisationId }: { organisationId: string }) {
  const { locale, translate } = useMessages();
  const [adding, setAdding] = useState(false);
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const members = useMembers(organisationId, true);
  const rows = flattenPages(members.data);

  const columns = useMemo(
    () => organisationPeopleColumns({ locale, translate, organisationId }),
    [locale, organisationId, translate],
  );

  const table = useTable({
    features: dataTableFeatures,
    data: rows.length === 0 ? emptyMembers : rows,
    columns,
    state: { sorting },
    onSortingChange: (updater: Updater<SortingState>) => {
      setSorting(typeof updater === "function" ? updater(sorting) : updater);
    },
    getRowId: (row) => row.user_id,
  });

  return (
    <section
      id="people"
      className="overflow-hidden rounded-xl border border-admin-border bg-admin-surface"
    >
      <div className="flex flex-wrap items-center gap-3 border-b border-admin-rule px-6 py-4">
        <h2 className="grow text-body font-semibold">{translate("admin.people")}</h2>
        <AdminButton tone="quiet" aria-expanded={adding} onClick={() => setAdding((open) => !open)}>
          {translate("admin.addPerson")}
        </AdminButton>
      </div>
      {adding ? (
        <AddPerson organisationId={organisationId} onAdded={() => setAdding(false)} />
      ) : null}
      <QueryGate
        query={members}
        isEmpty={rows.length === 0}
        emptyTitle="admin.emptyPeople"
        emptyMessage="admin.emptyPeopleBody"
        inset
      >
        <DataTable
          table={table}
          bare
          roomy
          minWidth="min-w-140"
          fetching={members.isFetching && !members.isLoading}
        />
        <LoadMore
          hasNextPage={members.hasNextPage}
          pending={members.isFetchingNextPage}
          onLoad={() => void members.fetchNextPage()}
        />
      </QueryGate>
      <p className="px-6 pt-3 pb-4 text-caption text-admin-soft">{translate("admin.peopleNote")}</p>
    </section>
  );
}

function AddPerson({ organisationId, onAdded }: { organisationId: string; onAdded: () => void }) {
  const { locale, translate } = useMessages();
  const add = useAddMember(organisationId);
  const form = useForm<AddValues>({
    resolver: zodResolver(addSchema),
    defaultValues: { account: "", role: "school_staff", title: "" },
  });
  const role = useWatch({ control: form.control, name: "role" });
  const errors = form.formState.errors;

  return (
    <form
      className="flex flex-col gap-3 border-b border-admin-rule px-6 py-4"
      onSubmit={form.handleSubmit(async (values) => {
        try {
          const found = await lookupAccount(values.account);
          if ("error" in found) {
            form.setError("account", {
              message: translate(
                found.error === "invalid" ? "admin.accountInvalid" : "admin.noAccount",
              ),
            });
            return;
          }
          await add.mutateAsync({ user_id: found.id, role: values.role, title: values.title });
          form.reset();
          onAdded();
        } catch (error) {
          recordFormFailure(error, form.setError, translate, locale);
        }
      })}
    >
      <p className="text-caption text-admin-soft">{translate("admin.findAccountBody")}</p>
      <div className="flex flex-wrap items-end gap-3">
        <AdminTextInput
          className="grow basis-65"
          label={translate("admin.findAccount")}
          error={fieldText(errors.account?.message, translate)}
          {...form.register("account")}
        />
        <div className="w-full sm:w-50">
          <ChoiceField label={translate("admin.role")} {...form.register("role")} value={role}>
            {ROLES.map((item) => (
              <option key={item} value={item}>
                {translate(`admin.memberRole.${item}`)}
              </option>
            ))}
          </ChoiceField>
        </div>
        <AdminTextInput
          className="grow basis-50"
          label={translate("admin.titleLabel")}
          maxLength={80}
          {...form.register("title")}
        />
        <AdminButton type="submit" size="lg" pending={form.formState.isSubmitting}>
          {translate(errors.root?.type === "offline" ? "common.noConnection" : "admin.findAndAdd")}
        </AdminButton>
      </div>
      {errors.root?.message ? (
        <p role="alert" className="text-caption text-admin-danger">
          {errors.root.message}
        </p>
      ) : null}
    </form>
  );
}
