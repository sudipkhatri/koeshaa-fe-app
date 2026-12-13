"use client";

import { useState } from "react";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { QueryGate } from "@/components/admin/QueryGate";
import { useActionError } from "@/lib/use-action-error";
import { useMessages } from "@/lib/locale";

import {
  useCatalogRestDays,
  useCreateFinalExam,
  useCreateRestDay,
  useDeleteFinalExam,
  useDeleteRestDay,
} from "./curriculum-calendar-api";

export function YearRestDays({ yearId }: { yearId: string }) {
  const { translate } = useMessages();
  const { failure, run } = useActionError();
  const days = useCatalogRestDays(yearId);
  const createRest = useCreateRestDay();
  const deleteRest = useDeleteRestDay();
  const createExam = useCreateFinalExam();
  const deleteExam = useDeleteFinalExam();
  const [name, setName] = useState("");
  const [startsOn, setStartsOn] = useState("");
  const [endsOn, setEndsOn] = useState("");
  const [gradeId, setGradeId] = useState("");
  const [removeId, setRemoveId] = useState("");

  const items = days.data ?? [];

  return (
    <section className="mt-4 flex flex-col gap-3 rounded-xl border border-admin-border bg-admin-surface px-5 py-4">
      <h3 className="text-body font-semibold">{translate("admin.restDaysTitle")}</h3>
      <p className="text-caption text-admin-soft">{translate("admin.restDaysBody")}</p>
      <QueryGate
        query={days}
        isEmpty={items.length === 0}
        emptyTitle="admin.emptyRestDays"
        emptyMessage="admin.emptyRestDaysBody"
      >
        <ul className="flex flex-col gap-2 text-caption">
          {items.map((day) => (
            <li key={`${day.kind}:${day.starts_on}:${day.ends_on}:${day.grade_level_id ?? ""}`}>
              <span className="font-semibold">
                {day.kind === "final_exam"
                  ? translate("admin.finalExamKind")
                  : (day.name ?? translate("admin.restDayKind"))}
              </span>
              {` · ${day.starts_on} → ${day.ends_on}`}
            </li>
          ))}
        </ul>
      </QueryGate>
      <div className="flex flex-wrap items-end gap-3">
        <AdminTextInput
          label={translate("admin.restDayName")}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <AdminTextInput
          label={translate("admin.startsOn")}
          value={startsOn}
          onChange={(event) => setStartsOn(event.target.value)}
          placeholder="YYYY-MM-DD"
        />
        <AdminTextInput
          label={translate("admin.endsOn")}
          value={endsOn}
          onChange={(event) => setEndsOn(event.target.value)}
          placeholder="YYYY-MM-DD"
        />
        <AdminTextInput
          label={translate("admin.gradeLevelIdOptional")}
          value={gradeId}
          onChange={(event) => setGradeId(event.target.value)}
        />
        <AdminButton
          tone="quiet"
          pending={createRest.isPending}
          disabled={!name.trim() || !startsOn || !endsOn}
          onClick={() =>
            void run(async () => {
              await createRest.mutateAsync({
                academic_year_id: yearId,
                name: name.trim(),
                starts_on: startsOn,
                ends_on: endsOn,
                grade_level_id: gradeId.trim() || null,
              });
              setName("");
            })
          }
        >
          {translate("admin.addRestDay")}
        </AdminButton>
        <AdminButton
          pending={createExam.isPending}
          disabled={!gradeId.trim() || !startsOn || !endsOn}
          onClick={() =>
            void run(() =>
              createExam.mutateAsync({
                academic_year_id: yearId,
                grade_level_id: gradeId.trim(),
                starts_on: startsOn,
                ends_on: endsOn,
              }),
            )
          }
        >
          {translate("admin.addFinalExam")}
        </AdminButton>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <AdminTextInput
          label={translate("admin.restOrExamId")}
          value={removeId}
          onChange={(event) => setRemoveId(event.target.value)}
        />
        <AdminButton
          tone="dangerQuiet"
          pending={deleteRest.isPending}
          disabled={!removeId.trim()}
          onClick={() =>
            void run(async () => {
              await deleteRest.mutateAsync(removeId.trim());
              setRemoveId("");
            })
          }
        >
          {translate("admin.removeRestDay")}
        </AdminButton>
        <AdminButton
          tone="dangerQuiet"
          pending={deleteExam.isPending}
          disabled={!removeId.trim()}
          onClick={() =>
            void run(async () => {
              await deleteExam.mutateAsync(removeId.trim());
              setRemoveId("");
            })
          }
        >
          {translate("admin.removeFinalExam")}
        </AdminButton>
      </div>
      {failure ? (
        <p role="alert" className="text-caption text-admin-danger">
          {failure}
        </p>
      ) : null}
    </section>
  );
}
