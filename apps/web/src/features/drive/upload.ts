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

/**
 * Uploads `file` in the parts the API asks for, straight to storage, then completes it.
 * Without `onConflict` a same-name file answers 409 `DRIVE_NAME_CONFLICT`.
 */
export async function uploadFile(opts: {
  file: File;
  parentId: string | null;
  onConflict?: ConflictChoice;
  onProgress: (sentBytes: number) => void;
  signal?: AbortSignal;
}): Promise<DriveNode> {
  const { file, parentId, onConflict, onProgress, signal } = opts;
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
  const urls = new Map(upload.parts.map((part) => [part.part_number, part.url]));
  const numbers = Array.from({ length: upload.part_count }, (_, index) => index + 1);

  const missing = numbers.filter((number) => !urls.has(number));
  for (let start = 0; start < missing.length; start += REFRESH_BATCH) {
    const batch = await refreshParts(upload.upload_id, missing.slice(start, start + REFRESH_BATCH));
    for (const [number, url] of batch) urls.set(number, url);
  }

  let sent = 0;
  const sendPart = async (number: number) => {
    const start = (number - 1) * upload.part_size;
    const blob = file.slice(start, Math.min(start + upload.part_size, file.size));
    let status = await putPart(urls.get(number) ?? "", blob, signal);
    if (status === 403) {
      const fresh = await refreshParts(upload.upload_id, [number]);
      status = await putPart(fresh.get(number) ?? "", blob, signal);
    }
    if (status < 200 || status >= 300) throw new PartUploadError(status);
    sent += blob.size;
    onProgress(sent);
  };

  const queue = [...numbers];
  const workers = Array.from({ length: Math.min(PART_CONCURRENCY, queue.length) }, async () => {
    for (let number = queue.shift(); number !== undefined; number = queue.shift()) {
      await sendPart(number);
    }
  });
  await Promise.all(workers);

  const { data: completed } = await api.POST("/api/v1/drive/uploads/{upload_id}/complete", {
    params: { path: { upload_id: upload.upload_id } },
  });
  return requireData(completed);
}
