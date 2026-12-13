"use client";

import { useState } from "react";

import { TablePager, type RowChoice } from "@/components/ui/data-table";
import { AdminButton } from "@/components/admin/AdminButton";
import { QueryGate } from "@/components/admin/QueryGate";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { FormAlert } from "@/components/admin/FormAlert";
import type { StreamStatus } from "./notification-stream";
import { NotificationItem } from "./NotificationItem";
import {
  useMarkAllRead,
  useMarkRead,
  useNotificationsPage,
  useUnreadCount,
} from "./notifications-api";

const filterClass = (selected: boolean) =>
  `min-h-12 cursor-pointer rounded-md px-3 text-caption font-semibold md:min-h-8 ${selected ? "bg-admin-surface text-admin-ink shadow-menu" : "text-admin-soft hover:text-admin-ink"}`;

export function NotificationList({ live }: { live: StreamStatus }) {
  const { locale, translate } = useMessages();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [pageSize, setPageSize] = useState<RowChoice>(20);
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  const cursor = cursors[cursors.length - 1] ?? null;
  const page = useNotificationsPage(unreadOnly, pageSize, cursor);
  const unread = useUnreadCount();
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const items = page.data?.items ?? [];
  const nextCursor = page.data?.nextCursor ?? null;
  const unreadCount = unread.data ?? 0;
  const failure = markRead.error ?? markAll.error;

  const filter = (next: boolean) => {
    setUnreadOnly(next);
    setCursors([null]);
  };

  return (
    <section className="overflow-hidden rounded-2xl bg-admin-surface shadow-soft">
      <div className="flex flex-wrap items-center gap-3 border-b border-admin-rule px-6 py-3.5">
        <div
          role="group"
          aria-label={translate("account.filter")}
          className="flex gap-0.5 rounded-lg bg-admin-page p-0.5"
        >
          <button
            type="button"
            aria-pressed={!unreadOnly}
            onClick={() => filter(false)}
            className={filterClass(!unreadOnly)}
          >
            {translate("account.all")}
          </button>
          <button
            type="button"
            aria-pressed={unreadOnly}
            onClick={() => filter(true)}
            className={filterClass(unreadOnly)}
          >
            {translate("account.unread")}
            {unreadCount > 0 ? (
              <span className="ml-1.5 rounded-full bg-primary px-1.5 text-micro text-on-primary">
                <span aria-hidden="true">{unreadCount}</span>
                <span className="sr-only">
                  {translate("account.unreadCount", { n: unreadCount })}
                </span>
              </span>
            ) : null}
          </button>
        </div>
        <p role="status" className="min-w-0 grow text-caption text-admin-soft">
          {live === "live" ? translate("account.live") : null}
          {live === "dropped" ? translate("account.reconnecting") : null}
        </p>
        <AdminButton
          tone="quiet"
          pending={markAll.isPending}
          disabled={unreadCount === 0}
          onClick={() => markAll.mutate()}
        >
          {translate("account.markAllRead")}
        </AdminButton>
      </div>
      {failure ? (
        <div className="border-b border-admin-rule px-6 py-2.5">
          <FormAlert
            message={errorMessage(failure, translate, (seconds) =>
              formatRetryTime(seconds, locale),
            )}
          />
        </div>
      ) : null}
      <QueryGate
        query={page}
        isEmpty={items.length === 0 && cursors.length === 1}
        emptyTitle={unreadOnly ? "account.emptyUnread" : "account.emptyAll"}
        emptyMessage={unreadOnly ? "account.emptyUnreadBody" : "account.emptyAllBody"}
        framed={false}
      >
        <ul aria-busy={page.isFetching || undefined}>
          {items.map((item) => (
            <NotificationItem
              key={item.id}
              item={item}
              marking={markRead.isPending && markRead.variables === item.id}
              onMarkRead={() => markRead.mutate(item.id)}
            />
          ))}
        </ul>
        <div className="border-t border-admin-rule">
          <TablePager
            pageIndex={cursors.length - 1}
            shown={items.length}
            pageSize={pageSize}
            onPageSize={(next) => {
              setPageSize(next);
              setCursors([null]);
            }}
            hasPrevious={cursors.length > 1}
            hasNext={nextCursor !== null}
            pending={page.isFetching}
            onPrevious={() => setCursors((current) => current.slice(0, -1))}
            onNext={() => setCursors((current) => [...current, nextCursor])}
          />
        </div>
      </QueryGate>
    </section>
  );
}
