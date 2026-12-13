"use client";

import { useState } from "react";

import { ApiNote } from "@/components/admin/ApiNote";
import { SchoolButton } from "./school-ui";
import { useActionError } from "@/lib/use-action-error";
import { useMessages } from "@/lib/locale";

import { useDocument, useRequestDocument } from "./documents-api";

/**
 * Document kinds are a backend registry (string), not an OpenAPI enum.
 * Request only after the operator supplies a known kind.
 */
export function ProgressDocument({ organisationId }: { organisationId: string }) {
  const { translate } = useMessages();
  const request = useRequestDocument();
  const { failure, run } = useActionError();
  const [kind, setKind] = useState("");
  const [documentId, setDocumentId] = useState<string | null>(null);
  const document = useDocument(documentId, Boolean(documentId));

  return (
    <div className="flex flex-col gap-2">
      <ApiNote what={translate("school.documentKindNote")} />
      <label className="flex flex-col gap-1 text-caption">
        <span className="font-semibold text-admin-soft">{translate("school.documentKind")}</span>
        <input
          className="rounded-square border border-admin-border bg-admin-surface px-3 py-2 text-body"
          value={kind}
          onChange={(event) => setKind(event.target.value)}
          autoComplete="off"
        />
      </label>
      <SchoolButton
        pending={request.isPending}
        disabled={!kind.trim()}
        onClick={() =>
          void run(async () => {
            const created = await request.mutateAsync({
              kind: kind.trim(),
              params: { organisation_id: organisationId },
            });
            setDocumentId(created.id);
          })
        }
      >
        {translate("school.requestProgressDocument")}
      </SchoolButton>
      {document.data ? (
        <p className="text-caption text-admin-soft">
          {translate("school.documentStatus", {
            status: document.data.status,
            format: document.data.format,
          })}
        </p>
      ) : null}
      {failure ? (
        <p role="alert" className="text-caption text-admin-danger">
          {failure}
        </p>
      ) : null}
    </div>
  );
}
