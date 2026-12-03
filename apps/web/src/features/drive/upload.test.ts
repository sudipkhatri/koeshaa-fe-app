import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { API, server } from "@/test/server";

import { PartUploadError, contentTypeOf, uploadFile, type UploadSession } from "./upload";
import { UPLOAD_ID, node } from "@/test/drive-test-utils";

const STORAGE = "https://storage.test";

function serveStart(body: (request: unknown) => void, partCount: number, signed: number[]) {
  server.use(
    http.post(`${API}/api/v1/drive/uploads`, async ({ request }) => {
      body(await request.json());
      return HttpResponse.json(
        {
          success: true,
          data: {
            upload_id: UPLOAD_ID,
            node_id: node().id,
            name: "notes.pdf",
            part_size: 4,
            part_count: partCount,
            parts: signed.map((n) => ({ part_number: n, url: `${STORAGE}/old/${n}` })),
            expires_at: "2026-12-02T02:00:00Z",
          },
        },
        { status: 201 },
      );
    }),
  );
}

describe("uploadFile", () => {
  it("signs missing parts, re-signs an expired one, sends every byte and completes", async () => {
    const started: unknown[] = [];
    const refreshed: unknown[] = [];
    const sent = new Map<string, string>();
    let completed = false;
    serveStart((body) => started.push(body), 3, [1, 2]);
    server.use(
      http.post(`${API}/api/v1/drive/uploads/${UPLOAD_ID}/parts/refresh`, async ({ request }) => {
        const body = (await request.json()) as { part_numbers: number[] };
        refreshed.push(body);
        return HttpResponse.json({
          success: true,
          data: {
            parts: body.part_numbers.map((n) => ({ part_number: n, url: `${STORAGE}/new/${n}` })),
            expires_at: "2026-12-02T02:00:00Z",
          },
        });
      }),
      http.put(`${STORAGE}/old/2`, () => new HttpResponse(null, { status: 403 })),
      http.put(`${STORAGE}/:age/:n`, async ({ params, request }) => {
        sent.set(String(params.n), await request.text());
        return new HttpResponse(null, { status: 200 });
      }),
      http.post(`${API}/api/v1/drive/uploads/${UPLOAD_ID}/complete`, () => {
        completed = true;
        return HttpResponse.json({ success: true, data: node({ scan_status: "pending" }) });
      }),
    );
    const progress: number[] = [];

    const result = await uploadFile({
      file: new File(["abcdefghij"], "notes.pdf", { type: "application/pdf" }),
      parentId: null,
      onProgress: (bytes) => progress.push(bytes),
    });

    expect(started).toEqual([
      { name: "notes.pdf", size: 10, content_type: "application/pdf", parent_id: null },
    ]);
    expect(refreshed).toEqual([{ part_numbers: [3] }, { part_numbers: [2] }]);
    expect(Object.fromEntries(sent)).toEqual({ "1": "abcd", "2": "efgh", "3": "ij" });
    expect(progress.at(-1)).toBe(10);
    expect(completed).toBe(true);
    expect(result.scan_status).toBe("pending");
  });

  it("passes the conflict choice and stops when storage refuses a part", async () => {
    const started: unknown[] = [];
    serveStart((body) => started.push(body), 1, [1]);
    server.use(http.put(`${STORAGE}/old/1`, () => new HttpResponse(null, { status: 500 })));

    await expect(
      uploadFile({
        file: new File(["abc"], "notes.pdf", { type: "application/pdf" }),
        parentId: "01J9Z8Y7X6W5V4T3S2R1Q0P9F1",
        onConflict: "keep_both",
        onProgress: () => undefined,
      }),
    ).rejects.toBeInstanceOf(PartUploadError);
    expect(started[0]).toMatchObject({
      on_conflict: "keep_both",
      parent_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9F1",
    });
  });

  it("resumes a failed upload with the same upload id, sending only the missing parts", async () => {
    let starts = 0;
    const sent: string[] = [];
    const refreshed: unknown[] = [];
    let failPart2 = true;
    serveStart(() => (starts += 1), 3, [1, 2, 3]);
    server.use(
      http.post(`${API}/api/v1/drive/uploads/${UPLOAD_ID}/parts/refresh`, async ({ request }) => {
        const body = (await request.json()) as { part_numbers: number[] };
        refreshed.push(body);
        return HttpResponse.json({
          success: true,
          data: {
            parts: body.part_numbers.map((n) => ({ part_number: n, url: `${STORAGE}/new/${n}` })),
            expires_at: "2026-12-02T02:00:00Z",
          },
        });
      }),
      http.put(`${STORAGE}/:age/:n`, ({ params }) => {
        if (params.n === "2" && failPart2) return new HttpResponse(null, { status: 500 });
        sent.push(String(params.n));
        return new HttpResponse(null, { status: 200 });
      }),
      http.post(`${API}/api/v1/drive/uploads/${UPLOAD_ID}/complete`, () =>
        HttpResponse.json({ success: true, data: node() }),
      ),
    );
    const file = new File(["abcdefghij"], "notes.pdf", { type: "application/pdf" });
    let session: UploadSession | undefined;
    await expect(
      uploadFile({ file, parentId: null, onSession: (s) => (session = s), onProgress: () => {} }),
    ).rejects.toBeInstanceOf(PartUploadError);
    expect(session?.uploadId).toBe(UPLOAD_ID);
    expect(session?.storedParts.has(2)).toBe(false);

    failPart2 = false;
    const before = new Set(sent);
    const progress: number[] = [];
    await uploadFile({
      file,
      parentId: null,
      resume: session!,
      onProgress: (bytes) => progress.push(bytes),
    });
    expect(starts).toBe(1);
    const resent = sent.filter((n, index) => index >= before.size || !before.has(n));
    expect(resent).toContain("2");
    expect(resent.filter((partNumber) => session!.storedParts.has(Number(partNumber)))).toEqual([]);
    expect(refreshed.at(-1)).toEqual({
      part_numbers: [1, 2, 3].filter((partNumber) => !session!.storedParts.has(partNumber)),
    });
    expect(progress.at(-1)).toBe(10);
  });

  it("falls back to a generic type when the browser gives none", () => {
    expect(contentTypeOf(new File(["x"], "notes"))).toBe("application/octet-stream");
    expect(contentTypeOf(new File(["x"], "a.png", { type: "image/png" }))).toBe("image/png");
  });
});
