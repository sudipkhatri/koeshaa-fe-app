import type { components } from "@keoshaa/api-client";
import { ApiError } from "@keoshaa/core";

export type ZipExport = components["schemas"]["ZipExportRead"];

const DEFAULT_INTERVAL_MS = 1_500;
const DEFAULT_MAX_ATTEMPTS = 40;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Polls until a folder zip is ready or failed. Pure of the HTTP client so tests can drive the clock.
 */
export async function waitForZipExport(
  load: (exportId: string) => Promise<ZipExport>,
  exportId: string,
  options: {
    intervalMs?: number;
    maxAttempts?: number;
    wait?: (ms: number) => Promise<void>;
  } = {},
): Promise<ZipExport> {
  const intervalMs = options.intervalMs ?? DEFAULT_INTERVAL_MS;
  const maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
  const wait = options.wait ?? sleep;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const current = await load(exportId);
    if (current.status === "ready") {
      if (!current.url) {
        throw new ApiError(500, { code: "HTTP_500", message: "HTTP_500" });
      }
      return current;
    }
    if (current.status === "failed") {
      throw new ApiError(500, {
        code: current.error_code ?? "HTTP_500",
        message: current.error_code ?? "HTTP_500",
      });
    }
    await wait(intervalMs);
  }
  throw new ApiError(504, { code: "HTTP_504", message: "HTTP_504" });
}
