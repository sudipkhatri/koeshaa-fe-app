"use client";

import { useState } from "react";

import { AdminPage } from "@/components/admin/AdminPage";
import { useMessages } from "@/lib/locale";

import { GradeLevels } from "./GradeLevels";

export function GradesScreen() {
  const { translate } = useMessages();
  const [showRetired, setShowRetired] = useState(false);
  const [adding, setAdding] = useState(false);
  return (
    <AdminPage
      icon="curriculum"
      title={translate("admin.gradeLevels")}
      description={translate("admin.gradeLevelsSubtitle")}
      gap="gap-4"
    >
      <GradeLevels
        includeRetired={showRetired}
        onIncludeRetiredChange={setShowRetired}
        adding={adding}
        onAddingChange={setAdding}
      />
    </AdminPage>
  );
}
