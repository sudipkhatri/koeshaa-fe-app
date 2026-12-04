"use client";

import Link from "next/link";
import { useState } from "react";

import { AdminIcon } from "@/components/admin/AdminIcon";
import { HeaderPanel, PanelTabs } from "@/components/admin/HeaderPanel";
import { timeAgo } from "@/lib/format";
import { useMessages } from "@/lib/locale";

import {
  useMarkAllRead,
  useMarkRead,
  useNotificationsPage,
  useUnreadCount,
} from "./notifications-api";

const PAGE = 20;

/** Top-bar bell: unread count, then All / Unread with mark-read and links. */
export function NotificationsPanel() {
  const { locale, translate } = useMessages();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const unread = useUnreadCount();
  const page = useNotificationsPage(unreadOnly, PAGE, null);
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const items = page.data?.items ?? [];
  const count = unread.data ?? 0;

  return (
    <HeaderPanel
      icon="bell"
      label={translate("admin.notificationsPanel.title")}
      badge={count || undefined}
      badgeTone="danger"
      title={translate("admin.notificationsPanel.title")}
      count={count}
      action={
        count > 0 ? (
          <button
            type="button"
            disabled={markAll.isPending}
            className="cursor-pointer text-caption font-semibold text-primary hover:underline disabled:opacity-50"
            onClick={() => markAll.mutate()}
          >
            {translate("admin.notificationsPanel.markAll")}
          </button>
        ) : null
      }
    >
      <PanelTabs
        value={unreadOnly ? "unread" : "all"}
        onChange={(next) => setUnreadOnly(next === "unread")}
        tabs={[
          { id: "all", label: translate("admin.tasks.all") },
          { id: "unread", label: translate("admin.notificationsPanel.unread", { count }) },
        ]}
      />
      {page.isPending ? (
        <p className="px-4 py-10 text-center text-caption text-admin-faint">
          {translate("ui.loading")}
        </p>
      ) : items.length === 0 ? (
        <p className="px-4 py-10 text-center text-caption text-admin-faint">
          {translate("admin.notificationsPanel.empty")}
        </p>
      ) : (
        <ul className="flex flex-col gap-2 px-3 pb-3">
          {items.map((item) => {
            const isUnread = item.read_at === null;
            return (
              <li key={item.id}>
                {item.url ? (
                  <Link
                    href={item.url}
                    className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 text-left hover:bg-admin-page ${isUnread ? "border-primary/30 bg-primary-tint/40" : "border-admin-rule bg-admin-subtle"}`}
                    onClick={() => {
                      if (isUnread) markRead.mutate(item.id);
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 size-2 shrink-0 rounded-full ${isUnread ? "bg-primary" : "bg-transparent"}`}
                    />
                    <span className="min-w-0 grow">
                      <span className="block text-caption font-semibold text-admin-ink">
                        {item.title}
                      </span>
                      <span className="line-clamp-2 text-micro text-admin-soft">{item.body}</span>
                    </span>
                    <span className="shrink-0 text-micro text-admin-faint">
                      {timeAgo(item.created_at, locale)}
                    </span>
                    {item.url ? (
                      <AdminIcon
                        name="chevronRight"
                        className="mt-0.5 size-3.5 shrink-0 text-admin-faint"
                      />
                    ) : null}
                  </Link>
                ) : (
                  <button
                    type="button"
                    className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 text-left hover:bg-admin-page ${isUnread ? "border-primary/30 bg-primary-tint/40" : "border-admin-rule bg-admin-subtle"}`}
                    onClick={() => {
                      if (isUnread) markRead.mutate(item.id);
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 size-2 shrink-0 rounded-full ${isUnread ? "bg-primary" : "bg-transparent"}`}
                    />
                    <span className="min-w-0 grow">
                      <span className="block text-caption font-semibold text-admin-ink">
                        {item.title}
                      </span>
                      <span className="line-clamp-2 text-micro text-admin-soft">{item.body}</span>
                    </span>
                    <span className="shrink-0 text-micro text-admin-faint">
                      {timeAgo(item.created_at, locale)}
                    </span>
                    {item.url ? (
                      <AdminIcon
                        name="chevronRight"
                        className="mt-0.5 size-3.5 shrink-0 text-admin-faint"
                      />
                    ) : null}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </HeaderPanel>
  );
}
