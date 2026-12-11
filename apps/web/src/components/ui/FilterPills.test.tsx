import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { FilterPills } from "./FilterPills";

describe("FilterPills", () => {
  it("marks the chosen pill and reports a new choice", () => {
    const onChange = vi.fn();
    render(
      <FilterPills
        label="Kind"
        value="all"
        onChange={onChange}
        options={[
          { value: "all", label: "Everyone" },
          { value: "staff", label: "Staff" },
        ]}
      />,
    );
    expect(screen.getByRole("button", { name: "Everyone" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(screen.getByRole("button", { name: "Staff" }).getAttribute("aria-pressed")).toBe(
      "false",
    );
    fireEvent.click(screen.getByRole("button", { name: "Staff" }));
    expect(onChange).toHaveBeenCalledWith("staff");
  });
});
