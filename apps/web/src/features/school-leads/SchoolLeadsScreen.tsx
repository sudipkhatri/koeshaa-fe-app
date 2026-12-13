"use client";

import { useQueryClient } from "@tanstack/react-query";
import type { components } from "@keoshaa/api-client";
import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import { useMemo } from "react";

import {
  DataTable,
  TablePager,
  dataTableFeatures,
  DataTableToolbar,
  SelectionBar,
  TableCard,
} from "@/components/ui/data-table";
import { ChoiceField } from "@/components/ui/TextField";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { ApiNote } from "@/components/admin/ApiNote";
import { AdminPage } from "@/components/admin/AdminPage";
import { useSchoolLeadsPage } from "./leads-api";
import { QueryGate } from "@/components/admin/QueryGate";
import { schoolLeadsColumns, type SchoolLeadRow } from "./school-leads-columns";
import { useSchoolLeadsTableStore } from "./school-leads-table-store";

type LeadStatus = components["schemas"]["LeadStatus"];

const STATUSES: readonly LeadStatus[] = ["new", "contacted", "won", "lost"];
const emptyLeads: SchoolLeadRow[] = [];

export function SchoolLeadsScreen() {
  const { locale, translate } = useMessages();
  const queryClient = useQueryClient();
  const status = useSchoolLeadsTableStore((s) => s.status);
  const pageSize = useSchoolLeadsTableStore((s) => s.pageSize);
  const cursors = useSchoolLeadsTableStore((s) => s.cursors);
  const sorting = useSchoolLeadsTableStore((s) => s.sorting);
  const search = useSchoolLeadsTableStore((s) => s.search);
  const setStatus = useSchoolLeadsTableStore((s) => s.setStatus);
  const setPageSize = useSchoolLeadsTableStore((s) => s.setPageSize);
  const setSorting = useSchoolLeadsTableStore((s) => s.setSorting);
  const setSearch = useSchoolLeadsTableStore((s) => s.setSearch);
  const pushCursor = useSchoolLeadsTableStore((s) => s.pushCursor);
  const popCursor = useSchoolLeadsTableStore((s) => s.popCursor);

  const cursor = cursors[cursors.length - 1] ?? null;
  const page = useSchoolLeadsPage(status === "" ? null : status, pageSize, cursor);
  const leads = page.data?.items ?? emptyLeads;
  const nextCursor = page.data?.nextCursor ?? null;

  const columns = useMemo(() => schoolLeadsColumns({ locale, translate }), [locale, translate]);

  const table = useTable({
    features: dataTableFeatures,
    data: leads,
    columns,
    state: { sorting },
    onSortingChange: (updater: Updater<SortingState>) => {
      setSorting(typeof updater === "function" ? updater(sorting) : updater);
    },
    getRowId: (row) => row.id,
  });

  return (
    <AdminPage
      icon="leads"
      description={translate("admin.pageInfo.schoolLeads")}
      title={translate("admin.leads")}
      gap="gap-4"
    >
      <div className="flex flex-wrap items-end gap-3">
        <AdminTextInput
          className="grow basis-65"
          type="search"
          label={translate("admin.search")}
          placeholder={translate("admin.searchLeads")}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          disabled
        />
        <div className="w-full sm:w-50">
          <ChoiceField
            label={translate("admin.status")}
            value={status}
            onChange={(event) => setStatus(event.target.value as LeadStatus | "")}
          >
            <option value="">{translate("admin.allStatuses")}</option>
            {STATUSES.map((item) => (
              <option key={item} value={item}>
                {translate(
                  item === "new"
                    ? "admin.leadStatus.new"
                    : item === "contacted"
                      ? "admin.leadStatus.contacted"
                      : item === "won"
                        ? "admin.leadStatus.won"
                        : "admin.leadStatus.lost",
                )}
              </option>
            ))}
          </ChoiceField>
        </div>
        <div className="w-full sm:w-50">
          <ChoiceField label={translate("admin.assignedTo")} value="" disabled>
            <option value="">{translate("admin.anyone")}</option>
            <option value="none">{translate("admin.nobodyYet")}</option>
          </ChoiceField>
        </div>
        <AdminButton size="lg" disabled>
          {translate("admin.search")}
        </AdminButton>
      </div>
      <ApiNote what={translate("admin.leadsSearchWhat")} />
      <SelectionBar table={table} exportName="school-leads.csv" />

      <TableCard>
        <DataTableToolbar
          table={table}
          exportName="school-leads.csv"
          onRefresh={() =>
            void queryClient.invalidateQueries({ queryKey: ["admin", "school-leads"] })
          }
        />

        <QueryGate
          query={page}
          isEmpty={leads.length === 0 && cursors.length === 1}
          emptyTitle="admin.emptyLeads"
          emptyMessage="admin.emptyLeadsBody"
        >
          <DataTable
            table={table}
            fetching={page.isFetching && !page.isLoading}
            footer={
              <TablePager
                pageIndex={cursors.length - 1}
                shown={leads.length}
                pageSize={pageSize}
                onPageSize={setPageSize}
                hasPrevious={cursors.length > 1}
                hasNext={nextCursor !== null}
                pending={page.isFetching}
                onPrevious={popCursor}
                onNext={() => pushCursor(nextCursor)}
              />
            }
          />
        </QueryGate>
      </TableCard>
    </AdminPage>
  );
}
