"use client";

import { useQueryClient } from "@tanstack/react-query";
import type { components } from "@keoshaa/api-client";
import { useTable, type SortingState, type Updater } from "@tanstack/react-table";
import { useMemo, useState } from "react";

import {
  DataTable,
  TablePager,
  dataTableFeatures,
  DataTableToolbar,
  SelectionBar,
  TableCard,
} from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import { AdminIcon } from "@/components/admin/AdminIcon";
import { AdminButton } from "@/components/admin/AdminButton";
import { AdminPage } from "@/components/admin/AdminPage";
import { AvailabilityEditor } from "./AvailabilityEditor";
import { useGradeLevels, useStreams } from "./curriculum-api";
import { QueryGate } from "@/components/admin/QueryGate";
import { SubjectEditForm } from "./SubjectEditForm";
import { SubjectFilters } from "./SubjectFilters";
import { SubjectForm } from "./SubjectForm";
import { subjectsColumns } from "./subjects-columns";
import { useAvailability, useSubjects, type ListedSubject } from "./subjects-api";
import { useSubjectsTableStore } from "./subjects-table-store";

type Grade = components["schemas"]["GradeLevelRead"];
type Stream = components["schemas"]["StreamRead"];

const emptySubjects: ListedSubject[] = [];

function preferredGrade(grades: Grade[] | undefined): string {
  if (!grades?.length) return "";
  const streamed = grades.filter((grade) => grade.has_streams);
  const list = [...(streamed.length ? streamed : grades)].sort(
    (left, right) => left.sort_order - right.sort_order,
  );
  return list[0]?.id ?? "";
}

function preferredStream(
  gradeId: string,
  grades: Grade[] | undefined,
  streams: Stream[] | undefined,
) {
  if (gradeId === "all") return "all";
  const grade = grades?.find((item) => item.id === gradeId);
  if (!grade?.has_streams) return "";
  return streams?.[0]?.id ?? "";
}

