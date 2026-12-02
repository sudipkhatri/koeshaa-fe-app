"use client";

import { useState } from "react";

import { useMessages } from "@/lib/locale";

import type { Crumb } from "./Breadcrumbs";
import { DriveQuota } from "./DriveQuota";
import { FolderView } from "./FolderView";
import { TrashView } from "./TrashView";
import { useUploads } from "./useUploads";

export type DriveView = "files" | "trash";

const VIEWS: readonly { id: DriveView; label: "drive.files" | "drive.trash" }[] = [
  { id: "files", label: "drive.files" },
  { id: "trash", label: "drive.trash" },
];

/** Files and Deleted files, for a page header's tab row. */
export function DriveTabs({
  view,
  onView,
}: {
  view: DriveView;
  onView: (next: DriveView) => void;
}) {
  const { translate } = useMessages();
  return (
    <div role="group" aria-label={translate("drive.views")} className="flex gap-5 overflow-x-auto">
      {VIEWS.map((item) => {
        const selected = item.id === view;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onView(item.id)}
            className={`cursor-pointer border-b-2 py-2.5 font-semibold whitespace-nowrap ${selected ? "border-primary text-admin-ink" : "border-transparent text-admin-soft hover:text-admin-ink"}`}
          >
            {translate(item.label)}
          </button>
        );
      })}
    </div>
  );
}

/** Drive files or deleted files; uploads keep running while switching folders or views. */
export function DriveBrowser({ view }: { view: DriveView }) {
  const [path, setPath] = useState<Crumb[]>([]);
  const uploads = useUploads();

  return (
    <div className="flex flex-col gap-5">
      <DriveQuota />
      {view === "files" ? (
        <FolderView path={path} onPath={setPath} uploads={uploads} />
      ) : (
        <TrashView />
      )}
    </div>
  );
}
