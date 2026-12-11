"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import { useMemo } from "react";

import { ChoiceField } from "@/components/ui/ChoiceField";
import {
  DataTable,
  dataTableFeatures,
  DataTableToolbar,
  SelectionBar,
  TableCard,
} from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { ApiNote } from "@/components/admin/ApiNote";
import { AdminPage } from "@/components/admin/AdminPage";
import { useSettings } from "./settings-api";
import { QueryGate } from "@/components/admin/QueryGate";
import { settingsColumns, type SettingRow } from "./settings-columns";
import { useSettingsTableStore, type SettingScopeFilter } from "./settings-table-store";

const SCOPE_OPTIONS = [
  { value: "" as const, label: "admin.allScopes" as const },
  { value: "platform" as const, label: "admin.scopePlatform" as const },
  { value: "grade_level" as const, label: "admin.scopeGrade" as const },
];

const emptySettings: SettingRow[] = [];

function settingScope(setting: SettingRow): string {
  return setting.scope ?? "platform";
}

export function SettingsScreen() {
  const { locale, translate } = useMessages();
  const queryClient = useQueryClient();
  const settings = useSettings();
  const search = useSettingsTableStore((s) => s.search);
  const scope = useSettingsTableStore((s) => s.scope);
  const sorting = useSettingsTableStore((s) => s.sorting);
  const setSearch = useSettingsTableStore((s) => s.setSearch);
  const setScope = useSettingsTableStore((s) => s.setScope);
  const setSorting = useSettingsTableStore((s) => s.setSorting);

  const needle = search.trim().toLowerCase();
  const filtering = needle !== "" || scope !== "";

  const rows = useMemo(() => {
    return (settings.data ?? emptySettings).filter((setting) => {
      if (scope !== "" && settingScope(setting) !== scope) return false;
      if (needle === "") return true;
      return (
        setting.key.toLowerCase().includes(needle) ||
        setting.description.toLowerCase().includes(needle)
      );
    });
  }, [needle, scope, settings.data]);

  const columns = useMemo(() => settingsColumns({ locale, translate }), [locale, translate]);

  const table = useTable({
    features: dataTableFeatures,
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: (updater: Updater<SortingState>) => {
      setSorting(typeof updater === "function" ? updater(sorting) : updater);
    },
    getRowId: (row) => row.key,
  });

  return (
    <AdminPage
      icon="settings"
      description={translate("admin.pageInfo.settings")}
      title={translate("admin.settings")}
      gap="gap-4"
    >
      <p className="max-w-prose text-admin-soft">{translate("admin.settingsIntro")}</p>
      <div className="flex flex-wrap items-end gap-3">
        <AdminTextInput
          className="grow basis-70"
          type="search"
          label={translate("admin.search")}
          placeholder={translate("admin.searchSettingsPlaceholder")}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div className="w-full sm:w-50">
          <ChoiceField
            label={translate("admin.scope")}
            value={scope}
            onChange={(event) => setScope(event.target.value as SettingScopeFilter)}
          >
            {SCOPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {translate(option.label)}
              </option>
            ))}
          </ChoiceField>
        </div>
      </div>
      {scope === "grade_level" ? <ApiNote what={translate("admin.gradeScopeWhat")} /> : null}
      <SelectionBar table={table} exportName="settings.csv" />

      <TableCard>
        <DataTableToolbar
          table={table}
          exportName="settings.csv"
          onRefresh={() => void queryClient.invalidateQueries({ queryKey: ["admin", "settings"] })}
        />

        <QueryGate
          query={settings}
          isEmpty={rows.length === 0}
          emptyTitle={filtering ? "admin.noSettingsMatch" : "admin.emptySettings"}
          emptyMessage={filtering ? "admin.noSettingsMatchBody" : "admin.emptySettingsBody"}
        >
          <DataTable
            table={table}
            minWidth="min-w-190"
            fetching={settings.isFetching && !settings.isLoading}
          />
        </QueryGate>
      </TableCard>
      <p className="text-caption text-admin-soft">{translate("admin.settingsListNote")}</p>
    </AdminPage>
  );
}
