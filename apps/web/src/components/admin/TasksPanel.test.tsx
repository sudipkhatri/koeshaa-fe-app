import { act, fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { useBackgroundTasks } from "@/lib/background-tasks";
import { renderAdmin } from "@/test/admin-test-utils";

import { TasksPanel } from "./TasksPanel";

beforeEach(() => useBackgroundTasks.setState({ tasks: [] }));

describe("TasksPanel", () => {
  it("lists tasks by status and clears finished ones", () => {
    renderAdmin(<TasksPanel />);
    act(() => {
      const { start, update } = useBackgroundTasks.getState();
      const done = start({ kind: "delete", label: "Delete", total: 3 });
      update(done, { status: "finished", done: 3 });
      start({ kind: "upload", label: "Upload", total: 2 });
    });

    fireEvent.click(screen.getByRole("button", { name: "Background tasks" }));
    const panel = screen.getByRole("region", { name: "Background tasks" });
    expect(within(panel).getByText("Finished")).toBeTruthy();
    expect(within(panel).getByText("Running")).toBeTruthy();

    fireEvent.click(within(panel).getByRole("button", { name: "Running · 1" }));
    expect(within(panel).queryByText("Delete")).toBeNull();

    fireEvent.click(within(panel).getByRole("button", { name: "All" }));
    fireEvent.click(within(panel).getByRole("button", { name: "Clear finished" }));
    expect(useBackgroundTasks.getState().tasks.map((task) => task.label)).toEqual(["Upload"]);
  });
});
