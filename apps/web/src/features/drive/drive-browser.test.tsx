import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { page, renderAdmin } from "@/features/admin/admin-test-utils";
import { apiError } from "@/features/account/account-test-utils";
import { server } from "@/test/server";

import { DriveBrowser, DriveTabs, type DriveView } from "./DriveBrowser";
import {
  DRIVE,
  FILE_ID,
  FOLDER_ID,
  UPLOAD_ID,
  folder,
  node,
  serveQuota,
  serveRoot,
} from "./drive-test-utils";

function Drive() {
  const [view, setView] = useState<DriveView>("files");
  return (
    <>
      <DriveTabs view={view} onView={setView} />
      <DriveBrowser view={view} />
    </>
  );
}

beforeEach(() => window.localStorage.clear());
afterEach(() => vi.restoreAllMocks());

async function openDrive() {
  renderAdmin(<Drive />);
  await screen.findByRole("button", { name: "Open Physics notes" });
}

describe("drive browser", () => {
  it("shows the quota and the root, with a being-checked file", async () => {
    serveQuota();
    serveRoot();
    await openDrive();

    expect(await screen.findByText("1.5 GB of 2 GB used")).toBeTruthy();
    expect(screen.getByText("512 MB left")).toBeTruthy();
    expect(
      screen.getByRole("progressbar", { name: "Storage used" }).getAttribute("aria-valuenow"),
    ).toBe("75");
    expect(screen.getByText("Being checked — ready in a moment")).toBeTruthy();
    expect(
      (
        screen.getByRole("button", {
          name: "Download Chemistry past paper.pdf",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false);
    expect(screen.queryByRole("button", { name: "Download Biology diagram.png" })).toBeNull();
  });

  it("opens a folder and comes back through the path", async () => {
    serveQuota();
    serveRoot();
    server.use(
      http.get(`${DRIVE}/nodes/${FOLDER_ID}/children`, () =>
        page([node({ id: "01J9Z8Y7X6W5V4T3S2R1Q0P9F9", name: "Waves.pdf", parent_id: FOLDER_ID })]),
      ),
    );
    await openDrive();

    fireEvent.click(screen.getByRole("button", { name: "Open Physics notes" }));
    expect(await screen.findByText("Waves.pdf")).toBeTruthy();
    const path = screen.getByRole("navigation", { name: "Folder path" });
    expect(within(path).getByText("Physics notes").getAttribute("aria-current")).toBe("page");

    fireEvent.click(within(path).getByRole("button", { name: "All files" }));
    expect(await screen.findByRole("button", { name: "Open Physics notes" })).toBeTruthy();
  });

  it("shows the empty folder state", async () => {
    serveQuota();
    serveRoot([]);
    renderAdmin(<Drive />);
    expect(await screen.findByText("This folder is empty")).toBeTruthy();
  });

  it("creates a folder and checks the name first", async () => {
    let body: unknown;
    serveQuota();
    serveRoot();
    server.use(
      http.post(`${DRIVE}/folders`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ success: true, data: folder }, { status: 201 });
      }),
    );
    await openDrive();

    fireEvent.click(screen.getByRole("button", { name: "New folder" }));
    fireEvent.click(screen.getByRole("button", { name: "Create" }));
    expect(await screen.findByText("Enter a name.")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Folder name"), { target: { value: " Class 11 " } });
    fireEvent.click(screen.getByRole("button", { name: "Create" }));
    await waitFor(() => expect(body).toEqual({ name: "Class 11", parent_id: null }));
    await waitFor(() => expect(screen.queryByLabelText("Folder name")).toBeNull());
  });

  it("keeps the typed name when renaming fails offline", async () => {
    serveQuota();
    serveRoot();
    server.use(http.patch(`${DRIVE}/nodes/${FILE_ID}`, () => HttpResponse.error()));
    await openDrive();

    fireEvent.click(screen.getByRole("button", { name: "Rename Chemistry past paper.pdf" }));
    const input = screen.getByRole("textbox", {
      name: "Rename Chemistry past paper.pdf",
    }) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Paper 2082.pdf" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText(/No connection/)).toBeTruthy();
    expect(input.value).toBe("Paper 2082.pdf");
  });

  it("moves an item to deleted files and restores it", async () => {
    const calls: string[] = [];
    serveQuota();
    serveRoot();
    server.use(
      http.delete(`${DRIVE}/nodes/${FILE_ID}`, () => {
        calls.push("delete");
        return HttpResponse.json({
          success: true,
          data: node({ trashed_at: "2026-12-01T00:00:00Z" }),
        });
      }),
      http.get(`${DRIVE}/trash`, () => page([node({ trashed_at: "2026-12-01T00:00:00Z" })])),
      http.post(`${DRIVE}/nodes/${FILE_ID}/restore`, () => {
        calls.push("restore");
        return HttpResponse.json({ success: true, data: node() });
      }),
    );
    await openDrive();

    fireEvent.click(screen.getByRole("button", { name: "Delete Chemistry past paper.pdf" }));
    await waitFor(() => expect(calls).toEqual(["delete"]));

    fireEvent.click(screen.getByRole("button", { name: "Deleted files" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "Restore Chemistry past paper.pdf" }),
    );
    await waitFor(() => expect(calls).toEqual(["delete", "restore"]));
  });

  it("downloads through a signed link and lists versions", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    serveQuota();
    serveRoot();
    server.use(
      http.get(`${DRIVE}/nodes/${FILE_ID}/download`, () =>
        HttpResponse.json({
          success: true,
          data: {
            url: "https://storage.test/signed",
            expires_at: "2026-12-02T01:00:00Z",
            filename: "Chemistry past paper.pdf",
            content_type: "application/pdf",
            size: 2_516_582,
          },
        }),
      ),
      http.get(`${DRIVE}/nodes/${FILE_ID}/versions`, ({ request }) => {
        const version = {
          id: "01J9Z8Y7X6W5V4T3S2R1Q0P9V1",
          size: 2_516_582,
          content_type: "application/pdf",
          scan_status: "clean",
          status: "complete",
          is_current: true,
          uploaded_by: "01JBK7R4M2QX8T3WF6N0ZVYC9D",
          created_at: "2026-11-17T04:15:00Z",
          completed_at: "2026-11-17T04:16:00Z",
          expires_at: null,
        };
        if (new URL(request.url).searchParams.get("cursor") === "older") {
          return page([
            {
              ...version,
              id: "01J9Z8Y7X6W5V4T3S2R1Q0P9V0",
              is_current: false,
              expires_at: "2026-12-17T04:15:00Z",
            },
          ]);
        }
        return page([version], "older");
      }),
    );
    await openDrive();

    fireEvent.click(screen.getByRole("button", { name: "Download Chemistry past paper.pdf" }));
    await waitFor(() =>
      expect(open).toHaveBeenCalledWith(
        "https://storage.test/signed",
        "_blank",
        "noopener,noreferrer",
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "Versions of Chemistry past paper.pdf" }));
    const panel = await screen.findByRole("region", {
      name: "Versions of Chemistry past paper.pdf",
    });
    expect(await within(panel).findByText("Current")).toBeTruthy();
    fireEvent.click(within(panel).getByRole("button", { name: "Load more" }));
    expect(await within(panel).findByText(/Kept until/)).toBeTruthy();
    await waitFor(() =>
      expect(within(panel).queryByRole("button", { name: "Load more" })).toBeNull(),
    );
  });

  it("asks before replacing a same-name file, then keeps both", async () => {
    const starts: unknown[] = [];
    serveQuota();
    serveRoot();
    server.use(
      http.post(`${DRIVE}/uploads`, async ({ request }) => {
        const body = (await request.json()) as { on_conflict?: string };
        starts.push(body);
        if (!body.on_conflict) return apiError("DRIVE_NAME_CONFLICT", 409);
        return HttpResponse.json(
          {
            success: true,
            data: {
              upload_id: UPLOAD_ID,
              node_id: "01J9Z8Y7X6W5V4T3S2R1Q0P9F7",
              name: "Chemistry past paper (1).pdf",
              part_size: 1024,
              part_count: 1,
              parts: [{ part_number: 1, url: "https://storage.test/p1" }],
              expires_at: "2026-12-02T02:00:00Z",
            },
          },
          { status: 201 },
        );
      }),
      http.put("https://storage.test/p1", () => new HttpResponse(null, { status: 200 })),
      http.post(`${DRIVE}/uploads/${UPLOAD_ID}/complete`, () =>
        HttpResponse.json({ success: true, data: node({ scan_status: "pending" }) }),
      ),
    );
    await openDrive();

    fireEvent.change(screen.getByTestId("drive-file-input"), {
      target: {
        files: [new File(["pdf"], "Chemistry past paper.pdf", { type: "application/pdf" })],
      },
    });
    expect(
      await screen.findByText("Chemistry past paper.pdf is already in this folder."),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Keep both" }));
    await waitFor(() => expect(starts).toHaveLength(2));
    expect(starts[1]).toMatchObject({ on_conflict: "keep_both" });
    await waitFor(() => expect(screen.queryByRole("region", { name: "Uploads" })).toBeNull());
  });

  it("shows a retry when the folder fails to load", async () => {
    serveQuota();
    server.use(http.get(`${DRIVE}/children`, () => apiError("HTTP_500", 500)));
    renderAdmin(<Drive />);
    expect(await screen.findByRole("button", { name: /try again/i })).toBeTruthy();
  });
});
