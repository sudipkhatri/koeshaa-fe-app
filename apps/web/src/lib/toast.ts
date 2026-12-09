"use client";

import { create } from "zustand";

export type ToastVariant = "success" | "error" | "info" | "warning";

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
}

type ToastState = {
  toasts: ToastItem[];
  show: (toast: Omit<ToastItem, "id">) => string;
  dismiss: (id: string) => void;
};

let nextId = 0;
const AUTO_CLOSE_MS = 5000;

/** Toasts waiting to be shown by the app's `Toaster`. */
export const useToasts = create<ToastState>((set) => ({
  toasts: [],
  show: (toast) => {
    nextId += 1;
    const id = `toast-${nextId}`;
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }].slice(-4) }));
    return id;
  },
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));

/** Shows a toast. Errors stay until closed; the others close after a few seconds. */
export function toast(item: Omit<ToastItem, "id">): string {
  const { show, dismiss } = useToasts.getState();
  const id = show(item);
  if (item.variant !== "error" && typeof window !== "undefined") {
    window.setTimeout(() => dismiss(id), AUTO_CLOSE_MS);
  }
  return id;
}
