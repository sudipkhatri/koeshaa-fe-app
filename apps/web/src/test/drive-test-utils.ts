import { http, HttpResponse } from "msw";

import { page } from "./admin-test-utils";
import { API, server } from "./server";

import type { DriveNode } from "@/features/drive";

export const DRIVE = `${API}/api/v1/drive`;
export const UPLOAD_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9U1";
export const FOLDER_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9F1";
export const FILE_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9F2";
export const PENDING_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9F3";

export function node(overrides: Partial<DriveNode> = {}): DriveNode {
  return {
    id: FILE_ID,
    kind: "file",
    name: "Chemistry past paper.pdf",
    parent_id: null,
    size: 2_516_582,
    content_type: "application/pdf",
    scan_status: "clean",
    child_count: null,
    created_by: "01JBK7R4M2QX8T3WF6N0ZVYC9D",
    created_at: "2026-11-17T04:15:00Z",
    updated_at: "2026-11-17T04:15:00Z",
    trashed_at: null,
    ...overrides,
  };
}

export const folder = node({
  id: FOLDER_ID,
  kind: "folder",
  name: "Physics notes",
  size: null,
  content_type: null,
  scan_status: null,
  child_count: 2,
});

export const pending = node({
  id: PENDING_ID,
  name: "Biology diagram.png",
  scan_status: "pending",
});

export function serveQuota(used = 1_610_612_736, quota = 2_147_483_648) {
  server.use(
    http.get(DRIVE, () =>
      HttpResponse.json({
        success: true,
        data: {
          id: "01J9Z8Y7X6W5V4T3S2R1Q0P9D0",
          owner_type: "platform",
          quota_bytes: quota,
          used_bytes: used,
        },
      }),
    ),
  );
}

export function serveRoot(items: DriveNode[] = [folder, node(), pending]) {
  server.use(http.get(`${DRIVE}/children`, () => page(items)));
}
