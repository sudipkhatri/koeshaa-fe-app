import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { RouteError } from "./RouteError";

describe("RouteError", () => {
  it("shows the error and retries", () => {
    const onRetry = vi.fn();
    render(<RouteError onRetry={onRetry} />);
    expect(screen.getByRole("alert").textContent).toContain("Oops, that was on us");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
