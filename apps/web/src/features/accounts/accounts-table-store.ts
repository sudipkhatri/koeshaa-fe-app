"use client";

import type { components } from "@keoshaa/api-client";
import { create } from "zustand";

import type { RowChoice } from "@/components/ui/data-table";
import { cursorListSlice, type CursorListSlice } from "@/lib/create-cursor-list-store";

import type { FindBy } from "./account-schemas";

type AccountKind = components["schemas"]["AccountKind"];
type IdentifierKind = components["schemas"]["IdentifierKind"];

export type AccountsApplied = {
  kind: "" | AccountKind;
  name: string | null;
  identifierKind: IdentifierKind | null;
  identifier: string | null;
};

const EMPTY: AccountsApplied = {
  kind: "",
  name: null,
  identifierKind: null,
  identifier: null,
};

type AccountsTableState = CursorListSlice & {
  findBy: FindBy;
  searchDraft: string;
  kindDraft: "" | AccountKind;
  applied: AccountsApplied;
  setFindBy: (findBy: FindBy) => void;
  setSearchDraft: (searchDraft: string) => void;
  setKindDraft: (kind: "" | AccountKind) => void;
  apply: (next: AccountsApplied) => void;
  reset: () => void;
};

const initialSorting = [{ id: "created_at", desc: true }];

export const useAccountsTableStore = create<AccountsTableState>((set) => ({
  ...cursorListSlice<AccountsTableState>(set, initialSorting),
  findBy: "phone",
  searchDraft: "",
  kindDraft: "",
  applied: EMPTY,
  setFindBy: (findBy) => set({ findBy }),
  setSearchDraft: (searchDraft) => set({ searchDraft }),
  setKindDraft: (kindDraft) => set({ kindDraft }),
  apply: (applied) => set({ applied, cursors: [null] }),
  reset: () =>
    set({
      findBy: "phone",
      searchDraft: "",
      kindDraft: "",
      applied: EMPTY,
      pageSize: 20 as RowChoice,
      cursors: [null],
      sorting: [...initialSorting],
    }),
}));
