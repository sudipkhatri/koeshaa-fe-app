"use client";

import type { components } from "@keoshaa/api-client";
import { useState } from "react";

import { useMessages } from "@/lib/locale";

import { AdminIcon } from "./AdminIcon";
import { AdminButton } from "./admin-ui";
import { AdminPage } from "./AdminPage";
import { AvailabilityEditor } from "./AvailabilityEditor";
import { useGradeLevels, useStreams } from "./curriculum-api";
import { ColumnHead, DataTable } from "./DataTable";
import { QueryGate } from "./QueryGate";
import { SubjectEditForm } from "./SubjectEditForm";
import { SubjectFilters } from "./SubjectFilters";
import { SubjectForm } from "./SubjectForm";
import { SubjectRow } from "./SubjectRow";
import { useAvailability, useSubjects, type ListedSubject } from "./subjects-api";
import { TablePager, type RowChoice } from "./TablePager";

type Grade = components["schemas"]["GradeLevelRead"];
type Stream = components["schemas"]["StreamRead"];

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

function poolLabel(subject: ListedSubject): "compulsory" | "optional" | "none" {
  if (!subject.in_pool) return "none";
  return subject.pool_kind ?? "none";
}

export function SubjectsScreen() {
  const { locale, translate } = useMessages();
  const grades = useGradeLevels();
  const streams = useStreams();
  const [gradeChoice, setGradeChoice] = useState<string | null>(null);
  const [streamChoice, setStreamChoice] = useState<string | null>(null);
  const [showRetired, setShowRetired] = useState(false);
  const [rows, setRows] = useState<RowChoice>(20);
  const [offset, setOffset] = useState(0);
  const [adding, setAdding] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const gradeId = gradeChoice ?? preferredGrade(grades.data);
  const streamId = streamChoice ?? preferredStream(gradeId, grades.data, streams.data);
  const subjects = useSubjects(gradeId, streamId, showRetired, rows, offset);
  const availability = useAvailability(gradeId);
  const grade = grades.data?.find((item) => item.id === gradeId);
  const showStream = gradeId === "all" || Boolean(grade?.has_streams);
  const items = [...(subjects.data?.items ?? [])].sort(
    (left, right) => left.curriculum_order - right.curriculum_order,
  );
  const total = subjects.data?.total ?? 0;
  const start = items.length === 0 ? 0 : offset + 1;
  const end = offset + items.length;
  const selected = items.find((item) => item.id === selectedId) ?? null;
  const editing = items.find((item) => item.id === editingId) ?? null;

  return (
    <AdminPage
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
          setStreamChoice(null);
          setOffset(0);
          setSelectedId(null);
          setEditingId(null);
        }}
        onStream={(next) => {
          setStreamChoice(next);
          setOffset(0);
        }}
        onShowRetired={(next) => {
          setShowRetired(next);
          setOffset(0);
        }}
      />
      <QueryGate
        query={subjects}
        isEmpty={subjects.isSuccess && items.length === 0}
        emptyTitle="admin.emptySubjects"
        emptyMessage="admin.emptySubjectsBody"
      >
        <DataTable
          minWidth="min-w-205"
          footer={
            <TablePager
              shown={items.length}
              rows={rows}
              pending={subjects.isFetching}
              hasPrevious={offset > 0}
              hasNext={end < total}
              onRows={(next) => {
                setRows(next);
                setOffset(0);
              }}
              onPrevious={() => setOffset((current) => Math.max(0, current - rows))}
              onNext={() => setOffset((current) => current + rows)}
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
        >
          <thead>
            <tr>
              <ColumnHead>{translate("admin.order")}</ColumnHead>
              <ColumnHead>{translate("admin.subject")}</ColumnHead>
              <ColumnHead>{translate("admin.code")}</ColumnHead>
              <ColumnHead>{translate("admin.inThePool")}</ColumnHead>
              <ColumnHead>{translate("admin.readyForStudents")}</ColumnHead>
              <ColumnHead>
                <span className="sr-only">{translate("admin.actions")}</span>
              </ColumnHead>
            </tr>
          </thead>
          <tbody>
            {items.map((subject) => (
              <SubjectRow
                key={subject.id}
                subject={subject}
                kind={poolLabel(subject)}
                availability={
                  availability.data?.find(
                    (item) =>
                      item.subject_id === subject.id &&
                      item.grade_level_id === subject.grade_level_id,
                  ) ?? null
                }
                locale={locale}
                onChange={() => {
                  setSelectedId(subject.id);
                  setEditingId(null);
                }}
                onEdit={() => {
                  setEditingId(subject.id);
                  setSelectedId(null);
                  setAdding(false);
                }}
              />
            ))}
          </tbody>
        </DataTable>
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
