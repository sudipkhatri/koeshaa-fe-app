"use client";

import type { components } from "@keoshaa/api-client";
import { create } from "zustand";

import type { RowChoice } from "@/components/ui/data-table";
import { cursorListSlice, type CursorListSlice } from "@/lib/create-cursor-list-store";

type DeliveryStatus = components["schemas"]["DeliveryStatus"];
type Channel = components["schemas"]["Channel"];

type DeliveriesTableState = CursorListSlice & {
  status: DeliveryStatus | "";
  channel: Channel | "";
  setStatus: (status: DeliveryStatus | "") => void;
  setChannel: (channel: Channel | "") => void;
  reset: () => void;
};

const initialSorting = [{ id: "updated_at", desc: true }];

export const useDeliveriesTableStore = create<DeliveriesTableState>((set) => ({
  ...cursorListSlice<DeliveriesTableState>(set, initialSorting),
  status: "",
  channel: "",
  setStatus: (status) => set({ status, cursors: [null] }),
  setChannel: (channel) => set({ channel, cursors: [null] }),
  reset: () =>
    set({
      status: "",
      channel: "",
      pageSize: 20 as RowChoice,
      cursors: [null],
      sorting: [...initialSorting],
    }),
}));
