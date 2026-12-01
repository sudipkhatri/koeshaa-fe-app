"use client";

import type { components } from "@keoshaa/api-client";
import { create } from "zustand";

import { cursorListSlice, type CursorListSlice } from "@/lib/create-cursor-list-store";
import type { RowChoice } from "@/components/ui/data-table";

type OrganisationKind = components["schemas"]["OrganisationKind"];

type OrganisationsTableState = CursorListSlice & {
  kind: OrganisationKind | "";
  searchDraft: string;
  search: string;
  setKind: (kind: OrganisationKind | "") => void;
  setSearchDraft: (draft: string) => void;
  applySearch: (value?: string) => void;
  reset: () => void;
};

const initialSorting = [{ id: "created_at", desc: true }];

export const useOrganisationsTableStore = create<OrganisationsTableState>((set, get) => ({
  ...cursorListSlice<OrganisationsTableState>(set, initialSorting),
  kind: "school",
  searchDraft: "",
  search: "",
  setKind: (kind) => set({ kind, cursors: [null] }),
  setSearchDraft: (searchDraft) => set({ searchDraft }),
  applySearch: (value) => {
    const search = (value ?? get().searchDraft).trim();
    set({ searchDraft: search, search, cursors: [null] });
  },
  reset: () =>
    set({
      kind: "school",
      searchDraft: "",
      search: "",
      pageSize: 20 as RowChoice,
      cursors: [null],
      sorting: [...initialSorting],
    }),
}));
