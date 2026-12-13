"use client";

import { useState } from "react";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { useActionError } from "@/lib/use-action-error";
import { useMessages } from "@/lib/locale";

import { useContentImport, useCreateContentImport } from "./content-edit-api";
import { useSubmitReview } from "./content-reviews-api";

export function ContentImportTools() {
  const { translate } = useMessages();
  const { failure, note, run } = useActionError();
  const [subjectId, setSubjectId] = useState("");
  const [fileId, setFileId] = useState("");
  const [importId, setImportId] = useState<string | null>(null);
  const [reviewId, setReviewId] = useState("");
  const createImport = useCreateContentImport();
  const importStatus = useContentImport(importId, Boolean(importId));
  const submitReview = useSubmitReview();

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <AdminTextInput
          label={translate("admin.subjectId")}
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
        />
        <AdminTextInput
          label={translate("admin.driveFileId")}
          value={fileId}
          onChange={(e) => setFileId(e.target.value)}
        />
        <AdminButton
          size="sm"
          pending={createImport.isPending}
          disabled={!subjectId.trim() || !fileId.trim()}
          onClick={() =>
            void run(async () => {
              const created = await createImport.mutateAsync({
                subject_id: subjectId.trim(),
                file_id: fileId.trim(),
              });
              setImportId(created.id);
            }, translate("admin.importQueued"))
          }
        >
          {translate("admin.startImport")}
        </AdminButton>
        {importStatus.data ? (
          <p className="text-caption text-admin-soft">
            {translate("admin.importStatus", { status: importStatus.data.status })}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <AdminTextInput
          label={translate("admin.reviewId")}
          value={reviewId}
          onChange={(e) => setReviewId(e.target.value)}
        />
        <AdminButton
          size="sm"
          pending={submitReview.isPending}
          disabled={!reviewId.trim()}
          onClick={() => void run(() => submitReview.mutateAsync(reviewId.trim()))}
        >
          {translate("admin.submitReview")}
        </AdminButton>
      </div>
      {note ? (
        <p role="status" className="text-caption text-admin-soft">
          {note}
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
