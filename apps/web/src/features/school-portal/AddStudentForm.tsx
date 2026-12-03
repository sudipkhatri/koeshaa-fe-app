"use client";

import type { components } from "@keoshaa/api-client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { ChoiceField } from "@/components/ui/ChoiceField";
import { useStreams } from "@/features/curriculum";
import { fieldText, recordFormFailure } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { studentCreateSchema, type StudentCreateValues } from "./school-student-schemas";
import { useCreateSchoolStudent, type StudentCreated } from "./school-students-api";
import { Panel, SchoolButton, SchoolTextInput } from "./school-ui";

type Grade = components["schemas"]["GradeLevelRead"];

export function AddStudentForm({
  organisationId,
  grades,
  onDone,
}: {
  organisationId: string;
  grades: Grade[];
  onDone: () => void;
}) {
  const { locale, translate } = useMessages();
  const create = useCreateSchoolStudent(organisationId);
  const streams = useStreams();
  const [created, setCreated] = useState<StudentCreated | null>(null);
  const form = useForm<StudentCreateValues>({
    resolver: zodResolver(studentCreateSchema),
    defaultValues: {
      name: "",
      gradeId: grades[0]?.id ?? "",
      streamId: "",
      dateOfBirth: "",
      section: "",
      parentPhone: "",
    },
  });
  const errors = form.formState.errors;
  const [gradeId, streamId] = useWatch({ control: form.control, name: ["gradeId", "streamId"] });
  const grade = grades.find((item) => item.id === gradeId);
  const needsStream = Boolean(grade?.has_streams);

  if (created) {
    return (
      <Panel className="flex flex-col gap-3 p-5">
        <h2 className="text-body font-semibold">{translate("school.studentCreatedTitle")}</h2>
        <p className="text-caption text-admin-soft">{translate("school.studentCreatedBody")}</p>
        <dl className="flex flex-col gap-2 text-caption">
          <div className="flex justify-between gap-3">
            <dt className="text-admin-soft">{translate("school.username")}</dt>
            <dd className="m-0 font-semibold">{created.username}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-admin-soft">{translate("school.temporaryPassword")}</dt>
            <dd className="m-0 font-semibold">{created.temporary_password}</dd>
          </div>
        </dl>
        <SchoolButton onClick={onDone}>{translate("school.done")}</SchoolButton>
      </Panel>
    );
  }

  return (
    <form
      noValidate
      aria-label={translate("school.addAStudent")}
      className="flex flex-col gap-4 rounded-xl border border-admin-border bg-admin-surface p-5"
      onSubmit={form.handleSubmit(async (values) => {
        try {
          const result = await create.mutateAsync({
            ...values,
            streamId: needsStream ? values.streamId : "",
          });
          setCreated(result);
        } catch (error) {
          recordFormFailure(error, form.setError, translate, locale);
        }
      })}
    >
      <SchoolTextInput
        label={translate("school.name")}
        error={fieldText(errors.name?.message, translate)}
        {...form.register("name")}
      />
      <div className="flex flex-wrap gap-4">
        <ChoiceField
          label={translate("school.grade")}
          value={gradeId}
          error={fieldText(errors.gradeId?.message, translate)}
          onChange={(event) => {
            form.setValue("gradeId", event.target.value);
            form.setValue("streamId", "");
          }}
        >
          {grades.map((item) => (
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
            <option value="">{translate("school.streamOptional")}</option>
            {(streams.data ?? []).map((stream) => (
              <option key={stream.id} value={stream.id}>
                {stream.name}
              </option>
            ))}
          </ChoiceField>
        ) : null}
        <SchoolTextInput
          label={translate("school.section")}
          className="w-full sm:w-28"
          {...form.register("section")}
        />
      </div>
      <div className="flex flex-wrap gap-4">
        <SchoolTextInput
          label={translate("school.dateOfBirth")}
          type="date"
          className="w-full sm:w-45"
          error={fieldText(errors.dateOfBirth?.message, translate)}
          {...form.register("dateOfBirth")}
        />
        <SchoolTextInput
          label={translate("school.parentPhone")}
          className="w-full sm:w-55"
          hint={translate("school.parentPhoneHint")}
          {...form.register("parentPhone")}
        />
      </div>
      {errors.root?.message ? (
        <p role="alert" className="text-caption text-admin-danger">
          {errors.root.message}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2.5">
        <SchoolButton type="submit" pending={form.formState.isSubmitting}>
          {translate(
            errors.root?.type === "offline" ? "common.noConnection" : "school.addAStudent",
          )}
        </SchoolButton>
        <SchoolButton type="button" tone="quiet" onClick={onDone}>
          {translate("school.cancel")}
        </SchoolButton>
      </div>
    </form>
  );
}
