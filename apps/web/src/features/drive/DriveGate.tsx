"use client";

import type { MessageKey } from "@keoshaa/i18n";
import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { QueryGate } from "@/components/admin/QueryGate";
import { useMessages } from "@/lib/locale";

/** `QueryGate` padded for a bordered card, with a centred empty state. */
export function DriveGate({
  query,
  isEmpty,
  emptyTitle,
  emptyMessage,
  children,
}: {
  query: Pick<UseQueryResult, "isPending" | "error" | "refetch">;
  isEmpty: boolean;
  emptyTitle: MessageKey;
  emptyMessage: MessageKey;
  children: ReactNode;
}) {
  const { translate } = useMessages();
  if (!query.isPending && !query.error && isEmpty) {
    return (
      <div role="status" className="flex flex-col items-center gap-2 px-6 py-14 text-center">
        <span className="mb-1 flex size-12 items-center justify-center rounded-full bg-admin-brand-soft text-primary">
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
            className="size-6"
          >
            <path
              d="M3 6.5A1.5 1.5 0 0 1 4.5 5h3.2l1.6 1.8h6.2A1.5 1.5 0 0 1 17 8.3v6.2a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 14.5Z"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <h2 className="text-body font-semibold">{translate(emptyTitle)}</h2>
        <p className="max-w-sm text-caption text-admin-soft">{translate(emptyMessage)}</p>
      </div>
    );
  }
  if (query.isPending || query.error) {
    return (
      <div className="px-6 py-2">
        <QueryGate
          query={query}
          isEmpty={false}
          emptyTitle={emptyTitle}
          emptyMessage={emptyMessage}
        >
          {null}
        </QueryGate>
      </div>
    );
  }
  return children;
}
