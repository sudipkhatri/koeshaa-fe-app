"use client";

import { StatusPill } from "@/components/ui/StatusPill";
import { AdminButton } from "@/features/admin/admin-ui";
import { flattenPages } from "@/features/admin/api";
import { formatDay, formatWhen } from "@/features/admin/format";
import { QueryGate } from "@/features/admin/QueryGate";
import { useMessages } from "@/lib/locale";

import { useVersions, type DriveNode } from "./api";
import { formatBytes } from "./format";
import { ScanNote } from "./ScanNote";

export function VersionsPanel({ node, onClose }: { node: DriveNode; onClose: () => void }) {
  const { locale, translate } = useMessages();
  const versionsQuery = useVersions(node.id);
  const versions = flattenPages(versionsQuery.data);
  const title = translate("drive.versionsNamed", { name: node.name });

  return (
    <section
      aria-label={title}
      className="flex flex-col gap-3 rounded-xl border border-admin-border bg-admin-surface px-6 py-4"
    >
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="min-w-0 grow font-semibold">{title}</h2>
        <AdminButton tone="quiet" size="sm" onClick={onClose}>
          {translate("drive.close")}
        </AdminButton>
      </div>
      <p className="text-caption text-admin-soft">{translate("drive.versionsNote")}</p>
      <QueryGate
        query={versionsQuery}
        isEmpty={versions.length === 0}
        emptyTitle="drive.emptyFolder"
        emptyMessage="drive.emptyFolderBody"
        inset
      >
        <ul className="flex flex-col">
          {versions.map((version) => (
            <li
              key={version.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-admin-rule py-2.5 last:border-b-0"
            >
              <span className="min-w-0 grow font-medium">
                {translate("drive.uploaded")} {formatWhen(version.created_at, locale)}
              </span>
              <span className="text-caption text-admin-soft">
                {formatBytes(version.size, locale)}
              </span>
              {version.is_current ? (
                <StatusPill tone="primary">{translate("drive.current")}</StatusPill>
              ) : null}
              <ScanNote status={version.scan_status} />
              {version.expires_at ? (
                <span className="text-caption text-admin-soft">
                  {translate("drive.keptUntil", { date: formatDay(version.expires_at, locale) })}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
        {versionsQuery.hasNextPage ? (
          <AdminButton
            tone="quiet"
            size="sm"
            pending={versionsQuery.isFetchingNextPage}
            onClick={() => void versionsQuery.fetchNextPage()}
          >
            {translate("admin.loadMore")}
          </AdminButton>
        ) : null}
      </QueryGate>
    </section>
  );
}
