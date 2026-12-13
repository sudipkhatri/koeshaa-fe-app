import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { page, renderAdmin } from "@/test/admin-test-utils";
import { apiError } from "@/test/account-test-utils";
import { server } from "@/test/server";

import { DriveBrowser } from "./DriveBrowser";
import { DriveQuota } from "./DriveQuota";
import {
  DRIVE,
  FILE_ID,
  FOLDER_ID,
  UPLOAD_ID,
  folder,
  node,
  serveQuota,
  serveRoot,
} from "@/test/drive-test-utils";

function Drive() {
  return (
    <>
      <DriveBrowser />
      <DriveQuota />
    </>
  );
}

function menuFor(name: string) {
  fireEvent.click(screen.getByRole("button", { name: `More actions for ${name}` }));
  return screen.getByRole("menu");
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
      within(menuFor("Chemistry past paper.pdf")).getByRole("menuitem", { name: "Download" }),
    ).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(
      within(menuFor("Biology diagram.png")).queryByRole("menuitem", { name: "Download" }),
    ).toBeNull();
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

    fireEvent.click(screen.getByRole("button", { name: "Trash" }));
    fireEvent.click(screen.getByRole("button", { name: "Trash" }));
    expect(await screen.findByText("Waves.pdf")).toBeTruthy();

    fireEvent.click(
      within(screen.getByRole("navigation", { name: "Folder path" })).getByRole("button", {
        name: "Home",
      }),
    );
    expect(await screen.findByRole("button", { name: "Open Physics notes" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(await screen.findByText("Waves.pdf")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Up one folder" }));
    expect(await screen.findByRole("button", { name: "Open Physics notes" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    fireEvent.click(screen.getByRole("button", { name: "Forward" }));
    expect(await screen.findByRole("button", { name: "Open Physics notes" })).toBeTruthy();
  });

  it("searches, filters by type and switches to the list", async () => {
    serveQuota();
    serveRoot();
    await openDrive();

    expect(screen.getByText("Folders · 1")).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText("Search this folder"), {
      target: { value: "chem" },
    });
    expect(screen.queryByRole("button", { name: "Open Physics notes" })).toBeNull();
    expect(screen.getByText("Chemistry past paper.pdf")).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText("Search this folder"), { target: { value: "" } });

    fireEvent.change(screen.getByLabelText("File type"), { target: { value: "folders" } });
    expect(screen.getByRole("button", { name: "Open Physics notes" })).toBeTruthy();
    expect(screen.queryByText("Chemistry past paper.pdf")).toBeNull();
    fireEvent.change(screen.getByLabelText("File type"), { target: { value: "videos" } });
    expect(screen.getByText("Nothing in this folder matches.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("File type"), { target: { value: "all" } });

    fireEvent.click(screen.getByRole("button", { name: "List view" }));
    expect(screen.getByRole("columnheader", { name: "Size" })).toBeTruthy();
    expect(window.localStorage.getItem("keoshaa.driveLayout")).toBe("list");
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

    fireEvent.click(
      within(menuFor("Chemistry past paper.pdf")).getByRole("menuitem", { name: "Rename" }),
    );
    expect(screen.getByRole("dialog", { name: "Rename Chemistry past paper.pdf" })).toBeTruthy();
    const input = screen.getByRole("textbox", { name: "New name" }) as HTMLInputElement;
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

    fireEvent.click(
      within(menuFor("Chemistry past paper.pdf")).getByRole("menuitem", { name: "Delete" }),
    );
    fireEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", { name: "Delete" }),
    );
    await waitFor(() => expect(calls).toEqual(["delete"]));

    fireEvent.click(screen.getByRole("button", { name: "Trash" }));
    expect(screen.queryByRole("button", { name: "List view" })).toBeNull();
    fireEvent.click(
      await screen.findByRole("button", { name: "Restore Chemistry past paper.pdf" }),
    );
    await waitFor(() => expect(calls).toEqual(["delete", "restore"]));

    const path = screen.getByRole("navigation", { name: "Folder path" });
    expect(within(path).getByText("Trash").getAttribute("aria-current")).toBe("page");
    fireEvent.click(within(path).getByRole("button", { name: "Home" }));
    expect(await screen.findByRole("button", { name: "Open Physics notes" })).toBeTruthy();
  });

  it("zips a folder then opens the signed download URL", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    serveQuota();
    serveRoot();
    let polls = 0;
    server.use(
      http.post(`${DRIVE}/nodes/${FOLDER_ID}/zip`, () =>
        HttpResponse.json({
          success: true,
          data: {
            id: "01J9Z8Y7X6W5V4T3S2R1Q0P9Z1",
            node_id: FOLDER_ID,
            status: "queued",
            filename: "Physics notes.zip",
            included_count: null,
            skipped_count: null,
            size: null,
            url: null,
            expires_at: "2026-12-02T01:00:00Z",
            error_code: null,
            created_at: "2026-11-17T04:15:00Z",
          },
        }),
      ),
      http.get(`${DRIVE}/zip-exports/:exportId`, () => {
        polls += 1;
        return HttpResponse.json({
          success: true,
          data: {
            id: "01J9Z8Y7X6W5V4T3S2R1Q0P9Z1",
            node_id: FOLDER_ID,
            status: polls === 1 ? "running" : "ready",
            filename: "Physics notes.zip",
            included_count: 2,
            skipped_count: 0,
            size: 100,
            url: polls === 1 ? null : "https://storage.test/folder.zip",
            expires_at: "2026-12-02T01:00:00Z",
            error_code: null,
            created_at: "2026-11-17T04:15:00Z",
          },
        });
      }),
    );
    await openDrive();
    fireEvent.click(
      within(menuFor("Physics notes")).getByRole("menuitem", { name: "Download zip" }),
    );
    await waitFor(() =>
      expect(open).toHaveBeenCalledWith(
        "https://storage.test/folder.zip",
        "_blank",
        "noopener,noreferrer",
      ),
    );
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

    fireEvent.click(
      within(menuFor("Chemistry past paper.pdf")).getByRole("menuitem", { name: "Download" }),
    );
    await waitFor(() =>
      expect(open).toHaveBeenCalledWith(
        "https://storage.test/signed",
        "_blank",
        "noopener,noreferrer",
      ),
    );

    fireEvent.click(
      within(menuFor("Chemistry past paper.pdf")).getByRole("menuitem", { name: "Versions" }),
    );
    const panel = await screen.findByRole("dialog", {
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

    expect(screen.getByRole("region", { name: "Uploads" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Keep both" }));
    await waitFor(() => expect(starts).toHaveLength(2));
    expect(starts[1]).toMatchObject({ on_conflict: "keep_both" });
    await waitFor(() => expect(screen.queryByRole("region", { name: "Uploads" })).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: /^Upload/ }));
    expect(await screen.findByText("Nothing in progress")).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: /Done/ }));
    expect(screen.getByText("Complete")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Clear finished" }));
    expect(screen.getByText("Nothing finished yet")).toBeTruthy();
  });

  it("selects items and deletes them from the bulk bar", async () => {
    const deleted: string[] = [];
    serveQuota();
    serveRoot();
    server.use(
      http.delete(`${DRIVE}/nodes/:id`, ({ params }) => {
        deleted.push(String(params.id));
        return HttpResponse.json({ success: true, data: node() });
      }),
    );
    await openDrive();

    fireEvent.click(screen.getByRole("checkbox", { name: "Select Physics notes" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Biology diagram.png" }), {
      shiftKey: true,
    });
    const bar = screen.getByRole("toolbar", { name: "Selected items" });
    expect(within(bar).getByText("2 selected")).toBeTruthy();
    fireEvent.click(within(bar).getByRole("button", { name: "Delete" }));
    const dialog = await screen.findByRole("dialog", { name: "Delete 2 items?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(deleted).toHaveLength(2));
    await waitFor(() => expect(screen.queryByRole("toolbar")).toBeNull());
  });

  it("moves an item into another folder", async () => {
    let body: unknown;
    serveQuota();
    serveRoot();
    server.use(
      http.patch(`${DRIVE}/nodes/${FILE_ID}`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ success: true, data: node() });
      }),
    );
    await openDrive();

    fireEvent.click(
      within(menuFor("Chemistry past paper.pdf")).getByRole("menuitem", { name: "Move to…" }),
    );
    const dialog = screen.getByRole("dialog", { name: "Move 1 items" });
    expect(within(dialog).getByRole("button", { name: "Move here" })).toHaveProperty(
      "disabled",
      true,
    );
    fireEvent.click(await within(dialog).findByRole("button", { name: /Physics notes/ }));
    await waitFor(() =>
      expect(within(dialog).getByRole("button", { name: "Move here" })).toHaveProperty(
        "disabled",
        false,
      ),
    );
    fireEvent.click(within(dialog).getByRole("button", { name: "Move here" }));
    await waitFor(() => expect(body).toEqual({ parent_id: FOLDER_ID }));
  });

  it("shows details and makes a subfolder from the menu", async () => {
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

    fireEvent.click(
      within(menuFor("Chemistry past paper.pdf")).getByRole("menuitem", { name: "Details" }),
    );
    const details = screen.getByRole("dialog", { name: "Chemistry past paper.pdf" });
    expect(within(details).getByText("Virus check")).toBeTruthy();
    fireEvent.click(within(details).getByRole("button", { name: "Close" }));

    fireEvent.click(
      within(menuFor("Physics notes")).getByRole("menuitem", { name: "New subfolder" }),
    );
    fireEvent.change(screen.getByLabelText("Folder name"), { target: { value: "Waves" } });
    fireEvent.click(screen.getByRole("button", { name: "Create" }));
    await waitFor(() => expect(body).toEqual({ name: "Waves", parent_id: FOLDER_ID }));
  });

  it("answers keyboard shortcuts", async () => {
    serveQuota();
    serveRoot();
    await openDrive();

    fireEvent.keyDown(document.body, { key: "a", ctrlKey: true });
    expect(
      within(screen.getByRole("toolbar", { name: "Selected items" })).getByText("3 selected"),
    ).toBeTruthy();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.queryByRole("toolbar", { name: "Selected items" })).toBeNull();

    fireEvent.click(screen.getByRole("checkbox", { name: "Select Chemistry past paper.pdf" }));
    fireEvent.keyDown(document.body, { key: "F2" });
    expect(screen.getByRole("dialog", { name: "Rename Chemistry past paper.pdf" })).toBeTruthy();
    fireEvent.keyDown(document.body, { key: "Escape" });

    fireEvent.keyDown(document.body, { key: "n" });
    expect(screen.getByRole("dialog", { name: "New folder" })).toBeTruthy();
  });

  it("runs shortcuts from a focused checkbox", async () => {
    serveQuota();
    serveRoot();
    await openDrive();

    const checkbox = screen.getByRole("checkbox", { name: "Select Chemistry past paper.pdf" });
    fireEvent.click(checkbox);
    fireEvent.keyDown(checkbox, { key: "F2" });
    expect(screen.getByRole("dialog", { name: "Rename Chemistry past paper.pdf" })).toBeTruthy();
  });

  it("leaves Enter and Backspace to focused buttons and menu items", async () => {
    serveQuota();
    serveRoot();
    await openDrive();

    fireEvent.click(screen.getByRole("checkbox", { name: "Select Chemistry past paper.pdf" }));
    const openFolder = screen.getByRole("button", { name: "Open Physics notes" });
    expect(fireEvent.keyDown(openFolder, { key: "Enter" })).toBe(true);
    expect(fireEvent.keyDown(openFolder, { key: "Backspace" })).toBe(true);
    const download = within(menuFor("Chemistry past paper.pdf")).getByRole("menuitem", {
      name: "Download",
    });
    expect(fireEvent.keyDown(download, { key: "Enter" })).toBe(true);
    expect(
      within(screen.getByRole("toolbar", { name: "Selected items" })).getByText("1 selected"),
    ).toBeTruthy();
  });

  it("shows a retry when the folder fails to load", async () => {
    serveQuota();
    server.use(http.get(`${DRIVE}/children`, () => apiError("HTTP_500", 500)));
    renderAdmin(<Drive />);
    expect(await screen.findByRole("button", { name: /try again/i })).toBeTruthy();
  });
});
