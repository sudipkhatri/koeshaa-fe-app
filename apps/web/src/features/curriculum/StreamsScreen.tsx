"use client";

import { useState } from "react";

import { AdminPage } from "@/components/admin/AdminPage";
import { useMessages } from "@/lib/locale";

import { StreamsPanel } from "./StreamsPanel";

export function StreamsScreen() {
  const { translate } = useMessages();
  const [showRetired, setShowRetired] = useState(false);
  return (
    <AdminPage
      icon="curriculum"
      title={translate("admin.streams")}
      description={translate("admin.streamsSubtitle")}
    >
      <StreamsPanel includeRetired={showRetired} onIncludeRetiredChange={setShowRetired} />
    </AdminPage>
  );
}
