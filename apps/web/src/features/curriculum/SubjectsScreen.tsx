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

  const [adding, setAdding] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const gradeId = gradeChoice ?? preferredGrade(grades.data);
  const streamId = streamChoice ?? preferredStream(gradeId, grades.data, streams.data);
  const subjects = useSubjects(gradeId, streamId, showRetired, pageSize, offset);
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
      actions={
        <AdminButton aria-expanded={adding} onClick={() => setAdding((open) => !open)}>
          <AdminIcon name="plus" className="size-4" />
          {translate("admin.addSubject")}
        </AdminButton>
      }
    >
      <p className="text-caption text-admin-soft">{translate("admin.subjectEditable")}</p>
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
      <SubjectFilters
        grades={grades.data ?? []}
        streams={streams.data ?? []}
        gradeId={gradeId}
        streamId={streamId}
        showStream={showStream}
        showRetired={showRetired}
        onGrade={(next) => {
          setGradeChoice(next);
          setSelectedId(null);
          setEditingId(null);
        }}
        onStream={setStreamChoice}
        onShowRetired={setShowRetired}
      />
      <DataTableToolbar
        table={table}
        exportName="subjects.csv"
        onRefresh={() => void queryClient.invalidateQueries({ queryKey: ["admin", "subjects"] })}
      />
      <SelectionBar table={table} exportName="subjects.csv" />
      <QueryGate
        query={subjects}
        isEmpty={subjects.isSuccess && items.length === 0}
        emptyTitle="admin.emptySubjects"
        emptyMessage="admin.emptySubjectsBody"
      >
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
      {selected ? (
        <AvailabilityEditor
          key={`${selected.id}:${availability.data?.find((item) => item.subject_id === selected.id)?.status ?? ""}:${availability.data?.find((item) => item.subject_id === selected.id)?.expected_on ?? ""}`}
          subject={selected}
          availability={availability.data?.find((item) => item.subject_id === selected.id) ?? null}
        />
      ) : (
        <p className="text-caption text-admin-soft">{translate("admin.chooseReadiness")}</p>
      )}
      <p className="text-caption text-admin-soft">{translate("admin.subjectListNote")}</p>
    </AdminPage>
  );
}
