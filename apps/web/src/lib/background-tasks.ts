"use client";

import { create } from "zustand";

import { toast } from "./toast";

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

/** Runs `work` as a tracked task: running, then finished or failed; with `messages`, also a toast. */
export async function trackTask<T>(
  task: Omit<BackgroundTask, "id" | "status" | "done" | "startedAt">,
  work: () => Promise<T>,
  messages?: { done: string; failed: string },
): Promise<T> {
  const { start, update } = useBackgroundTasks.getState();
  const id = start(task);
  try {
    const result = await work();
    update(id, { status: "finished", done: task.total });
    if (messages) toast({ variant: "success", title: messages.done, description: task.detail });
    return result;
  } catch (error) {
    update(id, { status: "failed" });
    if (messages) toast({ variant: "error", title: messages.failed, description: task.detail });
    throw error;
  }
}
