"use client";

import { useId, type ReactNode } from "react";

import { useMessages } from "@/lib/locale";

import { Button } from "../Button";

import { ROW_CHOICES, type RowChoice } from "./types";

function pageWindow(index: number, count: number): number[] {
  const width = 5;
  const start = Math.max(0, Math.min(index - 2, count - width));
  const end = Math.min(count, start + width);
  return Array.from({ length: Math.max(0, end - start) }, (_, step) => start + step);
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      className="size-3.25 shrink-0"
    >
      <path
        d={direction === "left" ? "M7.5 2.5 4 6l3.5 3.5" : "M4.5 2.5 8 6l-3.5 3.5"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TablePager({
  shown,
  pageSize,
  onPageSize,
  hasPrevious,
  hasNext,
  pending,
  onPrevious,
  onNext,
  summary,
  pageIndex = 0,
  pageCount,
  onPage,
  tools,
}: {
  shown: number;
  pageSize: RowChoice;
  onPageSize: (pageSize: RowChoice) => void;
  hasPrevious: boolean;
  hasNext: boolean;
  pending: boolean;
  onPrevious: () => void;
  onNext: () => void;
  summary?: ReactNode;
  pageIndex?: number;
  pageCount?: number;
  onPage?: (pageIndex: number) => void;
  /** Extra tools next to the count, such as Export. */
  tools?: ReactNode;
}) {
  const { translate } = useMessages();
  const pageSizeId = useId();
  const [before, after] = translate("admin.showing", { count: "\u0000" }).split("\u0000");
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-admin-rule px-4.5 py-3">
      {summary ?? (
        <p className="text-caption text-admin-soft tabular-nums">
          {before}
          <strong className="font-semibold text-admin-ink">{shown}</strong>
          {after}
        </p>
      )}
      {tools}
      <label htmlFor={pageSizeId} className="flex items-center gap-2 text-caption text-admin-soft">
        {translate("admin.rows")}
        <select
          id={pageSizeId}
          aria-label={translate("admin.rowsPerPage")}
          value={pageSize}
          onChange={(event) => onPageSize(Number(event.target.value) as RowChoice)}
          className="min-h-12 cursor-pointer rounded-lg border border-admin-border bg-admin-surface px-2 text-caption text-admin-ink md:h-8 md:min-h-0"
        >
          {ROW_CHOICES.map((choice) => (
            <option key={choice} value={choice}>
              {choice}
            </option>
          ))}
        </select>
      </label>
      <nav aria-label={translate("admin.pages")} className="ml-auto flex items-center gap-1">
        <Button
          tone="quiet"
          className="min-h-8 gap-1 px-2.5 text-caption"
          disabled={!hasPrevious || pending}
          onClick={onPrevious}
        >
          <Chevron direction="left" />
          {pageCount === undefined ? (
            translate("admin.previous")
          ) : (
            <span className="sr-only">{translate("admin.previous")}</span>
          )}
        </Button>
        {pageCount !== undefined && onPage
          ? pageWindow(pageIndex, pageCount).map((page) => (
              <Button
                key={page}
                tone={page === pageIndex ? "primary" : "quiet"}
                className="min-h-8 px-2.5 text-caption"
                aria-current={page === pageIndex ? "page" : undefined}
                disabled={pending}
                onClick={() => onPage(page)}
              >
                {page + 1}
              </Button>
            ))
          : null}
        <Button
          tone="quiet"
          className="min-h-8 gap-1 px-2.5 text-caption"
          disabled={!hasNext || pending}
          onClick={onNext}
        >
          {pageCount === undefined ? (
            translate("admin.next")
          ) : (
            <span className="sr-only">{translate("admin.next")}</span>
          )}
          <Chevron direction="right" />
        </Button>
      </nav>
    </div>
  );
}
