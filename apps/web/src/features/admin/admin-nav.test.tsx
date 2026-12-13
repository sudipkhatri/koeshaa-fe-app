import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderAdmin } from "@/test/admin-test-utils";

import { AdminNav } from "./AdminNav";

describe("admin navigation", () => {
  it("opens a section's pages without navigating when its heading is clicked", () => {
    renderAdmin(<AdminNav pathname="/admin/accounts" onClose={vi.fn()} />);
    const curriculum = screen.getByRole("button", { name: "Curriculum" });
    expect(curriculum.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("link", { name: "Academic years" })).toBeNull();
    fireEvent.click(curriculum);
    expect(curriculum.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("link", { name: "Academic years" })).toBeTruthy();
    fireEvent.click(curriculum);
    expect(screen.queryByRole("link", { name: "Academic years" })).toBeNull();
  });

  it("keeps the current section open", () => {
    renderAdmin(<AdminNav pathname="/admin/curriculum/grades" onClose={vi.fn()} />);
    expect(screen.getByRole("link", { name: "Grade levels" }).getAttribute("aria-current")).toBe(
      "page",
    );
  });
});
