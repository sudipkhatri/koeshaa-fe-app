"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { AppFooter } from "@/components/admin/AppFooter";
import { LocaleSwitch } from "@/components/ui/LocaleSwitch";
import { useMessages } from "@/lib/locale";

import { useAdminShell } from "./admin-shell";
import type { AdminIconName } from "./AdminIcon";
import { PageTitle } from "./PageTitle";

/** One admin page: the title bar (icon, title, description, actions), content, then the footer. */
export function AdminPage({
  title,
  back,
  icon,
  leading,
  description,
  badge,
  actions,
  tabs,
  gap = "gap-6",
  footer,
  children,
}: {
  title: ReactNode;
  back?: { href: string; label: string };
  icon?: AdminIconName;
  leading?: ReactNode;
  description?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
  tabs?: ReactNode;
  gap?: "gap-4" | "gap-5" | "gap-6";
  footer?: ReactNode;
  children: ReactNode;
}) {
  const { translate } = useMessages();
  const { menuOpen, toggleMenu, topBar, section } = useAdminShell();
  return (
    <>
      <header className="flex min-h-16 w-full shrink-0 items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          className="inline-flex min-h-11 cursor-pointer items-center rounded-lg px-3 font-semibold md:hidden"
          aria-expanded={menuOpen}
          aria-controls="admin-sidebar"
          onClick={toggleMenu}
        >
          {translate(menuOpen ? "landing.closeMenu" : "landing.openMenu")}
        </button>
        {!back && section ? (
          <p className="flex min-w-0 items-center gap-1.5 text-caption">
            <span className="text-admin-soft">{section}</span>
            <span aria-hidden="true" className="text-admin-hint">
              /
            </span>
            <span className="truncate font-semibold text-admin-ink">{title}</span>
          </p>
        ) : null}
        {back ? (
          <nav aria-label={back.label} className="flex min-w-0 items-center gap-1.5 text-caption">
            <Link href={back.href} className="text-admin-soft hover:text-admin-ink">
              {back.label}
            </Link>
            <span aria-hidden="true" className="text-admin-hint">
              /
            </span>
            <span className="truncate font-semibold text-admin-ink">{title}</span>
          </nav>
        ) : null}
        <div className="ml-auto flex items-center gap-1.5">
          <LocaleSwitch variant="admin" />
          {topBar}
        </div>
      </header>
      <main className="flex min-h-0 w-full grow flex-col pt-1">
        <div className="mb-6 flex shrink-0 flex-col gap-3 px-4 sm:px-6">
          <div
            className={`rounded-2xl bg-admin-surface px-6 pt-5 shadow-soft ${tabs ? "" : "pb-5"}`}
          >
            <div className="flex flex-wrap items-center gap-4">
              <PageTitle icon={icon} leading={leading} title={title} description={description} />
              {badge}
              {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
            </div>
            {tabs ? <div className="mt-5">{tabs}</div> : null}
          </div>
        </div>
        <div className="min-h-0 grow overflow-y-auto px-4 pt-0.5 pb-6 sm:px-6">
          <div className={`flex w-full min-w-0 flex-col ${gap}`}>{children}</div>
        </div>
      </main>
      <AppFooter>{footer}</AppFooter>
    </>
  );
}
