import { fireEvent, render, screen } from "@testing-library/react";
import Link from "next/link";
import { describe, expect, it, vi } from "vitest";

import { PageState } from "./PageState";

describe("PageState", () => {
  it("announces a failure with the title as the page heading and a retry button", () => {
    const onRetry = vi.fn();
    render(
      <PageState
        role="alert"
        title="Oops"
        message="Try later"
        retryLabel="Try again"
        onRetry={onRetry}
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Oops" })).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("Try later");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("shows a static page without a live region and with its custom action", () => {
    render(<PageState title="Not found" message="Gone" action={<Link href="/">Go home</Link>} />);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByRole("link", { name: "Go home" }).getAttribute("href")).toBe("/");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("falls back to the custom action when a retry label has no handler", () => {
    render(
      <PageState
        title="Not found"
        message="Gone"
        retryLabel="Try again"
        action={<Link href="/">Go home</Link>}
      />,
    );
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    expect(screen.getByRole("link", { name: "Go home" })).toBeTruthy();
  });
});
