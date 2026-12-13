"use client";

import { Toaster } from "@/components/admin/Toast";
import { usePathname } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

import { AdminSkeleton } from "@/components/ui/Skeleton";
import { PageState } from "@/components/ui/PageState";
import { RedirectToLogin, SessionProvider, SignInScreen, useSession } from "@/features/session";
import { LocaleProvider, useMessages } from "@/lib/locale";
import { QueryProvider } from "@/lib/query";

import { AdminAccount } from "./AdminAccount";
import { AdminCapabilityGate } from "./AdminCapabilityGate";
import { AdminNav, CurrentAdminNav } from "./AdminNav";
import { navGroupFor } from "./nav-items";
import { AdminShellContext } from "@/components/admin/admin-shell";
import { TasksPanel } from "@/components/admin/TasksPanel";
import { NotificationsPanel } from "@/features/account";
import { ViewSessionBanner, clearViewSession } from "@/features/accounts";

const COLLAPSED_KEY = "keoshaa.adminNav";

export function AdminApp({ children }: { children: ReactNode }) {
  return (
    <LocaleProvider>
      <QueryProvider>
        <SessionProvider>
          <AdminFrame>{children}</AdminFrame>
        </SessionProvider>
      </QueryProvider>
    </LocaleProvider>
  );
}

function readCollapsed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(COLLAPSED_KEY) !== "open";
  } catch {
    return false;
  }
}

function AdminFrame({ children }: { children: ReactNode }) {
  const session = useSession();
  const { translate } = useMessages();
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useEffect(() => {
    if (!menuOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);
  const section = navGroupFor(usePathname());
  const sectionLabel = section ? translate(section) : undefined;
  const shell = useMemo(
    () => ({
      section: sectionLabel,
      topBar: (
        <>
          <TasksPanel />
          <NotificationsPanel />
          <AdminAccount
            onSignOut={() => {
              clearViewSession();
              void session.signOut();
            }}
            onSignOutEverywhere={async () => {
              clearViewSession();
              return session.signOutEverywhere();
            }}
          />
        </>
      ),
      menuOpen,
      toggleMenu: () => setMenuOpen((open) => !open),
      collapsed,
      toggleCollapsed: () =>
        setCollapsed((current) => {
          try {
            window.localStorage.setItem(COLLAPSED_KEY, current ? "open" : "collapsed");
          } catch {
            return !current;
          }
          return !current;
        }),
    }),
    [menuOpen, collapsed, session, sectionLabel],
  );

  if (session.status !== "signedIn") {
    return (
      <SessionHold
        status={session.status}
        translate={translate}
        onRetry={session.restore}
        onSignedIn={session.markSignedIn}
      />
    );
  }

  return (
    <AdminShellContext.Provider value={shell}>
      <div className="min-h-dvh bg-admin-page font-console text-small text-admin-ink antialiased">
        <Toaster />
        {menuOpen ? (
          <button
            type="button"
            className="fixed inset-0 z-20 bg-overlay md:hidden"
            aria-label={translate("landing.closeMenu")}
            onClick={closeMenu}
          />
        ) : null}
        <Suspense fallback={<AdminNav pathname="" onClose={closeMenu} />}>
          <CurrentAdminNav onClose={closeMenu} />
        </Suspense>
        <div className={`flex h-dvh min-w-0 flex-col ${collapsed ? "md:pl-24" : "md:pl-68"}`}>
          <ViewSessionBanner />
          <AdminCapabilityGate>{children}</AdminCapabilityGate>
        </div>
      </div>
    </AdminShellContext.Provider>
  );
}

function SessionHold({
  status,
  translate,
  onRetry,
  onSignedIn,
}: {
  status: "restoring" | "offline" | "failed" | "signedOut";
  translate: ReturnType<typeof useMessages>["translate"];
  onRetry: () => void;
  onSignedIn: () => void;
}) {
  if (status === "signedOut") return <RedirectToLogin />;
  if (status === "offline") return <SignInScreen onSignedIn={onSignedIn} />;
  if (status === "restoring") return <AdminSkeleton label={translate("ui.loading")} />;
  return (
    <PageState
      role="alert"
      title={translate("state.errorTitle")}
      message={translate("state.errorMessage")}
      retryLabel={translate("ui.retry")}
      onRetry={onRetry}
    />
  );
}
