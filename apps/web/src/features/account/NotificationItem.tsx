"use client";

import Link from "next/link";

import { AdminButton } from "@/features/admin/admin-ui";
import { formatWhen } from "@/features/admin/format";
import { useMessages } from "@/lib/locale";

import type { Notification } from "./notifications-api";

/** Only same-site paths and http(s) links from the server are followed. */
function safeHref(url: string | null): { href: string; external: boolean } | null {
  if (!url) return null;
  if (url.startsWith("/") && !url.startsWith("//")) return { href: url, external: false };
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? { href: parsed.href, external: true }
      : null;
  } catch {
    return null;
  }
}

export function NotificationItem({
  item,
  marking,
  onMarkRead,
}: {
  item: Notification;
  marking: boolean;
  onMarkRead: () => void;
}) {
  const { locale, translate } = useMessages();
  const unread = item.read_at === null;
  const link = safeHref(item.url);
  const linkClass = "text-caption font-semibold text-primary hover:text-primary-pressed";

  return (
    <li
      className={`flex gap-3.5 border-b border-admin-rule px-6 py-4 last:border-b-0 ${unread ? "bg-admin-page" : ""}`}
    >
      <span
        aria-hidden="true"
        className={`mt-2 size-2 shrink-0 rounded-full ${unread ? "bg-primary" : "bg-transparent"}`}
      />
      <article className="flex min-w-0 grow flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className={unread ? "font-semibold" : "font-medium"}>{item.title}</h3>
          <code className="rounded-md bg-admin-page px-1.5 py-px text-micro text-admin-soft">
            {item.kind}
          </code>
        </div>
        <p className="text-caption text-admin-soft">{item.body}</p>
        {link ? (
          link.external ? (
            <a href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
              {translate("account.open")}
            </a>
          ) : (
            <Link href={link.href} className={linkClass}>
              {translate("account.open")}
            </Link>
          )
        ) : null}
      </article>
      <div className="flex shrink-0 flex-col items-end gap-2">
        <time dateTime={item.created_at} className="text-caption text-admin-soft">
          {formatWhen(item.created_at, locale)}
        </time>
        {unread ? (
          <AdminButton
            tone="quiet"
            size="sm"
            pending={marking}
            aria-label={translate("account.markReadNamed", { title: item.title })}
            onClick={onMarkRead}
          >
            {translate("account.markRead")}
          </AdminButton>
        ) : null}
      </div>
    </li>
  );
}
