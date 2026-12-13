import { renderHook, act } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useActionError } from "./use-action-error";

vi.mock("@/lib/locale", () => ({
  useMessages: () => ({
    locale: "en",
    translate: (key: string) => key,
  }),
}));

vi.mock("@/lib/errors", () => ({
  errorMessage: () => "failed",
  formatRetryTime: (seconds: number) => String(seconds),
}));

describe("useActionError", () => {
  it("sets a note on success and a failure on throw", async () => {
    const { result } = renderHook(() => useActionError());
    await act(async () => {
      await result.current.run(async () => undefined, "ok");
    });
    expect(result.current.note).toBe("ok");
    expect(result.current.failure).toBeNull();

    await act(async () => {
      await result.current.run(async () => {
        throw new Error("boom");
      });
    });
    expect(result.current.failure).toBe("failed");
    expect(result.current.note).toBeNull();
  });
});
