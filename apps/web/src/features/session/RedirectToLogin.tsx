"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { AdminSkeleton } from "@/components/ui/Skeleton";
import { useMessages } from "@/lib/locale";
import { loginHref } from "@/lib/safe-next";

/** Sends a signed-out visit to the sign-in page, which comes back here afterwards. */
export function RedirectToLogin() {
  const router = useRouter();
  const { translate } = useMessages();
  useEffect(() => {
    router.replace(loginHref(`${window.location.pathname}${window.location.search}`));
  }, [router]);
  return <AdminSkeleton label={translate("ui.loading")} />;
}
