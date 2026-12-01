"use client";

import type { SortingState } from "@tanstack/react-table";
import { create } from "zustand";

import type { RowChoice } from "@/components/ui/data-table";

type ReleasesPublishedState = {
  pageSize: RowChoice;
  offset: number;
  sorting: SortingState;
  setPageSize: (pageSize: RowChoice) => void;
  setOffset: (offset: number) => void;
  setSorting: (sorting: SortingState) => void;
  reset: () => void;
};

const initialSorting: SortingState = [];

export const useReleasesPublishedStore = create<ReleasesPublishedState>((set) => ({
  pageSize: 20,
  offset: 0,
  sorting: [...initialSorting],
  setPageSize: (pageSize) => set({ pageSize, offset: 0 }),
  setOffset: (offset) => set({ offset }),
  setSorting: (sorting) => set({ sorting, offset: 0 }),
  reset: () => set({ pageSize: 20, offset: 0, sorting: [...initialSorting] }),
}));
