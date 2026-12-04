"use client";

import { create } from "zustand";

export type TaskKind = "upload" | "delete" | "move" | "export" | "bulk";
export type TaskStatus = "running" | "finished" | "failed";

export interface BackgroundTask {
  id: string;
  kind: TaskKind;
  label: string;
  status: TaskStatus;
  done: number;
  total: number;
  detail?: string;
  startedAt: number;
}

type TaskState = {
  tasks: BackgroundTask[];
  start: (task: Omit<BackgroundTask, "id" | "status" | "done" | "startedAt">) => string;
  update: (id: string, change: Partial<Omit<BackgroundTask, "id">>) => void;
  dismiss: (id: string) => void;
  clearFinished: () => void;
};

let nextId = 0;

/** Work running in this browser (uploads, bulk changes, exports), for the background tasks panel. */
export const useBackgroundTasks = create<TaskState>((set) => ({
  tasks: [],
  start: (task) => {
    nextId += 1;
    const id = `task-${nextId}`;
    set((state) => ({
      tasks: [{ ...task, id, status: "running", done: 0, startedAt: Date.now() }, ...state.tasks],
    }));
    return id;
  },
  update: (id, change) =>
    set((state) => ({ tasks: state.tasks.map((t) => (t.id === id ? { ...t, ...change } : t)) })),
  dismiss: (id) => set((state) => ({ tasks: state.tasks.filter((t) => t.id !== id) })),
  clearFinished: () =>
    set((state) => ({ tasks: state.tasks.filter((t) => t.status === "running") })),
}));

/** Runs `work` as a tracked task: running while it runs, then finished or failed. */
export async function trackTask<T>(
  task: Omit<BackgroundTask, "id" | "status" | "done" | "startedAt">,
  work: () => Promise<T>,
): Promise<T> {
  const { start, update } = useBackgroundTasks.getState();
  const id = start(task);
  try {
    const result = await work();
    update(id, { status: "finished", done: task.total });
    return result;
  } catch (error) {
    update(id, { status: "failed" });
    throw error;
  }
}
