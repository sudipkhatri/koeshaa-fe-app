import { toPlacement } from "./use-dashboard-layout";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DashboardGrid } from "./DashboardGrid";
import { mergeLayout } from "./use-dashboard-layout";
import { renderAdmin } from "@/test/admin-test-utils";

const handlers = new Map<string, () => void>();
const nodes = [
  { id: "b", x: 0, y: 0, w: 6, h: 2 },
  { id: "a", x: 6, y: 0, w: 6, h: 3 },
];
const destroy = vi.fn();

vi.mock("gridstack", () => ({
  GridStack: {
    init: () => ({
      engine: { nodes },
      destroy,
      on: (name: string, handler: () => void) => {
        handlers.set(name, handler);
      },
    }),
  },
}));

const items = [
  { id: "a", x: 0, y: 2, w: 6, h: 2, name: "Alpha", content: <p>Alpha</p> },
  { id: "b", x: 0, y: 0, w: 6, h: 2, name: "Beta", content: <p>Beta</p> },
];

function setWide(matches: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({
    matches,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
}

afterEach(() => {
  handlers.clear();
  vi.restoreAllMocks();
});

describe("mergeLayout", () => {
  const widgets = [
    {
      id: "one",
      label: "admin.overview",
      description: "admin.overview",
      icon: "overview",
      x: 0,
      y: 0,
      w: 4,
      h: 2,
    },
    {
      id: "two",
      label: "admin.overview",
      description: "admin.overview",
      icon: "overview",
      x: 4,
      y: 0,
      w: 4,
      h: 2,
    },
  ] as const;

  it("uses the defaults when nothing is saved", () => {
    expect(mergeLayout(widgets, null)).toEqual([
      { id: "one", x: 0, y: 0, w: 4, h: 2, hidden: false },
      { id: "two", x: 4, y: 0, w: 4, h: 2, hidden: false },
    ]);
  });

  it("keeps saved placements, drops unknown widgets and adds new ones", () => {
    const merged = mergeLayout(widgets, [
      { id: "two", x: 0, y: 4, w: 12, h: 3, hidden: true },
      { id: "gone", x: 0, y: 0, w: 1, h: 1, hidden: false },
    ]);
    expect(merged).toEqual([
      { id: "one", x: 0, y: 0, w: 4, h: 2, hidden: false },
      { id: "two", x: 0, y: 4, w: 12, h: 3, hidden: true },
    ]);
  });
});

describe("DashboardGrid", () => {
  it("stacks widgets top to bottom on a phone", () => {
    setWide(false);
    renderAdmin(<DashboardGrid label="Widgets" items={items} onMove={vi.fn()} onHide={vi.fn()} />);
    const rows = within(screen.getByRole("list", { name: "Widgets" })).getAllByRole("listitem");
    expect(rows.map((row) => row.querySelector("p")?.textContent)).toEqual(["Beta", "Alpha"]);
  });

  it("hides a widget from its own close button", () => {
    setWide(false);
    const onHide = vi.fn();
    renderAdmin(<DashboardGrid label="Widgets" items={items} onMove={vi.fn()} onHide={onHide} />);
    fireEvent.click(screen.getByRole("button", { name: "Hide Alpha" }));
    expect(onHide).toHaveBeenCalledWith("a");
  });

  it("reports every placement after a drag on a wide screen", async () => {
    setWide(true);
    const onMove = vi.fn();
    const { unmount } = renderAdmin(
      <DashboardGrid label="Widgets" items={items} onMove={onMove} onHide={vi.fn()} />,
    );
    const first = screen.getAllByRole("listitem")[0];
    expect(first?.getAttribute("gs-w")).toBe("6");
    await waitFor(() => expect(handlers.has("dragstop resizestop")).toBe(true));
    handlers.get("dragstop resizestop")?.();
    expect(onMove).toHaveBeenCalledWith(nodes);
    unmount();
    expect(destroy).toHaveBeenCalledWith(false);
  });
});

describe("toPlacement", () => {
  it("keeps a placement inside what the server accepts", () => {
    expect(toPlacement({ id: "a", x: 10, y: 250, w: 6, h: 31, hidden: false })).toEqual({
      id: "a",
      x: 6,
      y: 200,
      w: 6,
      h: 24,
      hidden: false,
    });
  });
});
