"use client";

import { isApiError } from "@keoshaa/core";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";

import { refreshDrive } from "./api";
import { uploadFile, type ConflictChoice, type UploadSession } from "./upload";

export type UploadItem = {
  id: string;
  file: File;
  parentId: string | null;
  sent: number;
  state: "uploading" | "conflict" | "failed" | "done";
  error: unknown;
  /** Set once the server has opened the upload; a retry resumes it. */
  session: UploadSession | null;
};

/** The server no longer has the upload, so a retry has to start a new one. */
const EXPIRED_UPLOAD_CODES = ["DRIVE_UPLOAD_NOT_FOUND", "DRIVE_UPLOAD_NOT_PENDING"];

let nextId = 0;

/** Uploads files one by one per pick, keeping conflicts and failures until the user acts. */
/** How one upload ended: stored, waiting for a same-name choice, or failed. */
export type UploadOutcome = "done" | "conflict" | "failed";

export function useUploads() {
  const queryClient = useQueryClient();
  const [items, setItems] = useState<UploadItem[]>([]);

  const patch = useCallback((id: string, change: Partial<UploadItem>) => {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...change } : item)));
  }, []);
  const drop = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const run = useCallback(
    async (
      item: UploadItem,
      onConflict?: ConflictChoice,
      resume?: UploadSession,
    ): Promise<UploadOutcome> => {
      let session = resume ?? null;
      patch(item.id, { state: "uploading", sent: 0, error: null });
      try {
        await uploadFile({
          file: item.file,
          parentId: item.parentId,
          ...(onConflict ? { onConflict } : {}),
          ...(resume ? { resume } : {}),
          onSession: (next) => {
            session = next;
          },
          onProgress: (sent) => patch(item.id, { sent }),
        });
        patch(item.id, { state: "done", sent: item.file.size, session: null });
        void refreshDrive(queryClient);
        return "done";
      } catch (error) {
        if (!onConflict && !resume && isApiError(error, "DRIVE_NAME_CONFLICT")) {
          patch(item.id, { state: "conflict", session: null });
          return "conflict";
        }
        const uploadExpired = EXPIRED_UPLOAD_CODES.some((code) => isApiError(error, code));
        patch(item.id, { state: "failed", error, session: uploadExpired ? null : session });
        return "failed";
      }
    },
    [patch, queryClient],
  );

  const start = useCallback(
    async (files: readonly File[], parentId: string | null) => {
      const added = files.map((file): UploadItem => ({
        id: `upload-${(nextId += 1)}`,
        file,
        parentId,
        sent: 0,
        state: "uploading",
        error: null,
        session: null,
      }));
      setItems((current) => [...current, ...added]);
      const outcomes: UploadOutcome[] = [];
      for (const item of added) outcomes.push(await run(item));
      return outcomes;
    },
    [run],
  );

  const resolve = useCallback(
    (item: UploadItem, choice: ConflictChoice | null) => {
      if (choice === null) drop(item.id);
      else void run(item, choice);
    },
    [drop, run],
  );

  const retry = useCallback(
    (item: UploadItem) => {
      void run(item, undefined, item.session ?? undefined);
    },
    [run],
  );

  const clearFinished = useCallback(() => {
    setItems((current) => current.filter((item) => item.state !== "done"));
  }, []);

  return { items, start, resolve, retry, dismiss: drop, clearFinished };
}
