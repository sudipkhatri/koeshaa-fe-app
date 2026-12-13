"use client";

import { toast } from "@/lib/toast";
import { useQueryClient } from "@tanstack/react-query";
import type { components } from "@keoshaa/api-client";
import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import {
  DataTable,
  TablePager,
  dataTableFeatures,
  DataTableToolbar,
  SelectionBar,
  TableCard,
} from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";
import { SEARCH_DEBOUNCE_MS } from "@/lib/create-cursor-list-store";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { AdminPage } from "@/components/admin/AdminPage";
import { CreateSchoolPanel, ORGANISATION_KINDS } from "./CreateSchoolPanel";
import { organisationsColumns, type OrganisationRow } from "./organisations-columns";
import { useOrganisationsPage } from "./organisations-api";
import { useOrganisationsTableStore } from "./organisations-table-store";
import { QueryGate } from "@/components/admin/QueryGate";
import { SchoolCards } from "./SchoolCards";

export { organisationStatusLabel, organisationTone } from "./organisation-labels";

type Organisation = components["schemas"]["OrganisationRead"];
type OrganisationKind = components["schemas"]["OrganisationKind"];

const emptyOrganisations: OrganisationRow[] = [];

export function OrganisationsScreen() {
  const { translate } = useMessages();
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<Organisation | null>(null);

  return (
    <AdminPage
      icon="schools"
      description={translate("admin.pageInfo.organisations")}
      title={translate("admin.organisations")}
    >
      {creating ? (
        <CreateSchoolPanel
          onCancel={() => setCreating(false)}
          onCreated={(organisation) => {
            setCreated(organisation);
            toast({
              variant: "success",
              title: translate("admin.toast.schoolCreated"),
              description: organisation.name,
            });
            setCreating(false);
          }}
        />
      ) : null}
      {created ? (
        <p role="status" className="text-caption text-admin-soft">
          {translate("admin.schoolCreatedNamed", { name: created.name })}{" "}
          <Link
            href={`/admin/organisations/${created.id}`}
            className="font-semibold text-primary hover:text-primary-pressed"
          >
            {translate("admin.openTheSchool")}
          </Link>
        </p>
      ) : null}
      <SchoolCards />
      <AllOrganisations onCreate={() => setCreating(true)} />
    </AdminPage>
  );
}

function AllOrganisations({ onCreate }: { onCreate: () => void }) {
  const queryClient = useQueryClient();
  const { locale, translate } = useMessages();
  const kind = useOrganisationsTableStore((s) => s.kind);
  const searchDraft = useOrganisationsTableStore((s) => s.searchDraft);
  const search = useOrganisationsTableStore((s) => s.search);
  const pageSize = useOrganisationsTableStore((s) => s.pageSize);
  const cursors = useOrganisationsTableStore((s) => s.cursors);
  const sorting = useOrganisationsTableStore((s) => s.sorting);
  const setKind = useOrganisationsTableStore((s) => s.setKind);
  const setSearchDraft = useOrganisationsTableStore((s) => s.setSearchDraft);
  const applySearch = useOrganisationsTableStore((s) => s.applySearch);
  const setPageSize = useOrganisationsTableStore((s) => s.setPageSize);
  const setSorting = useOrganisationsTableStore((s) => s.setSorting);
  const pushCursor = useOrganisationsTableStore((s) => s.pushCursor);
  const popCursor = useOrganisationsTableStore((s) => s.popCursor);

  const draftTrimmed = searchDraft.trim();
  const debouncedDraft = useDebouncedValue(draftTrimmed, SEARCH_DEBOUNCE_MS);
  useEffect(() => {
    // Wait until debounce has caught up to the live draft so a stale timer cannot
    // wipe a search that was just applied via submit.
    if (debouncedDraft !== draftTrimmed) return;
    if (debouncedDraft === search) return;
    applySearch(debouncedDraft);
  }, [debouncedDraft, draftTrimmed, search, applySearch]);

  const cursor = cursors[cursors.length - 1] ?? null;
  const page = useOrganisationsPage(kind === "" ? null : kind, search, pageSize, cursor);
  const organisations = page.data?.items ?? emptyOrganisations;
  const nextCursor = page.data?.nextCursor ?? null;

  const columns = useMemo(() => organisationsColumns({ locale, translate }), [locale, translate]);

  const table = useTable({
    features: dataTableFeatures,
    data: organisations,
    columns,
    state: { sorting },
    onSortingChange: (updater: Updater<SortingState>) => {
      setSorting(typeof updater === "function" ? updater(sorting) : updater);
    },
    getRowId: (row) => row.id,
  });

  return (
    <section className="flex flex-col gap-4">
      <SelectionBar table={table} exportName="schools.csv" />

      <TableCard>
        <DataTableToolbar
          table={table}
          search={searchDraft}
          onSearch={setSearchDraft}
          searchLabel={translate("admin.searchSchools")}
          actions={
            <AdminButton onClick={onCreate} size="toolbar">
              <AdminIcon name="plus" className="size-3.5" />
              {translate("admin.createSchool")}
            </AdminButton>
          }
          filters={
            <select
              aria-label={translate("admin.kind")}
              value={kind}
              onChange={(event) => setKind(event.target.value as OrganisationKind | "")}
              className="min-h-10 cursor-pointer rounded-square border border-admin-border bg-admin-subtle px-3 text-caption text-admin-ink focus-visible:outline-2 focus-visible:outline-primary"
            >
              <option value="">{translate("admin.allKinds")}</option>
              {ORGANISATION_KINDS.map((item) => (
                <option key={item} value={item}>
                  {translate(`admin.organisationKind.${item}`)}
                </option>
              ))}
            </select>
          }
          exportName="schools.csv"
          onRefresh={() =>
            void queryClient.invalidateQueries({ queryKey: ["admin", "organisations"] })
          }
        />

        <QueryGate
          query={page}
          isEmpty={organisations.length === 0 && cursors.length === 1}
          emptyTitle="admin.emptyOrganisations"
          emptyMessage="admin.emptyOrganisationsBody"
        >
          <DataTable
            table={table}
            fetching={page.isFetching && !page.isLoading}
            footer={
              <TablePager
                pageIndex={cursors.length - 1}
                shown={organisations.length}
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
    </section>
  );
}
