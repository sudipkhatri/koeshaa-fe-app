import { unreadBadge } from "./badge";

const plain = (n: number) => String(n);

describe("unreadBadge", () => {
  it("shows nothing at zero, the count up to 9, then 9+", () => {
    expect(unreadBadge(0, plain)).toBeUndefined();
    expect(unreadBadge(3, plain)).toBe("3");
    expect(unreadBadge(9, plain)).toBe("9");
    expect(unreadBadge(12, plain)).toBe("9+");
  });

  it("uses the page language's digits", () => {
    expect(unreadBadge(4, (n) => n.toLocaleString("ne-NP"))).toBe((4).toLocaleString("ne-NP"));
  });
});