export function SubjectsScreen() {
  const { locale, translate } = useMessages();
  const queryClient = useQueryClient();
  const grades = useGradeLevels();
  const streams = useStreams();
  const gradeChoice = useSubjectsTableStore((s) => s.gradeChoice);
  const streamChoice = useSubjectsTableStore((s) => s.streamChoice);
  const showRetired = useSubjectsTableStore((s) => s.showRetired);
  const pageSize = useSubjectsTableStore((s) => s.pageSize);
  const offset = useSubjectsTableStore((s) => s.offset);
  const sorting = useSubjectsTableStore((s) => s.sorting);
  const setGradeChoice = useSubjectsTableStore((s) => s.setGradeChoice);
  const setStreamChoice = useSubjectsTableStore((s) => s.setStreamChoice);
  const setShowRetired = useSubjectsTableStore((s) => s.setShowRetired);
  const setPageSize = useSubjectsTableStore((s) => s.setPageSize);
  const setOffset = useSubjectsTableStore((s) => s.setOffset);
  const setSorting = useSubjectsTableStore((s) => s.setSorting);
  const poolChoice = useSubjectsTableStore((s) => s.poolChoice);
  const setPoolChoice = useSubjectsTableStore((s) => s.setPoolChoice);

  const [adding, setAdding] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const gradeId = gradeChoice ?? preferredGrade(grades.data);
  const streamId = streamChoice ?? preferredStream(gradeId, grades.data, streams.data);
  const subjects = useSubjects(
    gradeId,
    streamId,
    showRetired,
    pageSize,
    offset,
    poolChoice === "all" ? undefined : poolChoice === "in",
  );
  const availability = useAvailability(gradeId);
  const grade = grades.data?.find((item) => item.id === gradeId);
  const showStream = gradeId === "all" || Boolean(grade?.has_streams);
  const items = subjects.data?.items ?? emptySubjects;
  const total = subjects.data?.total ?? 0;
  const start = items.length === 0 ? 0 : offset + 1;
  const end = offset + items.length;
  const selected = items.find((item) => item.id === selectedId) ?? null;
  const editing = items.find((item) => item.id === editingId) ?? null;

  const columns = useMemo(
    () =>
      subjectsColumns({
        locale,
        translate,
        availabilityFor: (subject) =>
          availability.data?.find(
            (item) =>
              item.subject_id === subject.id && item.grade_level_id === subject.grade_level_id,
          ) ?? null,
        onChange: (id) => {
          setSelectedId(id);
          setEditingId(null);
        },
        onEdit: (id) => {
          setEditingId(id);
          setSelectedId(null);
          setAdding(false);
        },
      }),
    [locale, translate, availability.data],
  );

  const table = useTable({
    features: dataTableFeatures,
    data: items,
    columns,
    state: { sorting },
    onSortingChange: (updater: Updater<SortingState>) => {
      setSorting(typeof updater === "function" ? updater(sorting) : updater);
    },
    getRowId: (row) => row.id,
  });

  return (
    <AdminPage
      icon="curriculum"
      description={translate("admin.pageInfo.subjects")}
      title={translate("admin.subjects")}
      back={{ href: "/admin/curriculum", label: translate("admin.curriculum") }}
      gap="gap-4"
    >
      {adding && grades.data && streams.data ? (
        <SubjectForm
          grades={[...grades.data].sort((left, right) => left.sort_order - right.sort_order)}
          streams={streams.data}
          gradeId={gradeId}
          streamId={streamId}
          onDone={() => setAdding(false)}
        />
      ) : null}
      {editing ? (
        <SubjectEditForm key={editing.id} subject={editing} onDone={() => setEditingId(null)} />
      ) : null}
      <TableCard>
        <DataTableToolbar
          filters={
            <SubjectFilters
              grades={grades.data ?? []}
              streams={streams.data ?? []}
              gradeId={gradeId}
              streamId={streamId}
              showStream={showStream}
              pool={poolChoice}
              onGrade={(next) => {
                setGradeChoice(next);
                setSelectedId(null);
                setEditingId(null);
              }}
              onStream={setStreamChoice}
              onPool={setPoolChoice}
            />
          }
          actions={
            <>
              <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 md:min-h-0">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={showRetired}
                  onChange={(event) => setShowRetired(event.target.checked)}
                />
                <span className="text-caption">{translate("admin.showRetired")}</span>
              </label>
              <AdminButton
                aria-expanded={adding}
                size="toolbar"
                onClick={() => setAdding((open) => !open)}
              >
                <AdminIcon name="plus" className="size-3.5" />
                {translate("admin.addSubject")}
              </AdminButton>
            </>
          }
          table={table}
          exportName="subjects.csv"
          onRefresh={() => void queryClient.invalidateQueries({ queryKey: ["admin", "subjects"] })}
        />

        <QueryGate
          query={subjects}
          isEmpty={subjects.isSuccess && items.length === 0}
          emptyTitle="admin.emptySubjects"
          emptyMessage="admin.emptySubjectsBody"
        >
          <SelectionBar table={table} exportName="subjects.csv" />
          <DataTable
            table={table}
            minWidth="min-w-205"
            fetching={subjects.isFetching && !subjects.isLoading}
            footer={
              <TablePager
                shown={items.length}
                pageSize={pageSize}
                pending={subjects.isFetching}
                hasPrevious={offset > 0}
                hasNext={end < total}
                onPageSize={setPageSize}
                onPrevious={() => setOffset(Math.max(0, offset - pageSize))}
                onNext={() => setOffset(offset + pageSize)}
                summary={
                  <p className="text-caption text-admin-soft tabular-nums">
                    {translate("admin.showingRange", {
                      start: String(start),
                      end: String(end),
                      total: String(total),
                    })}
                  </p>
                }
              />
            }
          />
        </QueryGate>
      </TableCard>
      {selected ? (
        <AvailabilityEditor
          key={`${selected.id}:${availability.data?.find((item) => item.subject_id === selected.id)?.status ?? ""}:${availability.data?.find((item) => item.subject_id === selected.id)?.expected_on ?? ""}`}
          subject={selected}
          availability={availability.data?.find((item) => item.subject_id === selected.id) ?? null}
        />
      ) : null}
    </AdminPage>
  );
}
