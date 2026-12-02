"use client";

import type { components } from "@keoshaa/api-client";
import { NetworkError } from "@keoshaa/core";
import { useEffect } from "react";

import { api } from "./api";

type PageView = components["schemas"]["PageViewIn"];

const MAX_BATCH = 50;
const FLUSH_MS = 5_000;
/** The server refuses views older than a day. */
const MAX_AGE_MS = 24 * 60 * 60_000;
const RESOURCE_ID = /^[A-Za-z0-9_.:-]{1,64}$/;

let queue: PageView[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let sending: Promise<void> | null = null;

const fresh = (view: PageView, now: number) =>
  !view.viewed_at || now - Date.parse(view.viewed_at) < MAX_AGE_MS;

/**
 * Sends queued views; keeps them for the next try only when the connection failed.
 * `keepalive` lets the last send finish after the tab closes.
 */
export function flushPageViews(options: { keepalive?: boolean } = {}): Promise<void> {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  if (sending || queue.length === 0) return sending ?? Promise.resolve();
  const batch = queue.slice(0, MAX_BATCH);
  queue = queue.slice(MAX_BATCH);
  sending = api
    .POST("/api/v1/audit/page-views", {
      body: { views: batch },
      ...(options.keepalive ? { keepalive: true } : {}),
    })
    .then(() => undefined)
    .catch((error: unknown) => {
      if (error instanceof NetworkError) {
        const now = Date.now();
        queue = [...batch, ...queue].filter((view) => fresh(view, now));
      }
    })
    .finally(() => {
      sending = null;
      if (queue.length > 0) schedule();
    });
  return sending;
}

function schedule() {
  if (queue.length >= MAX_BATCH) {
    void flushPageViews();
    return;
  }
  timer ??= setTimeout(() => void flushPageViews(), FLUSH_MS);
}

export function recordPageView(view: Omit<PageView, "viewed_at">): void {
  queue.push({ ...view, viewed_at: new Date().toISOString() });
  schedule();
}

/** Test hook: forget anything queued. */
export function resetPageViews(): void {
  queue = [];
  if (timer) clearTimeout(timer);
  timer = null;
  sending = null;
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void flushPageViews({ keepalive: true });
  });
}

/**
 * Records that Keoshaa staff opened a record (audit trail). School portal screens do not call
 * this: school roles do not hold `audit:page_view`. Names are router names such as
 * `admin.account`; never put names, phones or emails in them.
 */
export function usePageView(page: string, resourceType: string, resourceId: string): void {
  useEffect(() => {
    if (!RESOURCE_ID.test(resourceId)) return;
    recordPageView({ page, resource_type: resourceType, resource_id: resourceId });
  }, [page, resourceType, resourceId]);
}
