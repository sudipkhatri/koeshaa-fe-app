import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderAdmin } from "@/test/admin-test-utils";
import { serveQuota, serveRoot } from "@/test/drive-test-utils";

import { AdminDriveScreen } from "./AdminDriveScreen";

describe("AdminDriveScreen", () => {
  it("shows the Drive title, the root folder and the storage used", async () => {
    serveQuota();
    serveRoot();
    renderAdmin(<AdminDriveScreen />);
    expect(screen.getByRole("heading", { name: "Drive" })).toBeTruthy();
    expect(await screen.findByRole("button", { name: "Open Physics notes" })).toBeTruthy();
    expect(await screen.findByText("1.5 GB of 2 GB used")).toBeTruthy();
  });
});
