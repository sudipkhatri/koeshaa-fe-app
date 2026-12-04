import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { toast, useToasts } from "@/lib/toast";
import { renderAdmin } from "@/test/admin-test-utils";

import { Toast, Toaster } from "./Toast";

beforeEach(() => useToasts.setState({ toasts: [] }));
afterEach(() => vi.useRealTimers());

describe("Toast", () => {
  it("shows title and description, with an alert role for errors", () => {
    renderAdmin(<Toast variant="error" title="Could not save" description="Roles" />);
    expect(screen.getByRole("alert").textContent).toContain("Could not save");
    expect(screen.getByText("Roles")).toBeTruthy();
  });
});

describe("Toaster", () => {
  it("closes success toasts on its own and keeps errors until closed", () => {
    vi.useFakeTimers();
    renderAdmin(<Toaster />);
    act(() => {
      toast({ variant: "success", title: "Account created" });
      toast({ variant: "error", title: "Could not save" });
    });
    expect(screen.getByText("Account created")).toBeTruthy();
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.queryByText("Account created")).toBeNull();
    expect(screen.getByText("Could not save")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByText("Could not save")).toBeNull();
  });
});
