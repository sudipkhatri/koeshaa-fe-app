"use client";

import { useParams } from "next/navigation";

import type { ReactNode } from "react";

import type { AdminIconName } from "@/components/admin/AdminIcon";
import { AppFooter } from "@/components/admin/AppFooter";
import { TasksPanel } from "@/components/admin/TasksPanel";
import { PageTitle } from "@/components/admin/PageTitle";
import { NotificationsPanel } from "@/features/account";
import { LocaleSwitch } from "@/components/ui/LocaleSwitch";

import { SchoolAccount } from "./SchoolAccount";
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
  const { menuOpen, toggleMenu, signOut } = useSchoolShell();
  const { organisationId } = useParams<{ organisationId?: string }>();
  return (
    <>
      <header className="flex min-h-16 w-full shrink-0 items-center gap-3 px-4 sm:px-6">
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
          <LocaleSwitch variant="admin" />
          <TasksPanel />
          <NotificationsPanel />
          {organisationId && signOut ? (
            <SchoolAccount base={`/school/${organisationId}`} signOut={signOut} />
          ) : null}
        </div>
      </header>
      <main className="flex min-h-0 w-full grow flex-col pt-1">
        <div className="mb-6 flex shrink-0 flex-col gap-3 px-4 sm:px-6">
          <div
            className={`rounded-2xl bg-admin-surface px-6 pt-5 shadow-soft ${tabs ? "" : "pb-5"}`}
          >
            <div className="flex flex-wrap items-center gap-4">
              <PageTitle icon={icon} title={title} description={description} />
              {badge}
              {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
            </div>
            {tabs ? <div className="mt-5">{tabs}</div> : null}
          </div>
        </div>
        <div className="min-h-0 grow overflow-y-auto px-4 pt-0.5 pb-6 sm:px-6">
          <div className="flex w-full min-w-0 flex-col gap-6">{children}</div>
        </div>
      </main>
      <AppFooter>{footer}</AppFooter>
    </>
  );
}
