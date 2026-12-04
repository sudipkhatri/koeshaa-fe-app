"use client";

import { AdminPage } from "@/components/admin/AdminPage";
import { DriveBrowser, DriveQuota } from "@/features/drive";
import { useMessages } from "@/lib/locale";

export function AdminDriveScreen() {
  const { translate } = useMessages();
  return (
    <AdminPage
      icon="drive"
      description={translate("admin.pageInfo.drive")}
      title={translate("drive.title")}
      gap="gap-5"
      footer={<DriveQuota />}
    >
      <DriveBrowser />
    </AdminPage>
  );
}
