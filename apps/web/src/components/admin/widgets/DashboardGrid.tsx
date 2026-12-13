"use client";

import "gridstack/dist/gridstack.min.css";

import type { GridStack } from "gridstack";

import { AdminIcon } from "@/components/admin/AdminIcon";
import { useMessages } from "@/lib/locale";
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";

import type { Placement } from "./use-dashboard-layout";

export type GridItem = Placement & { content: ReactNode; name: string };

const WIDE_QUERY = "(min-width: 48rem)";
/** A row is half a column wide, so height snaps in steps in proportion to width. */
const ROW_RATIO = 0.5;

function rowHeight(element: HTMLElement) {
  return Math.max(24, Math.round((element.clientWidth / 12) * ROW_RATIO));
}

function subscribeWide(listener: () => void) {
  if (typeof window.matchMedia !== "function") return () => undefined;
  const media = window.matchMedia(WIDE_QUERY);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

function isWide() {
  return typeof window.matchMedia === "function" && window.matchMedia(WIDE_QUERY).matches;
}

/** Twelve-column drag and resize grid on wide screens; one stacked column on phones. */
export function DashboardGrid({
  items,
  label,
  onMove,
  onHide,
}: {
  items: readonly GridItem[];
  label: string;
  onMove: (placements: Placement[]) => void;
  onHide: (id: string) => void;
}) {
  const wide = useSyncExternalStore(subscribeWide, isWide, () => false);
  const ordered = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
  if (!wide) {
    return (
      <div role="list" aria-label={label} className="flex flex-col gap-6">
        {ordered.map((item) => (
          <div role="listitem" key={item.id} className="group relative">
            {item.content}
            <HideButton name={item.name} onHide={() => onHide(item.id)} />
          </div>
        ))}
      </div>
    );
  }
  return (
    <WideGrid
      key={ordered.map((item) => item.id).join(",")}
      items={ordered}
      label={label}
      onMove={onMove}
      onHide={onHide}
    />
  );
}

function WideGrid({
  items,
  label,
  onMove,
  onHide,
}: {
  items: readonly GridItem[];
  label: string;
  onMove: (placements: Placement[]) => void;
  onHide: (id: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const moved = useRef(onMove);
  useEffect(() => {
    moved.current = onMove;
  }, [onMove]);

  useEffect(() => {
    let grid: GridStack | null = null;
    let cancelled = false;
    let observer: ResizeObserver | null = null;
    void import("gridstack").then(({ GridStack: Stack }) => {
      if (cancelled || !root.current) return;
      const created = Stack.init(
        {
          column: 12,
          cellHeight: rowHeight(root.current),
          margin: 0,
          animate: true,
          resizable: { handles: "e,se,s,sw,w" },
        },
        root.current,
      );
      if (!created) return;
      grid = created;
      const element = root.current;
      if (typeof ResizeObserver === "function") {
        observer = new ResizeObserver(() => created.cellHeight(rowHeight(element)));
        observer.observe(element);
      }
      created.on("dragstop resizestop", () => {
        const nodes = created.engine.nodes;
        moved.current(
          nodes.flatMap((node) =>
            typeof node.id === "string"
              ? [{ id: node.id, x: node.x ?? 0, y: node.y ?? 0, w: node.w ?? 1, h: node.h ?? 1 }]
              : [],
          ),
        );
      });
    });
    return () => {
      cancelled = true;
      observer?.disconnect();
      grid?.destroy(false);
    };
  }, []);

  return (
    <div ref={root} role="list" aria-label={label} className="grid-stack -m-1.5">
      {items.map((item) => (
        <div
          role="listitem"
          key={item.id}
          className="grid-stack-item"
          gs-id={item.id}
          gs-x={item.x}
          gs-y={item.y}
          gs-w={item.w}
          gs-h={item.h}
        >
          <div className="grid-stack-item-content overflow-visible!">
            <div className="group relative flex h-full flex-col overflow-hidden p-1.5 *:grow *:overflow-auto">
              {item.content}
              <HideButton name={item.name} onHide={() => onHide(item.id)} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function HideButton({ name, onHide }: { name: string; onHide: () => void }) {
  const { translate } = useMessages();
  return (
    <button
      type="button"
      aria-label={translate("admin.hideWidget", { name })}
      title={translate("admin.hideWidget", { name })}
      className="absolute top-3.5 right-3.5 grid size-7 grow-0! cursor-pointer place-items-center rounded-lg bg-admin-surface text-admin-soft opacity-0 shadow-menu group-hover:opacity-100 hover:text-admin-ink focus-visible:opacity-100 pointer-coarse:opacity-100"
      onMouseDown={(event) => event.stopPropagation()}
      onClick={onHide}
    >
      <AdminIcon name="close" className="size-4" />
    </button>
  );
}
