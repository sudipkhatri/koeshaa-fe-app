"use client";

import type { ReactNode } from "react";

import type { AdminIconName } from "@/components/admin/AdminIcon";
import { AppFooter } from "@/components/admin/AppFooter";
import { PageTitle } from "@/components/admin/PageTitle";
import { TasksPanel } from "@/components/admin/TasksPanel";
import { NotificationsPanel } from "@/features/account";
import { LocaleSwitch } from "@/components/ui/LocaleSwitch";
import { useMessages } from "@/lib/locale";

import { useSchoolShell } from "./SchoolApp";

/** Sticky title bar for a school portal page. */
export function SchoolPage({
  title,
  icon,
  description,
  badge,
  actions,
  tabs,
  footer,
  children,
}: {
  title: ReactNode;
  icon?: AdminIconName;
  description?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
  tabs?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const { translate } = useMessages();
  const { menuOpen, toggleMenu } = useSchoolShell();
  return (
    <>
      <header className="sticky top-0 z-10 flex min-h-14 items-center gap-3 border-b border-admin-border bg-admin-surface/95 px-4 backdrop-blur sm:px-7">
        <button
          type="button"
          className="inline-flex min-h-11 cursor-pointer items-center rounded-lg px-3 font-semibold md:hidden"
          aria-expanded={menuOpen}
          aria-controls="school-sidebar"
          onClick={toggleMenu}
        >
          {translate(menuOpen ? "landing.closeMenu" : "landing.openMenu")}
        </button>
        <div className="ml-auto flex items-center gap-1.5">
          <TasksPanel />
          <NotificationsPanel />
          <LocaleSwitch variant="admin" />
        </div>
      </header>
      <main className="grow px-4 pt-5 pb-10 sm:px-7">
        <div className="mb-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <PageTitle icon={icon} title={title} description={description} />
            {badge}
            {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
          </div>
          {tabs ? <div className="border-b border-admin-border">{tabs}</div> : null}
        </div>
        <div className="flex w-full min-w-0 flex-col gap-6">{children}</div>
      </main>
      <AppFooter>{footer}</AppFooter>
    </>
  );
}
