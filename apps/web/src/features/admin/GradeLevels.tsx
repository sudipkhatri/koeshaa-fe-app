"use client";

import type { components } from "@keoshaa/api-client";
import { useState } from "react";

import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "./admin-ui";
import { AdminIcon } from "./AdminIcon";
import { useGradeLevels, useRestoreGrade, useRetireGrade } from "./curriculum-api";
import { ColumnCell, ColumnHead, DataTable } from "./DataTable";
import { formatDay } from "./format";
import { GradeForm } from "./GradeForm";
import { QueryGate } from "./QueryGate";

type Grade = components["schemas"]["GradeLevelRead"];

export function GradeLevels({
  includeRetired,
  onIncludeRetiredChange,
}: {
  includeRetired: boolean;
  onIncludeRetiredChange: (next: boolean) => void;
}) {
  const { translate } = useMessages();
  const grades = useGradeLevels(includeRetired);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const list = [...(grades.data ?? [])].sort((left, right) => left.sort_order - right.sort_order);
  const editing = list.find((grade) => grade.id === editingId);

  return (
    <section className="flex min-w-0 grow basis-110 flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="min-w-0 grow text-body font-semibold">{translate("admin.gradeLevels")}</h2>
        <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 md:min-h-0">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={includeRetired}
            onChange={(event) => onIncludeRetiredChange(event.target.checked)}
          />
          <span className="text-caption">{translate("admin.showRetired")}</span>
        </label>
        <AdminButton
          tone="quiet"
          aria-expanded={adding}
          onClick={() => {
            setAdding((open) => !open);
            setEditingId(null);
          }}
        >
          <AdminIcon name="plus" className="size-4" />
          {translate("admin.addGrade")}
        </AdminButton>
      </div>
      {adding ? <GradeForm onDone={() => setAdding(false)} /> : null}
      {editing ? (
        <GradeForm key={editing.id} grade={editing} onDone={() => setEditingId(null)} />
      ) : null}
      <QueryGate
        query={grades}
        isEmpty={list.length === 0}
        emptyTitle="admin.emptyGrades"
        emptyMessage="admin.emptyGradesBody"
      >
        <DataTable minWidth="min-w-150">
          <thead>
            <tr>
              <ColumnHead>{translate("admin.order")}</ColumnHead>
              <ColumnHead>{translate("admin.grade")}</ColumnHead>
              <ColumnHead>{translate("admin.code")}</ColumnHead>
              <ColumnHead>{translate("admin.streams")}</ColumnHead>
              <ColumnHead>{translate("admin.finalExam")}</ColumnHead>
              <ColumnHead>
                <span className="sr-only">{translate("admin.actions")}</span>
              </ColumnHead>
            </tr>
          </thead>
          <tbody>
            {list.map((grade) => (
              <GradeRow
                key={grade.id}
                grade={grade}
                onEdit={() => {
                  setEditingId(grade.id);
                  setAdding(false);
                }}
              />
            ))}
          </tbody>
        </DataTable>
      </QueryGate>
      <p className="text-caption text-admin-soft">{translate("admin.retireNotDeleteNote")}</p>
    </section>
  );
}

function GradeRow({ grade, onEdit }: { grade: Grade; onEdit: () => void }) {
  const { locale, translate } = useMessages();
  const retire = useRetireGrade();
  const restore = useRestoreGrade();
  const [failure, setFailure] = useState<string | null>(null);
  const retired = Boolean(grade.retired_at);
  const pending = retire.isPending || restore.isPending;

  async function onToggle() {
    setFailure(null);
    try {
      if (retired) await restore.mutateAsync(grade.id);
      else await retire.mutateAsync(grade.id);
    } catch (error) {
      setFailure(errorMessage(error, translate, (seconds) => formatRetryTime(seconds, locale)));
    }
  }

  return (
    <tr className="border-b border-admin-rule last:border-b-0">
      <ColumnCell>
        <span className="text-caption text-admin-soft tabular-nums">{grade.sort_order}</span>
      </ColumnCell>
      <ColumnCell>
        <div className="flex flex-col gap-0.5">
          <span className="font-semibold">{grade.name}</span>
          {retired && grade.retired_at ? (
            <span className="text-caption text-admin-soft">
              {translate("admin.retiredOn", { date: formatDay(grade.retired_at, locale) })}
            </span>
          ) : null}
        </div>
      </ColumnCell>
      <ColumnCell>
        <span className="text-caption text-admin-soft">{grade.code}</span>
      </ColumnCell>
      <ColumnCell>
        <span className={grade.has_streams ? "font-semibold text-primary" : "text-admin-soft"}>
          {translate(grade.has_streams ? "admin.streamYes" : "admin.streamNo")}
        </span>
      </ColumnCell>
      <ColumnCell>{grade.final_exam_name || "—"}</ColumnCell>
      <ColumnCell align="right">
        <div className="flex flex-wrap justify-end gap-2">
          <AdminButton tone="quiet" size="sm" onClick={onEdit}>
            {translate("admin.edit")}
          </AdminButton>
          <AdminButton tone="quiet" size="sm" pending={pending} onClick={() => void onToggle()}>
            {translate(retired ? "admin.bringBack" : "admin.retire")}
          </AdminButton>
        </div>
        {failure ? (
          <p role="alert" className="mt-1 text-caption text-admin-danger">
            {failure}
          </p>
        ) : null}
      </ColumnCell>
    </tr>
  );
}
