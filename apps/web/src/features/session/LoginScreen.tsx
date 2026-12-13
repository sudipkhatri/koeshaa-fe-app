"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { AdminSkeleton } from "@/components/ui/Skeleton";
import { LocaleProvider, useMessages } from "@/lib/locale";
import { QueryProvider } from "@/lib/query";
import { safeNext } from "@/lib/safe-next";

import { SessionProvider, useSession } from "./SessionProvider";
import { SignInScreen } from "./SignInScreen";

function nextPath(): string {
  return safeNext(new URLSearchParams(window.location.search).get("next"));
}

function LoginBody() {
  const router = useRouter();
  const session = useSession();
  const { translate } = useMessages();

  useEffect(() => {
    if (session.status === "signedIn") router.replace(nextPath());
  }, [router, session.status]);

  if (session.status === "restoring" || session.status === "signedIn") {
    return <AdminSkeleton label={translate("ui.loading")} />;
  }
  return <SignInScreen onSignedIn={session.markSignedIn} />;
}

/** The sign-in page; after signing in it goes back to `?next=` (console or portal paths only). */
export function LoginScreen() {
  return (
    <LocaleProvider>
      <QueryProvider>
        <SessionProvider>
          <LoginBody />
        </SessionProvider>
      </QueryProvider>
    </LocaleProvider>
  );
}
