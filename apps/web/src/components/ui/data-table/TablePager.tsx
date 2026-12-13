"use client";

import { useId, type ReactNode } from "react";

import { useMessages } from "@/lib/locale";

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
  const start = shown === 0 ? 0 : pageIndex * pageSize + 1;
  const end = pageIndex * pageSize + shown;
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-admin-rule px-5 py-3">
      {summary ?? (
        <p className="text-caption text-admin-soft tabular-nums">
          {translate("admin.showingRange", {
            start: String(start),
            end: String(end),
            total: hasNext ? translate("admin.countMore", { count: end }) : String(end),
          })}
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
          className="h-9 cursor-pointer rounded-lg bg-admin-chip px-2 text-caption text-admin-ink"
        >
          {ROW_CHOICES.map((choice) => (
            <option key={choice} value={choice}>
              {choice}
            </option>
          ))}
        </select>
      </label>
      <nav aria-label={translate("admin.pages")} className="ml-auto flex items-center gap-1">
        <PagerButton disabled={!hasPrevious || pending} onClick={onPrevious}>
          <Chevron direction="left" />
          <span className="sr-only">{translate("admin.previous")}</span>
        </PagerButton>
        {pageCount !== undefined && onPage
          ? pageWindow(pageIndex, pageCount).map((page) => (
              <PagerButton
                key={page}
                active={page === pageIndex}
                aria-current={page === pageIndex ? "page" : undefined}
                disabled={pending}
                onClick={() => onPage(page)}
              >
                {page + 1}
              </PagerButton>
            ))
          : null}
        <PagerButton disabled={!hasNext || pending} onClick={onNext}>
          <span className="sr-only">{translate("admin.next")}</span>
          <Chevron direction="right" />
        </PagerButton>
      </nav>
    </div>
  );
}

function PagerButton({
  active = false,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      className={`inline-flex size-9 cursor-pointer items-center justify-center rounded-square px-2 text-caption tabular-nums disabled:cursor-not-allowed disabled:opacity-40 ${active ? "bg-primary text-on-primary" : "bg-admin-chip text-admin-ink hover:bg-admin-border"}`}
      {...props}
    >
      {children}
    </button>
  );
}
