"use client";

import { Modal } from "@/components/admin/Modal";
import { formatWhen } from "@/lib/format";
import { useMessages } from "@/lib/locale";

import type { DriveNode } from "./api";
import { fileType } from "./drive-filter";
import { formatBytes } from "./format";
import { NodeGlyph } from "./NodeGlyph";
import { ScanNote } from "./ScanNote";

/** What we know about one drive item. */
export function DetailsDialog({ node, onClose }: { node: DriveNode; onClose: () => void }) {
  const { locale, translate } = useMessages();
  const rows: [string, React.ReactNode][] = [
    [translate("drive.typeFilter"), translate(`drive.type.${fileType(node)}`)],
    ...(node.kind === "file"
      ? ([
          [translate("drive.size"), formatBytes(node.size ?? 0, locale)],
          [
            translate("drive.scanStatus"),
            node.scan_status === "clean" ? (
              translate("drive.scanClean")
            ) : (
              <ScanNote status={node.scan_status} />
            ),
          ],
        ] as [string, React.ReactNode][])
      : []),
    [translate("drive.created"), formatWhen(node.created_at, locale)],
    [translate("drive.updated"), formatWhen(node.updated_at, locale)],
  ];
  return (
    <Modal title={node.name} closeLabel={translate("drive.close")} onClose={onClose}>
      <div className="flex items-center gap-3 rounded-xl bg-admin-subtle p-4">
        <NodeGlyph node={node} className="size-8" />
        <p className="min-w-0 truncate text-caption font-semibold">{node.name}</p>
      </div>
      <dl className="flex flex-col divide-y divide-admin-rule text-caption">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-admin-soft">{label}</dt>
            <dd className="text-right">{value}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}
