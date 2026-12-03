"use client";

import { useState } from "react";

import { DriveBrowser, DriveTabs, type DriveView } from "@/features/drive";
import { useMessages } from "@/lib/locale";

import { AdminPage } from "@/components/admin/AdminPage";

export function AdminDriveScreen() {
  const { translate } = useMessages();
  const [view, setView] = useState<DriveView>("files");
  return (
    <AdminPage
      title={translate("drive.title")}
      tabs={<DriveTabs view={view} onView={setView} />}
      gap="gap-5"
    >
      <DriveBrowser view={view} />
    </AdminPage>
  );
}
