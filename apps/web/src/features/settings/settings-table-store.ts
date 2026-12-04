"use client";

import type { SortingState } from "@tanstack/react-table";
import { create } from "zustand";

export type SettingScopeFilter = "" | "platform" | "grade_level";

type SettingsTableState = {
  search: string;
  scope: SettingScopeFilter;
  sorting: SortingState;
  setSearch: (search: string) => void;
  setScope: (scope: SettingScopeFilter) => void;
  setSorting: (sorting: SortingState) => void;
  reset: () => void;
};

const initialSorting: SortingState = [{ id: "key", desc: false }];

export const useSettingsTableStore = create<SettingsTableState>((set) => ({
  search: "",
  scope: "",
  sorting: [...initialSorting],
  setSearch: (search) => set({ search }),
  setScope: (scope) => set({ scope }),
  setSorting: (sorting) => set({ sorting }),
  reset: () => set({ search: "", scope: "", sorting: [...initialSorting] }),
}));
