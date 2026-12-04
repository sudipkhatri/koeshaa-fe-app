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
    <>
      <header className="sticky top-0 z-10 flex min-h-14 items-center gap-3 border-b border-admin-border bg-admin-surface/95 px-4 backdrop-blur sm:px-7">
        <button
          type="button"
          className="inline-flex min-h-11 cursor-pointer items-center rounded-lg px-3 font-semibold md:hidden"
          aria-expanded={menuOpen}
          aria-controls="admin-sidebar"
          onClick={toggleMenu}
        >
          {translate(menuOpen ? "landing.closeMenu" : "landing.openMenu")}
        </button>
        <div className="ml-auto flex items-center gap-1.5">
          {topBar}
          <LocaleSwitch variant="admin" />
        </div>
      </header>
      <main className="grow px-4 pt-5 pb-10 sm:px-7">
        <div className="mb-5 flex flex-col gap-3">
          {back ? (
            <Link
              href={back.href}
              className="inline-flex items-center gap-1.5 self-start text-caption font-semibold text-admin-soft hover:text-admin-ink"
            >
              <AdminIcon name="chevronLeft" className="size-3.75" strokeWidth={1.8} />
              {back.label}
            </Link>
          ) : null}
          <div className="flex flex-wrap items-center gap-3">
            <PageTitle icon={icon} leading={leading} title={title} description={description} />
            {badge}
            {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
          </div>
          {tabs ? <div className="border-b border-admin-border">{tabs}</div> : null}
        </div>
        <div className={`flex w-full min-w-0 flex-col ${gap}`}>{children}</div>
      </main>
      <AppFooter>{footer}</AppFooter>
    </>
  );
}
