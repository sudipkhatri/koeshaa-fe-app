"use client";

import type { components } from "@keoshaa/api-client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { ChoiceField } from "@/components/ui/ChoiceField";
import { useGradeLevels, useStreams } from "@/features/curriculum";
import { formatDay } from "@/lib/format";
import { QueryGate } from "@/components/admin/QueryGate";
import { fieldText, recordFormFailure } from "@/lib/form-errors";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { SchoolPage } from "./SchoolPage";
import { organisationIdSchema } from "./schemas";
import { SCHOOL_PERM } from "./school-capabilities";
import { studentPatchSchema, type StudentPatchValues } from "./school-student-schemas";
import {
  useRemoveSchoolStudent,
  useSchoolStudent,
  useSchoolStudentProgress,
  useUpdateSchoolStudent,
} from "./school-students-api";
import { useSchoolCapabilities } from "./use-school-capabilities";
import { ApiNote, Panel, SchoolButton, SchoolTextInput } from "./school-ui";

type Grade = components["schemas"]["GradeLevelRead"];

export function SchoolStudentDetailScreen({
  organisationId,
  userId,
}: {
  organisationId: string;
  userId: string;
}) {
  const { locale, translate } = useMessages();
  const router = useRouter();
  const capabilities = useSchoolCapabilities(organisationId);
  const canManageStudents = capabilities.hasPermission(SCHOOL_PERM.studentsManage);
  const validId = organisationIdSchema.safeParse(userId).success;
  const student = useSchoolStudent(organisationId, userId, validId);
  const progress = useSchoolStudentProgress(organisationId, userId, validId);
  const grades = useGradeLevels();
  const streams = useStreams();
  const update = useUpdateSchoolStudent(organisationId, userId);
  const remove = useRemoveSchoolStudent(organisationId);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const saved: StudentPatchValues | undefined = student.data
    ? {
        name: student.data.name,
        gradeId: student.data.grade_level_id,
        streamId: "",
        section: student.data.section ?? "",
        parentPhone: student.data.parent_phone ?? "",
      }
    : undefined;
  const form = useForm<StudentPatchValues>({
    resolver: zodResolver(studentPatchSchema),
    values: saved,
  });
  const errors = form.formState.errors;
  const [gradeId, streamId] = useWatch({ control: form.control, name: ["gradeId", "streamId"] });
  const grade = grades.data?.find((item: Grade) => item.id === gradeId);
  const needsStream = Boolean(grade?.has_streams);
  const figures = progress.data?.student.figures;

  if (!validId) {
    return (
      <SchoolPage icon="user" title={translate("school.student")}>
        <p className="text-caption text-admin-soft">{translate("school.notFoundBody")}</p>
      </SchoolPage>
    );
  }

  return (
    <SchoolPage
      title={student.data?.name ?? translate("school.student")}
      description={
        student.data
          ? `${student.data.grade_level}${student.data.section ? ` · ${student.data.section}` : ""}`
          : undefined
      }
    >
      <QueryGate
        query={student}
        isEmpty={false}
        emptyTitle="school.emptyStudents"
        emptyMessage="school.emptyStudentsBody"
      >
        <div className="flex flex-col gap-6 lg:flex-row">
          <form
            noValidate
            aria-label={translate("school.whatSchoolCanChange")}
            className="flex min-w-0 grow basis-full flex-col gap-4 rounded-xl border border-admin-border bg-admin-surface p-5 lg:basis-1/2"
            onSubmit={form.handleSubmit(async (values) => {
              if (!canManageStudents) return;
              try {
                if (!saved) return;
                await update.mutateAsync({
                  saved,
                  values: {
                    ...values,
                    streamId: needsStream ? values.streamId : "",
                  },
                  clearStream: !needsStream,
                });
              } catch (error) {
                recordFormFailure(error, form.setError, translate, locale);
              }
            })}
          >
            <fieldset disabled={!canManageStudents} className="contents">
              <h2 className="text-body font-semibold">{translate("school.whatSchoolCanChange")}</h2>
              <SchoolTextInput
                label={translate("school.name")}
                error={fieldText(errors.name?.message, translate)}
                {...form.register("name")}
              />
              <div className="flex flex-wrap gap-4">
                <ChoiceField
                  label={translate("school.grade")}
                  value={gradeId}
                  onChange={(event) => {
                    form.setValue("gradeId", event.target.value);
                    form.setValue("streamId", "");
                  }}
                >
                  {(grades.data ?? []).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </ChoiceField>
                {needsStream ? (
                  <ChoiceField
                    label={translate("school.stream")}
                    value={streamId}
                    onChange={(event) => form.setValue("streamId", event.target.value)}
                  >
                    <option value="">{translate("school.streamLeave")}</option>
                    {(streams.data ?? []).map((stream) => (
                      <option key={stream.id} value={stream.id}>
                        {stream.name}
                      </option>
                    ))}
                  </ChoiceField>
                ) : (
                  <p className="text-caption text-admin-soft">{translate("school.noStreams")}</p>
                )}
                <SchoolTextInput
                  label={translate("school.section")}
                  className="w-full sm:w-28"
                  {...form.register("section")}
                />
              </div>
              {needsStream ? (
                <p className="text-caption text-admin-soft">
                  {translate("school.streamLeaveHint")}
                </p>
              ) : null}
              <SchoolTextInput
                label={translate("school.parentPhone")}
                hint={translate("school.parentPhoneHint")}
                error={fieldText(errors.parentPhone?.message, translate)}
                {...form.register("parentPhone")}
              />
              <p className="text-caption text-admin-soft">{translate("school.classChangeNote")}</p>
              {errors.root?.message ? (
                <p role="alert" className="text-caption text-admin-danger">
                  {errors.root.message}
                </p>
              ) : null}
              {canManageStudents ? (
                <SchoolButton type="submit" pending={form.formState.isSubmitting}>
                  {translate(
                    errors.root?.type === "offline" ? "common.noConnection" : "school.save",
                  )}
                </SchoolButton>
              ) : null}
            </fieldset>
          </form>

          <div className="flex min-w-0 grow basis-full flex-col gap-5 lg:basis-1/2">
            <Panel className="flex flex-col gap-3 p-5">
              <h2 className="text-body font-semibold">{translate("school.howSheIsDoing")}</h2>
              <QueryGate
                query={progress}
                isEmpty={false}
                emptyTitle="school.progress"
                emptyMessage="school.topicsEmpty"
                inset
              >
                <dl className="grid grid-cols-2 gap-3 text-caption">
                  <div>
                    <dt className="text-admin-soft">{translate("school.ideasLearnt")}</dt>
                    <dd className="m-0 text-title font-bold tabular-nums">
                      {figures?.ideas_learnt ?? "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-admin-soft">{translate("school.chaptersDone")}</dt>
                    <dd className="m-0 text-title font-bold tabular-nums">
                      {figures?.chapters_done ?? "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-admin-soft">{translate("school.daysAWeek")}</dt>
                    <dd className="m-0 text-title font-bold tabular-nums">
                      {figures?.active_days_per_week ?? "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-admin-soft">{translate("school.lastStudied")}</dt>
                    <dd className="m-0 text-title font-bold">
                      {progress.data?.student.last_active_on
                        ? formatDay(progress.data.student.last_active_on, locale)
                        : "—"}
                    </dd>
                  </div>
                </dl>
              </QueryGate>
              <ApiNote what={translate("school.studentProgressDepthNote")} />
            </Panel>

            <Panel className="flex flex-col gap-3 p-5">
              <h2 className="text-body font-semibold">{translate("school.herAccount")}</h2>
              <p className="text-caption">
                {translate("school.addedOn", {
                  date: student.data ? formatDay(student.data.added_at, locale) : "—",
                })}
              </p>
              <p className="text-caption">
                {translate("school.pendingLinks", {
                  count: String(student.data?.pending_links ?? 0),
                })}
              </p>
              <ApiNote what={translate("school.pendingLinksNote")} />
            </Panel>

            {canManageStudents ? (
              <Panel className="flex flex-col gap-3 p-5">
                <h2 className="text-body font-semibold">{translate("school.removeFromSchool")}</h2>
                <p className="text-caption text-admin-soft">{translate("school.removeBody")}</p>
                <ApiNote what={translate("school.removeSeatNote")} />
                {confirmRemove ? (
                  <div className="flex flex-wrap gap-2.5">
                    <SchoolButton
                      tone="danger"
                      pending={remove.isPending}
                      onClick={() => {
                        setRemoveError(null);
                        void remove
                          .mutateAsync(userId)
                          .then(() => router.push(`/school/${organisationId}/students`))
                          .catch((error) => {
                            setRemoveError(
                              errorMessage(error, translate, (seconds) =>
                                formatRetryTime(seconds, locale),
                              ),
                            );
                          });
                      }}
                    >
                      {translate("school.removeStudent")}
                    </SchoolButton>
                    <SchoolButton tone="quiet" onClick={() => setConfirmRemove(false)}>
                      {translate("school.cancel")}
                    </SchoolButton>
                  </div>
                ) : (
                  <SchoolButton tone="danger" onClick={() => setConfirmRemove(true)}>
                    {translate("school.removeStudent")}
                  </SchoolButton>
                )}
                {removeError ? (
                  <p role="alert" className="text-caption text-admin-danger">
                    {removeError}
                  </p>
                ) : null}
              </Panel>
            ) : null}
          </div>
        </div>
      </QueryGate>
    </SchoolPage>
  );
}
