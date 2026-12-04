import { AdminIcon, type AdminIconName } from "@/components/admin/AdminIcon";

import type { DriveNode } from "./api";
import { fileType } from "./drive-filter";

const look: Record<ReturnType<typeof fileType>, [AdminIconName, string]> = {
  folders: ["folder", "text-reward"],
  documents: ["file", "text-primary"],
  images: ["image", "text-on-sky-tint"],
  videos: ["video", "text-on-grape-tint"],
  other: ["file", "text-admin-soft"],
};

/** Icon for a drive item, coloured by type. */
export function NodeGlyph({ node, className = "size-5" }: { node: DriveNode; className?: string }) {
  const [name, tone] = look[fileType(node)];
  return <AdminIcon name={name} className={`${className} ${tone}`} />;
}
