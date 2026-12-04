"use client";

import type { SortingState } from "@tanstack/react-table";
import { create } from "zustand";

type YearsTableState = {
  sorting: SortingState;
  setSorting: (sorting: SortingState) => void;
  reset: () => void;
};

const initialSorting: SortingState = [];

export const useYearsTableStore = create<YearsTableState>((set) => ({
  sorting: [...initialSorting],
  setSorting: (sorting) => set({ sorting }),
  reset: () => set({ sorting: [...initialSorting] }),
}));
