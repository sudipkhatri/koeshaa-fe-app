"use client";

import type { SortingState } from "@tanstack/react-table";
import { create } from "zustand";

import type { RowChoice } from "@/components/ui/data-table";

export type PoolChoice = "all" | "in" | "out";

type SubjectsTableState = {
  poolChoice: PoolChoice;
  setPoolChoice: (poolChoice: PoolChoice) => void;
  gradeChoice: string | null;
  streamChoice: string | null;
  showRetired: boolean;
  pageSize: RowChoice;
  offset: number;
  sorting: SortingState;
  setGradeChoice: (gradeChoice: string | null) => void;
  setStreamChoice: (streamChoice: string | null) => void;
  setShowRetired: (showRetired: boolean) => void;
  setPageSize: (pageSize: RowChoice) => void;
  setOffset: (offset: number) => void;
  setSorting: (sorting: SortingState) => void;
  reset: () => void;
};

const initialSorting: SortingState = [{ id: "curriculum_order", desc: false }];

export const useSubjectsTableStore = create<SubjectsTableState>((set) => ({
  poolChoice: "all",
  setPoolChoice: (poolChoice) => set({ poolChoice, offset: 0 }),
  gradeChoice: null,
  streamChoice: null,
  showRetired: false,
  pageSize: 20,
  offset: 0,
  sorting: initialSorting,
  setGradeChoice: (gradeChoice) => set({ gradeChoice, streamChoice: null, offset: 0 }),
  setStreamChoice: (streamChoice) => set({ streamChoice, offset: 0 }),
  setShowRetired: (showRetired) => set({ showRetired, offset: 0 }),
  setPageSize: (pageSize) => set({ pageSize, offset: 0 }),
  setOffset: (offset) => set({ offset }),
  setSorting: (sorting) => set({ sorting }),
  reset: () =>
    set({
      poolChoice: "all",
      gradeChoice: null,
      streamChoice: null,
      showRetired: false,
      pageSize: 20,
      offset: 0,
      sorting: [...initialSorting],
    }),
}));
