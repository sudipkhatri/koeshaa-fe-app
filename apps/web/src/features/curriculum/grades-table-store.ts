"use client";

import type { SortingState } from "@tanstack/react-table";
import { create } from "zustand";

type GradesTableState = {
  sorting: SortingState;
  setSorting: (sorting: SortingState) => void;
  reset: () => void;
};

const initialSorting: SortingState = [{ id: "sort_order", desc: false }];

export const useGradesTableStore = create<GradesTableState>((set) => ({
  sorting: [...initialSorting],
  setSorting: (sorting) => set({ sorting }),
  reset: () => set({ sorting: [...initialSorting] }),
}));
