"use client";

import { useState } from "react";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { useActionError } from "@/lib/use-action-error";
import { useMessages } from "@/lib/locale";

import { useEditContentItem } from "./content-edit-api";

export function ItemEditTools() {
  const { translate } = useMessages();
  const { failure, run } = useActionError();
  const [entityType, setEntityType] = useState<"chapter" | "topic" | "concept" | "question">(
    "topic",
  );
  const [entityId, setEntityId] = useState("");
  const [fieldName, setFieldName] = useState("name");
  const [fieldValue, setFieldValue] = useState("");
  const editItem = useEditContentItem();

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <AdminTextInput
          label={translate("admin.entityId")}
          value={entityId}
          onChange={(e) => setEntityId(e.target.value)}
        />
        <AdminTextInput
          label={translate("admin.entityType")}
          value={entityType}
          onChange={(e) =>
            setEntityType(e.target.value as "chapter" | "topic" | "concept" | "question")
          }
        />
        <AdminTextInput
          label={translate("admin.fieldName")}
          value={fieldName}
          onChange={(e) => setFieldName(e.target.value)}
        />
        <AdminTextInput
          label={translate("admin.fieldValue")}
          value={fieldValue}
          onChange={(e) => setFieldValue(e.target.value)}
        />
        <AdminButton
          size="sm"
          pending={editItem.isPending}
          disabled={!entityId.trim() || !fieldName.trim()}
          onClick={() =>
            void run(() =>
              editItem.mutateAsync({
                entityType,
                entityId: entityId.trim(),
                fields: { [fieldName.trim()]: fieldValue },
              }),
            )
          }
        >
          {translate("admin.editItem")}
        </AdminButton>
      </div>
      {failure ? (
        <p role="alert" className="text-caption text-admin-danger">
          {failure}
        </p>
      ) : null}
    </div>
  );
}
