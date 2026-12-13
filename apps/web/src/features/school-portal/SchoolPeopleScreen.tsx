"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ApiError } from "@keoshaa/core";
import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { DataTable, dataTableFeatures } from "@/components/ui/data-table";
import { recordFormFailure, fieldText } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { SchoolPage } from "./SchoolPage";
import {
  accountReference,
  useAddMember,
  useMembersPage,
  useMySchools,
  type Member,
} from "./school-api";
import { SCHOOL_PERM } from "./school-capabilities";
import { schoolPeopleColumns } from "./school-people-columns";
import { useSchoolCapabilities } from "./use-school-capabilities";
import { Panel, SchoolButton, SchoolTextInput } from "./school-ui";

const addSchema = z.object({
  account: z.string().trim().min(1, { error: "school.accountInvalid" }),
  title: z.string().trim().max(80),
});

type AddValues = z.infer<typeof addSchema>;

const emptyMembers: Member[] = [];

export function SchoolPeopleScreen({ organisationId }: { organisationId: string }) {
  const { locale, translate } = useMessages();
  const capabilities = useSchoolCapabilities(organisationId);
  const canManageStaff = capabilities.hasPermission(SCHOOL_PERM.manageStaff);
  const mine = useMySchools();
  const school = mine.data?.find((item) => item.organisation_id === organisationId);
  const [cursorStack, setCursorStack] = useState<(string | null)[]>([null]);
  const cursor = cursorStack[cursorStack.length - 1] ?? null;
  const members = useMembersPage(organisationId, cursor, true);
  const rows = members.data?.items ?? emptyMembers;
  const [adding, setAdding] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([]);

  const columns = schoolPeopleColumns({
    locale,
    translate,
    organisationId,
    canRemove: canManageStaff,
    onRemoved: () => setCursorStack([null]),
  });

  const table = useTable({
    features: dataTableFeatures,
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: (updater: Updater<SortingState>) => {
      setSorting(typeof updater === "function" ? updater(sorting) : updater);
    },
    getRowId: (row) => row.user_id,
  });

  return (
    <SchoolPage
      icon="accounts"
      title={translate("school.people")}
      description={translate("school.peopleSubtitle", { name: school?.name ?? "—" })}
      badge={
        <span className="rounded-full bg-success-tint px-2.5 py-0.75 text-tag font-semibold text-on-success-tint">
          {translate("school.apiReady")}
        </span>
      }
      actions={
        canManageStaff ? (
          <SchoolButton tone="primary" size="lg" onClick={() => setAdding((open) => !open)}>
            {translate("school.addSomeone")}
          </SchoolButton>
        ) : undefined
      }
    >
      <div className="rounded-xl bg-primary-tint px-4 py-3.5 text-caption text-on-primary-tint">
        {translate("school.peopleIntro")}
      </div>

      <Panel>
        {canManageStaff && adding ? (
          <AddPerson
            organisationId={organisationId}
            onAdded={() => {
              setAdding(false);
              setCursorStack([null]);
            }}
          />
        ) : null}
        {members.isPending ? (
          <p className="px-4.5 py-6 text-caption text-admin-soft">{translate("ui.loading")}</p>
        ) : members.isError ? (
          <p role="alert" className="px-4.5 py-6 text-caption text-admin-danger">
            {translate("state.errorMessage")}
          </p>
        ) : rows.length === 0 ? (
          <div className="px-4.5 py-6">
            <p className="font-semibold">{translate("school.emptyPeopleTitle")}</p>
            <p className="text-caption text-admin-soft">{translate("school.emptyPeopleBody")}</p>
          </div>
        ) : (
          <DataTable
            table={table}
            bare
            minWidth="min-w-190"
            fetching={members.isFetching && !members.isLoading}
            footer={
              <div className="flex flex-wrap items-center gap-3 border-t border-admin-rule bg-admin-subtle px-4.5 py-3">
                <p className="text-caption text-admin-soft">
                  {translate("school.showing", { count: String(rows.length) })}
                </p>
                <div className="ml-auto flex gap-1.5">
                  <SchoolButton
                    tone="quiet"
                    size="sm"
                    disabled={cursorStack.length <= 1 || members.isFetching}
                    onClick={() => setCursorStack((stack) => stack.slice(0, -1))}
                  >
                    {translate("school.previous")}
                  </SchoolButton>
                  <SchoolButton
                    tone="quiet"
                    size="sm"
                    disabled={!members.data?.nextCursor || members.isFetching}
                    onClick={() => {
                      const next = members.data?.nextCursor;
                      if (next) setCursorStack((stack) => [...stack, next]);
                    }}
                  >
                    {translate("school.next")}
                  </SchoolButton>
                </div>
              </div>
            }
          />
        )}
      </Panel>

      <Panel>
        <div className="border-b border-admin-rule px-5 py-4">
          <h2 className="text-body font-semibold">{translate("school.addingTitle")}</h2>
          <p className="text-caption text-admin-soft">{translate("school.addingBody")}</p>
        </div>
        <div className="bg-admin-note px-5 py-3.5 text-caption text-on-reward-tint">
          {translate("school.noInvite")}
        </div>
      </Panel>

      <Panel className="flex flex-col gap-2 px-5 py-4">
        <p className="text-micro font-semibold tracking-widest text-admin-soft uppercase">
          {translate("school.peopleReal")}
        </p>
        <p className="text-caption text-on-reward-tint">{translate("school.canDoNote")}</p>
      </Panel>
    </SchoolPage>
  );
}

function AddPerson({ organisationId, onAdded }: { organisationId: string; onAdded: () => void }) {
  const { locale, translate } = useMessages();
  const add = useAddMember(organisationId);
  const form = useForm<AddValues>({
    resolver: zodResolver(addSchema),
    defaultValues: { account: "", title: "" },
  });
  const errors = form.formState.errors;

  return (
    <form
      className="flex flex-col gap-3 border-b border-admin-rule px-5 py-4"
      onSubmit={form.handleSubmit(async (values) => {
        try {
          const account = accountReference(values.account);
          if (!account) {
            form.setError("account", { message: translate("school.accountInvalid") });
            return;
          }
          await add.mutateAsync({ account, title: values.title });
          form.reset();
          onAdded();
        } catch (error) {
          if (error instanceof ApiError && error.code === "USER_NOT_FOUND") {
            form.setError("account", { message: translate("school.noAccount") });
            return;
          }
          recordFormFailure(error, form.setError, translate, locale);
        }
      })}
    >
      <div className="flex flex-wrap items-end gap-3">
        <SchoolTextInput
          className="min-w-0 grow basis-65"
          label={translate("school.findAccount")}
          error={fieldText(errors.account?.message, translate)}
          {...form.register("account")}
        />
        <SchoolTextInput
          className="min-w-0 grow basis-50"
          label={translate("school.titleLabel")}
          placeholder={translate("school.titlePlaceholder")}
          maxLength={80}
          {...form.register("title")}
        />
        <SchoolButton type="submit" size="lg" pending={form.formState.isSubmitting}>
          {translate(errors.root?.type === "offline" ? "common.noConnection" : "school.findAndAdd")}
        </SchoolButton>
      </div>
      {errors.root?.message ? (
        <p role="alert" className="text-caption text-admin-danger">
          {errors.root.message}
        </p>
      ) : null}
    </form>
  );
}
