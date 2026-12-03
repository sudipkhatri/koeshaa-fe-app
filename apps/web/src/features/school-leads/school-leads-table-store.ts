"use client";

import type { components } from "@keoshaa/api-client";
import { create } from "zustand";

import type { RowChoice } from "@/components/ui/data-table";
import { cursorListSlice, type CursorListSlice } from "@/lib/create-cursor-list-store";

type LeadStatus = components["schemas"]["LeadStatus"];

type SchoolLeadsTableState = CursorListSlice & {
  status: LeadStatus | "";
  search: string;
  setStatus: (status: LeadStatus | "") => void;
  setSearch: (search: string) => void;
  reset: () => void;
};

const initialSorting = [{ id: "created_at", desc: true }];

export const useSchoolLeadsTableStore = create<SchoolLeadsTableState>((set) => ({
  ...cursorListSlice<SchoolLeadsTableState>(set, initialSorting),
  status: "",
  search: "",
  setStatus: (status) => set({ status, cursors: [null] }),
  setSearch: (search) => set({ search }),
  reset: () =>
    set({
      status: "",
      search: "",
      pageSize: 20 as RowChoice,
      cursors: [null],
      sorting: [...initialSorting],
    }),
}));
