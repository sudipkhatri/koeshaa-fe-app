import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ORG } from "@/test/school-portal-ids";
import { mockMeAndSchools, ok, renderSchool } from "@/test/school-portal-test-utils";
import { API, server } from "@/test/server";

import { SchoolImportScreen } from "./SchoolImportScreen";

const uploadFile = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => `/school/${ORG}/import`,
  useParams: () => ({ organisationId: ORG }),
}));

vi.mock("@/features/drive/upload", () => ({
  uploadFile: (...args: unknown[]) => uploadFile(...args),
}));

const IMPORT_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9I1";
const FILE_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9F1";

describe("school student import", () => {
  beforeEach(() => {
    uploadFile.mockReset();
    uploadFile.mockResolvedValue({ id: FILE_ID });
  });

  it("uploads a sheet, shows rows, then confirms", async () => {
    mockMeAndSchools();
    const created: unknown[] = [];
    let confirmed = false;
    server.use(
      http.post(`${API}/api/v1/organisations/${ORG}/student-imports`, async ({ request }) => {
        created.push(await request.json());
        return ok({
          id: IMPORT_ID,
          status: "validated",
          report: { total: 1, counts: { ready: 1 }, free_seats: 2, finished: true },
          created_at: "2026-04-14T04:00:00Z",
          confirmed_at: null,
        });
      }),
      http.get(`${API}/api/v1/organisations/${ORG}/student-imports/${IMPORT_ID}`, () =>
        ok({
          id: IMPORT_ID,
          status: confirmed ? "confirmed" : "validated",
          report: { total: 1, counts: { ready: 1 }, free_seats: 2, finished: true },
          created_at: "2026-04-14T04:00:00Z",
          confirmed_at: confirmed ? "2026-04-14T05:00:00Z" : null,
          rows: [
            {
              id: "01J9Z8Y7X6W5V4T3S2R1Q0P9R1",
              row_no: 2,
              result: confirmed ? "created" : "ready",
              data: { name: "Mina Rai", grade: "9", section: "A" },
              errors: null,
              user_id: confirmed ? "01J9Z8Y7X6W5V4T3S2R1Q0P9S2" : null,
            },
          ],
        }),
      ),
      http.post(`${API}/api/v1/organisations/${ORG}/student-imports/${IMPORT_ID}/confirm`, () => {
        confirmed = true;
        return ok({ id: IMPORT_ID, status: "confirmed" });
      }),
    );

    renderSchool(<SchoolImportScreen organisationId={ORG} />);
    expect(await screen.findByRole("heading", { name: "Add students" })).toBeTruthy();

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["name,grade\nMina,9"], "students.csv", { type: "text/csv" });
    fireEvent.change(input, { target: { files: [file] } });

    expect(await screen.findByText(/Mina Rai/)).toBeTruthy();
    expect(screen.getByText("Ready")).toBeTruthy();
    expect(created).toEqual([{ file_id: FILE_ID }]);
    expect(uploadFile).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Confirm import" }));
    await waitFor(() => expect(screen.getByText("Created")).toBeTruthy());
    expect(screen.getByRole("button", { name: "Download temporary passwords" })).toBeTruthy();
  });

  it("surfaces upload failure without losing the page", async () => {
    mockMeAndSchools();
    uploadFile.mockRejectedValue(new TypeError("Failed to fetch"));
    renderSchool(<SchoolImportScreen organisationId={ORG} />);
    await screen.findByRole("heading", { name: "Add students" });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(["x"], "students.csv", { type: "text/csv" })] },
    });
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Upload filled sheet" })).toBeTruthy();
  });
});
