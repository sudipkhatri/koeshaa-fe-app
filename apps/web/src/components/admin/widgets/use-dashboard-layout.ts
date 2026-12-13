"use client";

import type { components } from "@keoshaa/api-client";
import type { MessageKey } from "@keoshaa/i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";

import type { AdminIconName } from "@/components/admin/AdminIcon";
import { api } from "@/lib/api";

export type WidgetPlacement = components["schemas"]["WidgetPlacement"];
export type WidgetOption<Id extends string> = {
  id: Id;
  label: MessageKey;
  description: MessageKey;
  icon: AdminIconName;
  x: number;
  y: number;
  w: number;
  h: number;
};
export type Placement = Pick<WidgetPlacement, "id" | "x" | "y" | "w" | "h">;

const LAYOUT_VERSION = 3;
const LAYOUT_STALE_MS = 5 * 60_000;

function layoutKey(dashboard: string) {
  return ["dashboard-layout", dashboard] as const;
}

/** Saved placements merged over the defaults: unknown ids dropped, new widgets get their default. */
export function mergeLayout<Id extends string>(
  widgets: readonly WidgetOption<Id>[],
  saved: readonly WidgetPlacement[] | null | undefined,
): (WidgetPlacement & { id: Id })[] {
  const byId = new Map((saved ?? []).map((item) => [item.id, item]));
  return widgets.map(({ id, x, y, w, h }) => {
    const stored = byId.get(id);
    return stored ? { ...stored, id } : { id, x, y, w, h, hidden: false };
  });
}

const COLUMNS = 12;
const MAX_Y = 200;
const MAX_H = 24;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.round(value)));
}

/** Kept inside the limits the server accepts, so a save is never refused. */
export function toPlacement({ id, x, y, w, h, hidden }: WidgetPlacement): WidgetPlacement {
  const width = clamp(w, 1, COLUMNS);
  return {
    id,
    x: clamp(x, 0, COLUMNS - width),
    y: clamp(y, 0, MAX_Y),
    w: width,
    h: clamp(h, 1, MAX_H),
    hidden,
  };
}

/** A dashboard's widget layout, saved per user through `/me/dashboard-layout`. */
export function useDashboardLayout<Id extends string>(
  dashboard: string,
  widgets: readonly WidgetOption<Id>[],
) {
  const client = useQueryClient();
  const key = layoutKey(dashboard);
  const query = useQuery({
    queryKey: key,
    staleTime: LAYOUT_STALE_MS,
    queryFn: async () => {
      const { data } = await api.GET("/api/v1/me/dashboard-layout", {
        params: { query: { dashboard } },
      });
      const saved = data?.data ?? null;
      return saved && saved.version === LAYOUT_VERSION ? saved.widgets : null;
    },
  });
  const layout = useMemo(() => mergeLayout(widgets, query.data), [widgets, query.data]);

  const save = useMutation({
    mutationFn: async (next: WidgetPlacement[]) => {
      await api.PUT("/api/v1/me/dashboard-layout", {
        params: { query: { dashboard } },
        body: { version: LAYOUT_VERSION, widgets: next },
      });
    },
    onMutate: (next) => {
      const previous = client.getQueryData<WidgetPlacement[] | null>(key);
      client.setQueryData(key, next);
      return { previous };
    },
    onError: (_error, _next, context) => client.setQueryData(key, context?.previous ?? null),
  });
  const reset = useMutation({
    mutationFn: async () => {
      await api.DELETE("/api/v1/me/dashboard-layout", { params: { query: { dashboard } } });
    },
    onSuccess: () => client.setQueryData(key, null),
  });

  const { mutate } = save;
  const hidden = useMemo(
    () => new Set(layout.filter((item) => item.hidden).map((item) => item.id)),
    [layout],
  );
  const toggle = useCallback(
    (id: Id, visible: boolean) =>
      mutate(
        layout.map((item) => toPlacement(item.id === id ? { ...item, hidden: !visible } : item)),
      ),
    [layout, mutate],
  );
  const move = useCallback(
    (placements: readonly Placement[]) => {
      const byId = new Map(placements.map((item) => [item.id, item]));
      mutate(layout.map((item) => toPlacement({ ...item, ...byId.get(item.id), id: item.id })));
    },
    [layout, mutate],
  );

  return {
    layout,
    hidden: hidden as ReadonlySet<Id>,
    ready: !query.isPending,
    toggle,
    move,
    reset: reset.mutate,
    customised: query.data != null,
  };
}
