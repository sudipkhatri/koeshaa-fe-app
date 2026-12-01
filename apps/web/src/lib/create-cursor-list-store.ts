"use client";

import type { SortingState } from "@tanstack/react-table";
import type { StoreApi } from "zustand";

import type { RowChoice } from "@/components/ui/data-table";

export type CursorListSlice = {
  pageSize: RowChoice;
  cursors: (string | null)[];
  sorting: SortingState;
  setPageSize: (pageSize: RowChoice) => void;
  setSorting: (sorting: SortingState) => void;
  pushCursor: (cursor: string | null) => void;
  popCursor: () => void;
  resetCursors: () => void;
};

type SetState<T> = StoreApi<T>["setState"];

/** Mix into a Zustand `create` body for cursor-paged, sortable admin lists. */
export function cursorListSlice<T extends CursorListSlice>(
  set: SetState<T>,
  sorting: SortingState = [],
): CursorListSlice {
  return {
    pageSize: 20,
    cursors: [null],
    sorting,
    setPageSize: (pageSize) => set({ pageSize, cursors: [null] } as Partial<T>),
    setSorting: (next) => set({ sorting: next } as Partial<T>),
    pushCursor: (cursor) => set((state) => ({ cursors: [...state.cursors, cursor] }) as Partial<T>),
    popCursor: () =>
      set((state) =>
        state.cursors.length > 1
          ? ({ cursors: state.cursors.slice(0, -1) } as Partial<T>)
          : ({} as Partial<T>),
      ),
    resetCursors: () => set({ cursors: [null] } as Partial<T>),
  };
}

export const SEARCH_DEBOUNCE_MS = 300;
