"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { AccessDenied } from "@/components/ui/AccessDenied";
import { AdminSkeleton } from "@/components/ui/Skeleton";
import { useMessages } from "@/lib/locale";

import { permissionForSchoolPath } from "./school-capabilities";
import { useSchoolCapabilities } from "./use-school-capabilities";

/** Blocks a school route when the caller lacks the permission that opens it. */
export function SchoolCapabilityGate({
  organisationId,
  children,
}: {
  organisationId: string;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "";
  const { translate } = useMessages();
  const capabilities = useSchoolCapabilities(organisationId);
  const requiredPermission = permissionForSchoolPath(pathname, organisationId);

  if (!capabilities.isReady) {
    return <AdminSkeleton label={translate("ui.loading")} />;
  }
  if (requiredPermission === null || !capabilities.hasPermission(requiredPermission)) {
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
