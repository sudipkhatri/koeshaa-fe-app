"use client";

import { useInTableCard } from "@/components/ui/data-table/TableCard";
import { AdminButton } from "./AdminButton";

export type EmptyStateKind = "empty" | "offline" | "error" | "forbidden";

const SPOT: Record<EmptyStateKind, string> = {
  empty: "bg-admin-brand-soft text-admin-on-tint",
  error: "bg-admin-bad-tint text-admin-bad-ink",
  offline: "bg-admin-warn-tint text-admin-warn-ink",
  forbidden: "bg-admin-chip text-admin-soft",
};

const PICTURES: Record<EmptyStateKind, React.ReactNode> = {
  empty: (
    <>
      <path d="M10 30 16 14h32l6 16" />
      <path d="M10 30v16a4 4 0 0 0 4 4h36a4 4 0 0 0 4-4V30H42l-3 6H25l-3-6Z" />
    </>
  ),
  offline: (
    <>
      <path d="M8 24a34 34 0 0 1 48 0M15 31a24 24 0 0 1 34 0M22 38a14 14 0 0 1 20 0" />
      <circle cx="32" cy="46" r="2.5" />
      <path d="m12 12 40 40" />
    </>
  ),
  error: (
    <>
      <path d="M32 10 56 52H8Z" />
      <path d="M32 26v12" />
      <circle cx="32" cy="45" r="1.5" />
    </>
  ),
  forbidden: (
    <>
      <rect x="16" y="28" width="32" height="24" rx="4" />
      <path d="M22 28v-6a10 10 0 0 1 20 0v6" />
      <circle cx="32" cy="40" r="2.5" />
    </>
  ),
};

/** A framed, centred state with a picture, used where a list or table has nothing to show. */
export function EmptyState({
  kind,
  title,
  message,
  retryLabel,
  onRetry,
  framed = true,
}: {
  kind: EmptyStateKind;
  title: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
  framed?: boolean;
}) {
  const inCard = useInTableCard();
  return (
    <section
      role="status"
      className={`flex flex-col items-center gap-2 px-6 py-12 text-center ${framed && !inCard ? "rounded-2xl bg-admin-surface shadow-soft" : ""}`}
    >
      <span className={`mb-2 grid size-16 place-items-center rounded-full ${SPOT[kind]}`}>
        <svg
          aria-hidden="true"
          viewBox="0 0 64 64"
          className="size-9"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {PICTURES[kind]}
        </svg>
      </span>
      <h2 className="text-small font-semibold text-admin-ink">{title}</h2>
      <p className="max-w-md text-caption text-admin-soft">{message}</p>
      {onRetry && retryLabel ? (
        <AdminButton tone="quiet" size="sm" className="mt-2" onClick={onRetry}>
          {retryLabel}
        </AdminButton>
      ) : null}
    </section>
  );
}
