import { describe, expect, it } from "vitest";

import { useReleasesPublishedStore } from "./releases-published-store";

describe("releases published store", () => {
  it("resets offset when sorting changes", () => {
    useReleasesPublishedStore.getState().reset();
    useReleasesPublishedStore.getState().setOffset(40);
    useReleasesPublishedStore.getState().setSorting([{ id: "version", desc: true }]);
    expect(useReleasesPublishedStore.getState().offset).toBe(0);
    expect(useReleasesPublishedStore.getState().sorting).toEqual([{ id: "version", desc: true }]);
  });
});
