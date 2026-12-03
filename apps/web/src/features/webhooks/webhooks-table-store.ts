"use client";

import type { SortingState } from "@tanstack/react-table";
import { create } from "zustand";

type WebhooksTableState = {
  sorting: SortingState;
  setSorting: (sorting: SortingState) => void;
  reset: () => void;
};

const initialSorting: SortingState = [{ id: "name", desc: false }];

export const useWebhooksTableStore = create<WebhooksTableState>((set) => ({
  sorting: [...initialSorting],
  setSorting: (sorting) => set({ sorting }),
  reset: () => set({ sorting: [...initialSorting] }),
}));
