"use client";

import { ApiNote } from "@/components/admin/ApiNote";
import { useMessages } from "@/lib/locale";

import { ActivityTools } from "./ActivityTools";
import { ContentEditTools } from "./ContentEditTools";

export function ContentToolsPanel() {
  const { translate } = useMessages();
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-admin-border bg-admin-surface px-5 py-4">
      <h2 className="text-body font-semibold">{translate("admin.contentToolsTitle")}</h2>
      <p className="text-caption text-admin-soft">{translate("admin.contentToolsBody")}</p>
      <ApiNote what={translate("admin.contentToolsFollowUp")} />
      <ContentEditTools />
      <h3 className="text-caption font-semibold">{translate("admin.activityToolsTitle")}</h3>
      <ActivityTools />
    </section>
  );
}
