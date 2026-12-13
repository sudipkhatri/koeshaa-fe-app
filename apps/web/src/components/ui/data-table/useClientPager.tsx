"use client";

import type { ReactTable, RowData } from "@tanstack/react-table";
import { useState, type ReactNode } from "react";

import { useMessages } from "@/lib/locale";

import type { DataTableFeatures } from "./table-features";
import { TablePager } from "./TablePager";
import type { RowChoice } from "./types";

type MorePages = {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => unknown;
};

/**
 * Pages the rows a table already holds, with the same footer every table uses.
 * Pass `more` when the list loads from the API in pages: Next fetches the next
 * page once the loaded rows run out.
 */
export function useClientPager<TData extends RowData>(
  table: ReactTable<DataTableFeatures, TData>,
  more?: MorePages,
): { pageWindow: { offset: number; size: number }; footer: ReactNode } {
  const { translate } = useMessages();
  const [pageSize, setPageSize] = useState<RowChoice>(20);
  const [page, setPage] = useState(0);
  const total = table.getRowModel().rows.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const pageIndex = Math.min(page, pageCount - 1);
  const offset = pageIndex * pageSize;
  const end = Math.min(offset + pageSize, total);
  const loadMore = end >= total && (more?.hasNextPage ?? false);
  const summaryTotal = more?.hasNextPage
    ? translate("admin.countMore", { count: total })
    : String(total);

  return {
    pageWindow: { offset, size: pageSize },
    footer: (
      <TablePager
        shown={end - offset}
        pageSize={pageSize}
        pending={more?.isFetchingNextPage ?? false}
        hasPrevious={pageIndex > 0}
        hasNext={end < total || loadMore}
        pageIndex={pageIndex}
        pageCount={pageCount}
        onPage={setPage}
        onPageSize={(size) => {
          setPageSize(size);
          setPage(0);
        }}
        onPrevious={() => setPage(pageIndex - 1)}
        onNext={() => {
          if (loadMore) void more?.fetchNextPage();
          setPage(pageIndex + 1);
        }}
        summary={
          <p className="text-caption text-admin-soft tabular-nums">
            {translate("admin.showingRange", {
              start: String(total === 0 ? 0 : offset + 1),
              end: String(end),
              total: summaryTotal,
            })}
          </p>
        }
      />
    ),
  };
}
