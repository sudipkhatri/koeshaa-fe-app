"use client";

import type { SortingState } from "@tanstack/react-table";
import { create } from "zustand";

import type { RowChoice } from "@/components/ui/data-table";

type ContentTableState = {
  yearChoice: string | null;
  pageSize: RowChoice;
  offset: number;
  sorting: SortingState;
  setYearChoice: (yearChoice: string | null) => void;
  setPageSize: (pageSize: RowChoice) => void;
  setOffset: (offset: number) => void;
  setSorting: (sorting: SortingState) => void;
  reset: () => void;
};

const initialSorting: SortingState = [];

export const useContentTableStore = create<ContentTableState>((set) => ({
  yearChoice: null,
  pageSize: 20,
  offset: 0,
  sorting: [...initialSorting],
  setYearChoice: (yearChoice) => set({ yearChoice, offset: 0 }),
  setPageSize: (pageSize) => set({ pageSize, offset: 0 }),
  setOffset: (offset) => set({ offset }),
  setSorting: (sorting) => set({ sorting }),
  reset: () =>
    set({
      yearChoice: null,
      pageSize: 20,
      offset: 0,
      sorting: [...initialSorting],
    }),
}));
