import { describe, expect, it } from "vitest";

import { changeKindName, changeStatusMessageKey } from "./content-change-labels";

describe("content change labels", () => {
  it("maps known statuses and kinds", () => {
    expect(changeStatusMessageKey("in_review")).toBe("admin.changeWaiting");
    expect(changeStatusMessageKey("APPROVED")).toBe("admin.changeApproved");
    expect(changeStatusMessageKey("draft")).toBe("admin.changeDraft");
    expect(changeStatusMessageKey("other")).toBeNull();
    expect(changeKindName("question", (key) => key)).toBe("admin.questionItem");
    expect(changeKindName("custom", (key) => key)).toBe("custom");
  });
});
