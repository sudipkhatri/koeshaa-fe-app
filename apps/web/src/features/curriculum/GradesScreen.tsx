"use client";

import { useState } from "react";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminIcon } from "@/components/admin/AdminIcon";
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
      actions={
        <AdminButton tone="primary" aria-expanded={adding} onClick={() => setAdding(!adding)}>
          <AdminIcon name="plus" className="size-4" />
          {translate("admin.addGrade")}
        </AdminButton>
      }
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
