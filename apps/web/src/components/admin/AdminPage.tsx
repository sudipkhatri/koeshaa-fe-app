"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { AppFooter } from "@/components/admin/AppFooter";
import { LocaleSwitch } from "@/components/ui/LocaleSwitch";
import { useMessages } from "@/lib/locale";

import { useAdminShell } from "./admin-shell";
import { AdminIcon, type AdminIconName } from "./AdminIcon";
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
  const { menuOpen, toggleMenu, topBar } = useAdminShell();
  return (
    <div className="flex min-h-0 w-full grow flex-col">
      <div className="mb-5 shrink-0 px-4 pt-3 sm:px-6">
        <header className="flex min-h-16 shrink-0 items-center gap-3 rounded-2xl bg-admin-surface px-4 shadow-soft sm:px-5">
          <button
            type="button"
            className="inline-flex min-h-11 cursor-pointer items-center rounded-lg px-3 font-semibold md:hidden"
            aria-expanded={menuOpen}
            aria-controls="admin-sidebar"
            onClick={toggleMenu}
          >
            {translate(menuOpen ? "landing.closeMenu" : "landing.openMenu")}
          </button>
          {back ? (
            <Link
              href={back.href}
              className="inline-flex min-h-11 items-center gap-1.5 text-caption font-semibold text-admin-soft hover:text-admin-ink"
            >
              <AdminIcon name="arrowLeft" className="size-4" />
              {back.label}
            </Link>
          ) : null}
          <div className="ml-auto flex items-center gap-1.5">
            <LocaleSwitch variant="admin" />
            {topBar}
          </div>
        </header>
      </div>
      <main className="flex min-h-0 w-full grow flex-col pt-1">
        <div className="mb-4 flex shrink-0 flex-col gap-3 px-4 sm:px-6">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <PageTitle icon={icon} leading={leading} title={title} description={description} />
              {badge}
              {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
            </div>
            {tabs ? <div className="mt-3">{tabs}</div> : null}
          </div>
        </div>
        <div className="flex min-h-0 grow flex-col overflow-y-auto px-4 pt-0.5 pb-4 sm:px-6">
          <div className={`flex min-h-0 w-full min-w-0 grow flex-col ${gap}`}>{children}</div>
        </div>
      </main>
      <AppFooter>{footer}</AppFooter>
    </div>
  );
}
