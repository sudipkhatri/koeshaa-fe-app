import { NetworkError } from "@keoshaa/core";

import { requireData } from "@/features/admin/api";
import { api } from "@/lib/api";

import type { DriveNode } from "./api";

export type ConflictChoice = "replace" | "keep_both";

const PART_CONCURRENCY = 3;
const REFRESH_BATCH = 1000;
const CONTENT_TYPE = /^[\w.+-]+\/[\w.+-]+$/;
const FALLBACK_TYPE = "application/octet-stream";

/** Storage refused a part (expired URL or a storage-side error), not the Keoshaa API. */
export class PartUploadError extends Error {
  constructor(readonly status: number) {
    super(`PART_${status}`);
  }
}

export function contentTypeOf(file: File): string {
  return CONTENT_TYPE.test(file.type) ? file.type : FALLBACK_TYPE;
}

async function refreshParts(uploadId: string, partNumbers: number[]): Promise<Map<number, string>> {
  const { data } = await api.POST("/api/v1/drive/uploads/{upload_id}/parts/refresh", {
    params: { path: { upload_id: uploadId } },
    body: { part_numbers: partNumbers },
  });
  return new Map(requireData(data).parts.map((part) => [part.part_number, part.url]));
}

async function putPart(url: string, body: Blob, signal: AbortSignal | undefined): Promise<number> {
  try {
    const response = await fetch(url, { method: "PUT", body, ...(signal ? { signal } : {}) });
    return response.status;
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new NetworkError();
  }
}

/** A started upload; kept after a failure so "Try again" resumes it instead of starting over. */
export type UploadSession = {
  uploadId: string;
  partSize: number;
  partCount: number;
  storedParts: ReadonlySet<number>;
};

async function startUpload(
  file: File,
  parentId: string | null,
  onConflict: ConflictChoice | undefined,
): Promise<{ session: UploadSession; partUrls: Map<number, string> }> {
  const { data } = await api.POST("/api/v1/drive/uploads", {
    body: {
      name: file.name,
      size: file.size,
      content_type: contentTypeOf(file),
      parent_id: parentId,
      ...(onConflict ? { on_conflict: onConflict } : {}),
    },
  });
  const upload = requireData(data);
  return {
    session: {
      uploadId: upload.upload_id,
      partSize: upload.part_size,
      partCount: upload.part_count,
      storedParts: new Set(),
    },
    partUrls: new Map(upload.parts.map((part) => [part.part_number, part.url])),
  };
}

const partBytes = (session: UploadSession, file: File, partNumber: number) =>
  Math.min(session.partSize, file.size - (partNumber - 1) * session.partSize);

const storedBytes = (session: UploadSession, file: File) =>
  [...session.storedParts].reduce(
    (total, partNumber) => total + partBytes(session, file, partNumber),
    0,
  );

async function fillMissingUrls(
  uploadId: string,
  partNumbers: number[],
  partUrls: Map<number, string>,
): Promise<void> {
  const missing = partNumbers.filter((partNumber) => !partUrls.has(partNumber));
  for (let start = 0; start < missing.length; start += REFRESH_BATCH) {
    const batch = await refreshParts(uploadId, missing.slice(start, start + REFRESH_BATCH));
    for (const [partNumber, url] of batch) partUrls.set(partNumber, url);
  }
}

/**
 * Uploads `file` in the parts the API asks for, straight to storage, then completes it.
 * Without `onConflict` a same-name file answers 409 `DRIVE_NAME_CONFLICT`. With `resume`, only
 * the parts not yet stored are sent. `onSession` hears every step so a failure can resume.
 */
export async function uploadFile(options: {
  file: File;
  parentId: string | null;
  onConflict?: ConflictChoice;
  resume?: UploadSession;
  onSession?: (session: UploadSession) => void;
  onProgress: (sentBytes: number) => void;
  signal?: AbortSignal;
}): Promise<DriveNode> {
  const { file, parentId, onConflict, resume, onSession, onProgress, signal } = options;
  const started = resume
    ? { session: resume, partUrls: new Map<number, string>() }
    : await startUpload(file, parentId, onConflict);
  const { partUrls } = started;
  let session = started.session;
  onSession?.(session);

  const pendingParts = Array.from({ length: session.partCount }, (_, index) => index + 1).filter(
    (partNumber) => !session.storedParts.has(partNumber),
  );
  await fillMissingUrls(session.uploadId, pendingParts, partUrls);

  let sentBytes = storedBytes(session, file);
  onProgress(sentBytes);
  const sendPart = async (partNumber: number) => {
    const offset = (partNumber - 1) * session.partSize;
    const blob = file.slice(offset, offset + partBytes(session, file, partNumber));
    let status = await putPart(partUrls.get(partNumber) ?? "", blob, signal);
    if (status === 403) {
      const freshUrls = await refreshParts(session.uploadId, [partNumber]);
      status = await putPart(freshUrls.get(partNumber) ?? "", blob, signal);
    }
    if (status < 200 || status >= 300) throw new PartUploadError(status);
    session = { ...session, storedParts: new Set([...session.storedParts, partNumber]) };
    onSession?.(session);
    sentBytes += blob.size;
    onProgress(sentBytes);
  };

  const queue = [...pendingParts];
  const workers = Array.from({ length: Math.min(PART_CONCURRENCY, queue.length) }, async () => {
    for (let partNumber = queue.shift(); partNumber !== undefined; partNumber = queue.shift()) {
      await sendPart(partNumber);
    }
  });
  await Promise.all(workers);

  const { data: completed } = await api.POST("/api/v1/drive/uploads/{upload_id}/complete", {
    params: { path: { upload_id: session.uploadId } },
  });
  return requireData(completed);
}
