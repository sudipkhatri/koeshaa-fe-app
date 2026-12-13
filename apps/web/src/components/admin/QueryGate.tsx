"use client";

import { ApiError, NetworkError } from "@keoshaa/core";
import type { MessageKey } from "@keoshaa/i18n";
import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { AccessDenied } from "@/components/ui/AccessDenied";
import { ContentSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "./EmptyState";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "./AdminButton";

export function QueryGate({
  query,
  isEmpty,
  emptyTitle,
  emptyMessage,
  inset = false,
  framed = true,
  children,
}: {
  query: Pick<UseQueryResult, "isPending" | "error" | "refetch">;
  isEmpty: boolean;
  emptyTitle: MessageKey;
  emptyMessage: MessageKey;
  inset?: boolean;
  /** False when the gate already sits inside a card, so states are not boxed twice. */
  framed?: boolean;
  children: ReactNode;
}) {
  const { translate } = useMessages();
  const state = gateState();
  if (state === null) return children;
  return state;

  function gateState(): ReactNode {
    if (query.isPending) {
      return <ContentSkeleton label={translate("ui.loading")} />;
    }
    if (query.error instanceof NetworkError) {
      return (
        <EmptyState
          framed={framed}
          kind="offline"
          title={translate("state.offlineTitle")}
          message={translate("state.offlineMessage")}
          retryLabel={translate("ui.retry")}
          onRetry={() => void query.refetch()}
        />
      );
    }
    if (query.error instanceof ApiError && query.error.status === 403) {
      return (
        <AccessDenied
          title={translate("state.forbiddenTitle")}
          message={translate("state.forbiddenMessage")}
        />
      );
    }
    if (query.error) {
      return (
        <EmptyState
          framed={framed}
          kind="error"
          title={translate("state.errorTitle")}
          message={translate("state.errorMessage")}
          retryLabel={translate("ui.retry")}
          onRetry={() => void query.refetch()}
        />
      );
    }
    if (isEmpty) {
      if (inset) {
        return (
          <p className="px-4.5 py-3 text-caption text-admin-soft">{translate(emptyMessage)}</p>
        );
      }
      return (
        <EmptyState
          framed={framed}
          kind="empty"
          title={translate(emptyTitle)}
          message={translate(emptyMessage)}
        />
      );
    }
    return null;
  }
}

export function LoadMore({
  hasNextPage,
  pending,
  onLoad,
}: {
  hasNextPage: boolean;
  pending: boolean;
  onLoad: () => void;
}) {
  const { translate } = useMessages();
  if (!hasNextPage) return null;
  return (
    <AdminButton tone="quiet" pending={pending} onClick={onLoad} className="self-start">
      {translate("admin.loadMore")}
    </AdminButton>
  );
}
