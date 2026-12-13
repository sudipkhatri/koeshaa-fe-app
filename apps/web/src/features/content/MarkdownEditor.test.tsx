import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderAdmin } from "@/test/admin-test-utils";

import { MarkdownEditor } from "./MarkdownEditor";

describe("MarkdownEditor", () => {
  it("opens side by side, with the text and its preview together", () => {
    renderAdmin(
      <MarkdownEditor
        id="body"
        label="Question"
        value="**Mirror** angle"
        onChange={vi.fn()}
        onBlur={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Side by side" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(screen.getByRole("textbox", { name: "Question" })).toBeTruthy();
    expect(screen.getByText("Mirror")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Write" }));
    expect(screen.queryByText("Mirror")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    expect(screen.queryByRole("textbox", { name: "Question" })).toBeNull();
  });
});
