"use client";

import type { components } from "@keoshaa/api-client";
import { normalisePhone } from "@keoshaa/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { fieldText, recordFormFailure } from "@/lib/form-errors";
import { useMessages } from "@/lib/locale";

import { useAttachStudent, useLookupAttachCandidate, useSendAttachCode } from "./school-attach-api";
import {
  attachCodeSchema,
  attachLookupSchema,
  type AttachCodeValues,
  type AttachLookupValues,
} from "./school-student-schemas";
import { Panel, SchoolButton, SchoolTextInput } from "./school-ui";

type AttachCandidate = components["schemas"]["AttachCandidate"];

export function AttachStudentForm({
  organisationId,
  onDone,
}: {
  organisationId: string;
  onDone: () => void;
}) {
  const { locale, translate } = useMessages();
  const lookup = useLookupAttachCandidate(organisationId);
  const sendCode = useSendAttachCode(organisationId);
  const attach = useAttachStudent(organisationId);
  const [candidate, setCandidate] = useState<AttachCandidate | null>(null);
  const [codeSent, setCodeSent] = useState(false);
  const [attached, setAttached] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);

  const lookupForm = useForm<AttachLookupValues>({
    resolver: zodResolver(attachLookupSchema),
    defaultValues: { name: "", dateOfBirth: "", phone: "" },
  });
  const codeForm = useForm<AttachCodeValues>({
    resolver: zodResolver(attachCodeSchema),
    defaultValues: { code: "", section: "" },
  });

  if (attached) {
    return (
      <Panel className="flex flex-col gap-3 p-5">
        <h2 className="text-body font-semibold">{translate("school.attachDoneTitle")}</h2>
        <p className="text-caption text-admin-soft">{translate("school.attachDoneBody")}</p>
        <SchoolButton onClick={onDone}>{translate("school.done")}</SchoolButton>
      </Panel>
    );
  }

  if (!candidate) {
    const errors = lookupForm.formState.errors;
    return (
      <form
        noValidate
        aria-label={translate("school.attachStudent")}
        className="flex flex-col gap-4 rounded-xl border border-admin-border bg-admin-surface p-5"
        onSubmit={lookupForm.handleSubmit(async (values) => {
          try {
            const phone = normalisePhone(values.phone);
            if (!phone) return;
            setCandidate(
              await lookup.mutateAsync({
                name: values.name.trim(),
                date_of_birth: values.dateOfBirth,
                phone,
              }),
            );
          } catch (error) {
            recordFormFailure(error, lookupForm.setError, translate, locale);
          }
        })}
      >
        <p className="text-caption text-admin-soft">{translate("school.attachIntro")}</p>
        <SchoolTextInput
          label={translate("school.name")}
          error={fieldText(errors.name?.message, translate)}
          {...lookupForm.register("name")}
        />
        <div className="flex flex-wrap gap-4">
          <SchoolTextInput
            label={translate("school.dateOfBirth")}
            type="date"
            className="w-full sm:w-45"
            error={fieldText(errors.dateOfBirth?.message, translate)}
            {...lookupForm.register("dateOfBirth")}
          />
          <SchoolTextInput
            label={translate("school.attachPhone")}
            className="w-full sm:w-55"
            hint={translate("school.attachPhoneHint")}
            error={fieldText(errors.phone?.message, translate)}
            {...lookupForm.register("phone")}
          />
        </div>
        {errors.root?.message ? (
          <p role="alert" className="text-caption text-admin-danger">
            {errors.root.message}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2.5">
          <SchoolButton type="submit" pending={lookupForm.formState.isSubmitting}>
            {translate(
              errors.root?.type === "offline" ? "common.noConnection" : "school.attachFind",
            )}
          </SchoolButton>
          <SchoolButton type="button" tone="quiet" onClick={onDone}>
            {translate("school.cancel")}
          </SchoolButton>
        </div>
      </form>
    );
  }

  const codeErrors = codeForm.formState.errors;
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-admin-border bg-admin-surface p-5">
      <p className="text-caption text-admin-soft">
        {translate("school.attachCandidate", {
          name: candidate.masked_name,
          contact: candidate.masked_contact,
          grade: candidate.grade_level,
        })}
      </p>
      {!codeSent ? (
        <>
          <p className="text-caption text-admin-soft">{translate("school.attachSendHint")}</p>
          {codeErrors.root?.message ? (
            <p role="alert" className="text-caption text-admin-danger">
              {codeErrors.root.message}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2.5">
            <SchoolButton
              pending={sendingCode}
              onClick={() => {
                setSendingCode(true);
                void sendCode
                  .mutateAsync({ candidate_id: candidate.candidate_id })
                  .then(() => setCodeSent(true))
                  .catch((error) => recordFormFailure(error, codeForm.setError, translate, locale))
                  .finally(() => setSendingCode(false));
              }}
            >
              {translate(
                codeErrors.root?.type === "offline"
                  ? "common.noConnection"
                  : "school.attachSendCode",
              )}
            </SchoolButton>
            <SchoolButton
              tone="quiet"
              onClick={() => {
                setCandidate(null);
                setCodeSent(false);
                codeForm.reset();
              }}
            >
              {translate("school.cancel")}
            </SchoolButton>
          </div>
        </>
      ) : (
        <form
          noValidate
          aria-label={translate("school.attachConfirm")}
          className="flex flex-col gap-4"
          onSubmit={codeForm.handleSubmit(async (values) => {
            try {
              await attach.mutateAsync({
                candidate_id: candidate.candidate_id,
                code: values.code.trim(),
                section: values.section.trim() || null,
              });
              setAttached(true);
            } catch (error) {
              recordFormFailure(error, codeForm.setError, translate, locale);
            }
          })}
        >
          <SchoolTextInput
            label={translate("school.attachCode")}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            error={fieldText(codeErrors.code?.message, translate)}
            {...codeForm.register("code")}
          />
          <SchoolTextInput
            label={translate("school.section")}
            className="w-full sm:w-28"
            {...codeForm.register("section")}
          />
          {codeErrors.root?.message ? (
            <p role="alert" className="text-caption text-admin-danger">
              {codeErrors.root.message}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2.5">
            <SchoolButton type="submit" pending={codeForm.formState.isSubmitting}>
              {translate(
                codeErrors.root?.type === "offline"
                  ? "common.noConnection"
                  : "school.attachConfirm",
              )}
            </SchoolButton>
            <SchoolButton
              type="button"
              tone="quiet"
              onClick={() => {
                setCandidate(null);
                setCodeSent(false);
                codeForm.reset();
              }}
            >
              {translate("school.cancel")}
            </SchoolButton>
          </div>
        </form>
      )}
    </div>
  );
}
