"use client";

import { Toaster } from "@/components/admin/Toast";
import { useParams } from "next/navigation";
import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { AccessDenied } from "@/components/ui/AccessDenied";
import { AdminSkeleton } from "@/components/ui/Skeleton";
import { PageState } from "@/components/ui/PageState";
import { SessionProvider, useSession, SignInScreen } from "@/features/session";
import { LocaleProvider, useMessages } from "@/lib/locale";
import { QueryProvider } from "@/lib/query";

import { SchoolNav, useMembership } from "./SchoolNav";
import { useMySchools } from "./school-api";

const SchoolShellContext = createContext<{ menuOpen: boolean; toggleMenu: () => void } | null>(
  null,
);

export function useSchoolShell() {
  const value = useContext(SchoolShellContext);
  if (!value) throw new Error("useSchoolShell must be used inside SchoolApp");
  return value;
}

/** Shell context without session — for screen tests. */
export function SchoolShellStub({ children }: { children: ReactNode }) {
  return (
    <SchoolShellContext.Provider value={{ menuOpen: false, toggleMenu: () => undefined }}>
      {children}
    </SchoolShellContext.Provider>
  );
}

export function SchoolApp({ children }: { children: ReactNode }) {
  return (
    <LocaleProvider>
      <QueryProvider>
        <SessionProvider>
          <SchoolFrame>{children}</SchoolFrame>
        </SessionProvider>
      </QueryProvider>
    </LocaleProvider>
  );
}

function SchoolFrame({ children }: { children: ReactNode }) {
  const session = useSession();
  const { translate } = useMessages();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useEffect(() => {
    if (!menuOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  if (session.status !== "signedIn") {
    if (session.status === "signedOut" || session.status === "offline") {
      return <SignInScreen onSignedIn={session.markSignedIn} />;
    }
    if (session.status === "restoring") {
      return <AdminSkeleton label={translate("ui.loading")} />;
    }
    return (
      <PageState
        role="alert"
        title={translate("state.errorTitle")}
        message={translate("state.errorMessage")}
        retryLabel={translate("ui.retry")}
        onRetry={session.restore}
      />
    );
  }

  return (
    <SchoolShellContext.Provider value={{ menuOpen, toggleMenu: () => setMenuOpen((o) => !o) }}>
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
        <Suspense fallback={null}>
          <SchoolChrome
            onClose={closeMenu}
            onSignOut={() => void session.signOut()}
            onSignOutEverywhere={() => session.signOutEverywhere()}
          />
        </Suspense>
        <Suspense fallback={<SchoolContent withSidebar>{children}</SchoolContent>}>
          <SchoolContentForRoute>{children}</SchoolContentForRoute>
        </Suspense>
      </div>
    </SchoolShellContext.Provider>
  );
}

/** The school in the address when the signed-in user belongs to it; `loading` until the list arrives. */
function useCurrentSchool() {
  const { organisationId } = useParams<{ organisationId?: string }>();
  const mine = useMySchools();
  const school = organisationId
    ? mine.data?.find((item) => item.organisation_id === organisationId)
    : undefined;
  return { organisationId, school, loading: mine.isPending };
}

function SchoolContentForRoute({ children }: { children: ReactNode }) {
  const { organisationId, school, loading } = useCurrentSchool();
  const withSidebar = Boolean(organisationId) && (loading || Boolean(school));
  return <SchoolContent withSidebar={withSidebar}>{children}</SchoolContent>;
}

function SchoolContent({ withSidebar, children }: { withSidebar: boolean; children: ReactNode }) {
  return (
    <div className={`flex min-h-dvh min-w-0 flex-col ${withSidebar ? "md:pl-60" : ""}`}>
      {children}
    </div>
  );
}

function SchoolChrome({
  onClose,
  onSignOut,
  onSignOutEverywhere,
}: {
  onClose: () => void;
  onSignOut: () => void;
  onSignOutEverywhere: () => Promise<unknown>;
}) {
  const { organisationId, school } = useCurrentSchool();
  const { menuOpen } = useSchoolShell();
  if (!organisationId || !school) return null;
  return (
    <SchoolNav
      organisationId={organisationId}
      school={school}
      onSignOut={onSignOut}
      onSignOutEverywhere={onSignOutEverywhere}
      menuOpen={menuOpen}
      onClose={onClose}
    />
  );
}

export function SchoolMembershipGate({
  organisationId,
  children,
}: {
  organisationId: string;
  children: ReactNode;
}) {
  const { translate } = useMessages();
  const membership = useMembership(organisationId);
  const mine = useMySchools();

  if (mine.isError) {
    return (
      <PageState
        role="alert"
        title={translate("state.errorTitle")}
        message={translate("state.errorMessage")}
        retryLabel={translate("ui.retry")}
        onRetry={() => void mine.refetch()}
      />
    );
  }
  if (membership === undefined) return <AdminSkeleton label={translate("ui.loading")} />;
  if (membership === null) {
    return (
      <AccessDenied
        level="page"
        title={translate("school.forbiddenTitle")}
        message={translate("school.forbiddenBody")}
        actionHref="/schools"
        actionLabel={translate("school.pickerTitle")}
      />
    );
  }
  return <>{children}</>;
}
