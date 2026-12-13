"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { components } from "@keoshaa/api-client";
import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";

import { DataTable, dataTableFeatures, useClientPager } from "@/components/ui/data-table";
import { StateView } from "@/components/ui/StateView";
import { recordFormFailure, fieldText } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { ApiNote } from "@/components/admin/ApiNote";
import { AdminPage } from "@/components/admin/AdminPage";
import { flattenPages } from "@/lib/pagination";
import { useSettingHistory, useSettings, useUpdateSetting } from "./settings-api";
import { QueryGate } from "@/components/admin/QueryGate";
import { settingKeySchema, settingValueSchema } from "./setting-schemas";
import { settingHistoryColumns, type SettingChangeRow } from "./setting-history-columns";

type Setting = components["schemas"]["SettingRead"];

const emptyChanges: SettingChangeRow[] = [];
const historySorting: SortingState = [{ id: "changed_at", desc: true }];

export function SettingScreen({ settingKey }: { settingKey: string }) {
  const valid = settingKeySchema.safeParse(settingKey).success;
  const settings = useSettings();
  const { translate } = useMessages();
  const setting = valid ? settings.data?.find((item) => item.key === settingKey) : undefined;
  const back = { href: "/admin/settings", label: translate("admin.settings") };

  if (!valid || (settings.isSuccess && !setting)) {
    return (
      <AdminPage
        icon="settings"
        description={translate("admin.pageInfo.setting")}
        title={translate("admin.settings")}
        back={back}
      >
        <StateView
          title={translate("admin.notFoundTitle")}
          message={translate("admin.notFoundBody")}
        />
      </AdminPage>
    );
  }

  return (
    <AdminPage title={setting?.key ?? translate("admin.settings")} back={back} gap="gap-5">
      <QueryGate
        query={settings}
        isEmpty={!setting}
        emptyTitle="admin.notFoundTitle"
        emptyMessage="admin.notFoundBody"
      >
        {setting ? <SettingDetail setting={setting} /> : null}
      </QueryGate>
    </AdminPage>
  );
}

function SettingDetail({ setting }: { setting: Setting }) {
  const { locale, translate } = useMessages();
  const update = useUpdateSetting(setting.key);
  const form = useForm<{ value: number }>({
    resolver: zodResolver(settingValueSchema(setting.minimum, setting.maximum)),
    values: { value: setting.value },
    resetOptions: { keepDirtyValues: true },
  });
  const errors = form.formState.errors;
  const offline = errors.root?.type === "offline";
  const atDefault = setting.value === setting.default && !form.formState.isDirty;

  async function save(value: number) {
    const saved = await update.mutateAsync(value);
    form.reset({ value: saved.value });
  }

  return (
    <div className="flex flex-wrap gap-5">
      <div className="flex min-w-0 grow-2 basis-110 flex-col gap-5">
        <section className="flex flex-col gap-4.5 rounded-2xl bg-admin-surface shadow-soft px-6 py-5.5">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-section font-bold">{translate("admin.whatItDoes")}</h2>
            <p className="max-w-prose text-admin-soft">{setting.description}</p>
          </div>
          <form
            className="flex flex-col gap-4.5"
            onSubmit={form.handleSubmit(async (values) => {
              try {
                await save(values.value);
              } catch (error) {
                recordFormFailure(error, form.setError, translate, locale);
              }
            })}
          >
            <div className="flex flex-wrap items-end gap-5">
              <AdminTextInput
                strong
                className="w-full sm:w-50"
                type="number"
                label={translate("admin.value")}
                hint={translate("admin.range", { min: setting.minimum, max: setting.maximum })}
                error={fieldText(errors.value?.message, translate)}
                {...form.register("value", { valueAsNumber: true })}
              />
              <Fact label={translate("admin.settingDefault")} value={String(setting.default)} />
              <Fact
                label={translate("admin.scope")}
                value={
                  setting.scope === "platform"
                    ? translate("admin.scopePlatform")
                    : (setting.scope ?? translate("admin.scopePlatform"))
                }
              />
            </div>
            {errors.root?.message ? (
              <p role="alert" className="text-caption text-admin-danger">
                {errors.root.message}
              </p>
            ) : null}
            {update.isSuccess && !form.formState.isDirty ? (
              <p role="status" className="text-caption text-admin-soft">
                {translate("admin.saved")}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2.5">
              <AdminButton type="submit" size="lg" pending={form.formState.isSubmitting}>
                {translate(offline ? "common.noConnection" : "admin.save")}
              </AdminButton>
              <AdminButton
                tone="quiet"
                size="lg"
                disabled={atDefault || update.isPending}
                onClick={() => {
                  void save(setting.default).catch((error: unknown) => {
                    recordFormFailure(error, form.setError, translate, locale);
                  });
                }}
              >
                {translate("admin.resetDefault")}
              </AdminButton>
            </div>
          </form>
        </section>
        <SettingHistory settingKey={setting.key} />
      </div>
      <section className="flex min-w-0 grow basis-70 flex-col gap-3 self-start rounded-2xl bg-admin-surface p-5 shadow-soft sm:p-7">
        <h2 className="text-section font-bold">{translate("admin.touches")}</h2>
        <ApiNote what={translate("admin.touchesWhat")} />
      </section>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 pb-5.5">
      <span className="text-caption font-semibold text-admin-ink">{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

function SettingHistory({ settingKey }: { settingKey: string }) {
  const { locale, translate } = useMessages();
  const history = useSettingHistory(settingKey, true);
  const changes = flattenPages(history.data);
  const [sorting, setSorting] = useState<SortingState>(historySorting);

  const columns = useMemo(() => settingHistoryColumns({ locale, translate }), [locale, translate]);

  const table = useTable({
    features: dataTableFeatures,
    data: changes.length === 0 ? emptyChanges : changes,
    columns,
    state: { sorting },
    onSortingChange: (updater: Updater<SortingState>) => {
      setSorting(typeof updater === "function" ? updater(sorting) : updater);
    },
    getRowId: (row) => `${row.changed_at}-${row.new_value}-${row.old_value}`,
  });
  const pager = useClientPager(table, {
    hasNextPage: Boolean(history.hasNextPage),
    isFetchingNextPage: history.isFetchingNextPage,
    fetchNextPage: history.fetchNextPage,
  });

  return (
    <section className="overflow-hidden rounded-2xl bg-admin-surface shadow-soft">
      <div className="border-b border-admin-rule px-6 py-4">
        <h2 className="text-section font-bold">{translate("admin.history")}</h2>
      </div>
      <QueryGate
        query={history}
        isEmpty={changes.length === 0}
        emptyTitle="admin.emptyHistory"
        emptyMessage="admin.emptyHistoryBody"
        inset
      >
        <DataTable
          table={table}
          bare
          roomy
          minWidth="min-w-140"
          pageWindow={pager.pageWindow}
          footer={pager.footer}
          fetching={history.isFetching && !history.isLoading}
        />
      </QueryGate>
    </section>
  );
}
