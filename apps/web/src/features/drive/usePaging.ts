"use client";

import { useCallback, useState } from "react";

import type { RowChoice } from "@/components/ui/data-table";

/** Cursor stack for a `TablePager`; `reset` goes back to the first page. */
export function usePaging() {
  const [pageSize, setSize] = useState<RowChoice>(20);
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  const reset = useCallback(() => setCursors([null]), []);
  const setPageSize = useCallback((next: RowChoice) => {
    setSize(next);
    setCursors([null]);
  }, []);
  const previous = useCallback(() => setCursors((current) => current.slice(0, -1)), []);
  const next = useCallback((cursor: string) => setCursors((current) => [...current, cursor]), []);
  return {
    pageSize,
    cursor: cursors[cursors.length - 1] ?? null,
    onFirstPage: cursors.length === 1,
    pageIndex: cursors.length - 1,
    reset,
    setPageSize,
    previous,
    next,
  };
}
