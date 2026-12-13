import { ApiError } from "@keoshaa/core";
import { describe, expect, it, vi } from "vitest";

import { waitForZipExport, type ZipExport } from "./zip-export";

const base = (overrides: Partial<ZipExport> = {}): ZipExport => ({
  id: "z1",
  node_id: "f1",
  status: "queued",
  filename: "Physics notes.zip",
  included_count: null,
  skipped_count: null,
  size: null,
  url: null,
  expires_at: "2026-01-01T00:00:00Z",
  error_code: null,
  created_at: "2026-01-01T00:00:00Z",
  ...overrides,
});

describe("waitForZipExport", () => {
  it("returns when the export is ready with a URL", async () => {
    const load = vi
      .fn()
      .mockResolvedValueOnce(base({ status: "running" }))
      .mockResolvedValueOnce(base({ status: "ready", url: "https://files.example/z.zip" }));
    const wait = vi.fn().mockResolvedValue(undefined);
    const ready = await waitForZipExport(load, "z1", { wait, intervalMs: 1 });
    expect(ready.url).toBe("https://files.example/z.zip");
    expect(load).toHaveBeenCalledTimes(2);
    expect(wait).toHaveBeenCalledTimes(1);
  });

  it("throws when the export fails", async () => {
    const load = vi
      .fn()
      .mockResolvedValue(base({ status: "failed", error_code: "DRIVE_TOO_LARGE" }));
    await expect(
      waitForZipExport(load, "z1", { wait: async () => undefined }),
    ).rejects.toMatchObject({
      code: "DRIVE_TOO_LARGE",
    } satisfies Partial<ApiError>);
  });

  it("stops after the attempt budget", async () => {
    const load = vi.fn().mockResolvedValue(base({ status: "queued" }));
    await expect(
      waitForZipExport(load, "z1", { maxAttempts: 2, wait: async () => undefined }),
    ).rejects.toMatchObject({ code: "HTTP_504" });
    expect(load).toHaveBeenCalledTimes(2);
  });
});
