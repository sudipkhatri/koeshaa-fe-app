"use client";

import { normaliseIdentifier, type IdentifierKind } from "@keoshaa/core";
import { useState } from "react";

import { ChoiceField } from "@/components/ui/ChoiceField";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { useFindAccount, useLinkParent, type Relationship } from "./account-detail-api";
import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";

const RELATIONSHIPS: readonly Relationship[] = ["mother", "father", "guardian"];

export function LinkParentForm({ userId, onDone }: { userId: string; onDone: () => void }) {
  const { locale, translate } = useMessages();
  const [draft, setDraft] = useState("");
  const [inputError, setInputError] = useState("");
  const [sought, setSought] = useState<{ kind: IdentifierKind; value: string } | null>(null);
  const [relationship, setRelationship] = useState<Relationship>("mother");
  const [failure, setFailure] = useState("");
  const found = useFindAccount(sought);
  const link = useLinkParent(userId);
  const parent = found.data ?? null;
  const isSelf = parent?.id === userId;

  function find() {
    setFailure("");
    const parsed = normaliseIdentifier(draft);
    if (!parsed) {
      setInputError(translate("admin.parentIdentifierInvalid"));
      return;
    }
    setInputError("");
    setSought(parsed);
  }

  async function linkIt(parentId: string) {
    setFailure("");
    try {
      await link.mutateAsync({ parentId, relationship });
      onDone();
    } catch (error) {
      setFailure(errorMessage(error, translate, (seconds) => formatRetryTime(seconds, locale)));
    }
  }

  return (
    <div className="mx-6 mb-4 flex flex-col gap-3 rounded-xl border border-admin-border bg-admin-surface p-4">
      <form
        noValidate
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          find();
        }}
      >
        <AdminTextInput
          className="min-w-64 grow"
          label={translate("admin.parentIdentifier")}
          value={draft}
          error={inputError || undefined}
          onChange={(event) => setDraft(event.target.value)}
        />
        <AdminButton type="submit" pending={found.isFetching}>
          {translate("admin.findParent")}
        </AdminButton>
        <AdminButton tone="quiet" onClick={onDone}>
          {translate("admin.cancel")}
        </AdminButton>
      </form>

      {found.error ? (
        <p role="alert" className="text-caption text-admin-danger">
          {errorMessage(found.error, translate, (seconds) => formatRetryTime(seconds, locale))}
        </p>
      ) : found.isSuccess && !parent ? (
        <p role="status" className="text-caption text-admin-soft">
          {translate("admin.parentNotFound")}
        </p>
      ) : isSelf ? (
        <p role="alert" className="text-caption text-admin-danger">
          {translate("admin.parentIsSelf")}
        </p>
      ) : parent ? (
        <div className="flex flex-wrap items-end gap-3">
          <p className="min-w-0 grow">{translate("admin.linkParentAs", { name: parent.name })}</p>
          <ChoiceField
            label={translate("admin.relationship")}
            value={relationship}
            onChange={(event) => setRelationship(event.target.value as Relationship)}
          >
            {RELATIONSHIPS.map((item) => (
              <option key={item} value={item}>
                {translate(`admin.relationshipOption.${item}`)}
              </option>
            ))}
          </ChoiceField>
          <AdminButton pending={link.isPending} onClick={() => void linkIt(parent.id)}>
            {translate("admin.linkParentConfirm")}
          </AdminButton>
        </div>
      ) : null}

      {failure ? (
        <p role="alert" className="text-caption text-admin-danger">
          {failure}
        </p>
      ) : null}
    </div>
  );
}
