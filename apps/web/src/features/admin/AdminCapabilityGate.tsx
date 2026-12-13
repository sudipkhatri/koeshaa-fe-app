"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { AccessDenied } from "@/components/ui/AccessDenied";
import { AdminSkeleton } from "@/components/ui/Skeleton";
import { useMessages } from "@/lib/locale";

import { permissionsForAdminPath } from "./admin-capabilities";
import { useAdminCapabilities } from "./use-admin-capabilities";

/** When platform permissions are known, block deep links the caller cannot open. */
export function AdminCapabilityGate({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const { translate } = useMessages();
  const capabilities = useAdminCapabilities();
  const requiredPermissions = permissionsForAdminPath(pathname);
  const routeRequiresPermission = requiredPermissions.length > 0;

  if (routeRequiresPermission && !capabilities.isReady) {
    return <AdminSkeleton label={translate("ui.loading")} />;
  }
  if (
    routeRequiresPermission &&
    capabilities.platformGrantsAreKnown &&
    !capabilities.hasEveryPermission(requiredPermissions)
  ) {
    const schoolAccount = capabilities.isSchoolAccount;
    return (
      <AccessDenied
        level="page"
        title={translate("state.forbiddenTitle")}
        message={
          schoolAccount ? translate("admin.schoolPortalNote") : translate("admin.forbiddenBody")
        }
        actionHref={schoolAccount ? "/school" : "/admin"}
        actionLabel={
          schoolAccount ? translate("admin.openSchoolPortal") : translate("state.backToOverview")
        }
      />
    );
  }
  return <>{children}</>;
}
