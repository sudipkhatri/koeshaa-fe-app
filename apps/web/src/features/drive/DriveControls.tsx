"use client";

import type { ReactNode } from "react";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { useMessages } from "@/lib/locale";

import { FILE_TYPES, type FileType, type SortDirection, type SortKey } from "./drive-filter";

export type Layout = "grid" | "list";

const SORTS: readonly [SortKey, "drive.sortName" | "drive.sortSize" | "drive.sortUpdated"][] = [
  ["name", "drive.sortName"],
  ["size", "drive.sortSize"],
  ["updated", "drive.sortUpdated"],
];

const control =
  "min-h-10 rounded-square border border-admin-border bg-admin-surface px-3 text-caption text-admin-ink outline-none focus-visible:relative focus-visible:z-10 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15";

/** Search, type filter, sort and count, then New folder, Upload and the grid/list switch. */
export function DriveControls({
  search,
  type,
  sort,
  direction,
  count,
  layout,
  canAdd,
  onSearch,
  onType,
  onSort,
  onDirection,
  onLayout,
  onNewFolder,
  upload,
}: {
  search: string;
  type: FileType;
  sort: SortKey;
  direction: SortDirection;
  count: number;
  layout: Layout;
  canAdd: boolean;
  onSearch: (value: string) => void;
  onType: (value: FileType) => void;
  onSort: (value: SortKey) => void;
  onDirection: (value: SortDirection) => void;
  onLayout: (value: Layout) => void;
  onNewFolder: () => void;
  upload: ReactNode;
}) {
  const { translate } = useMessages();
  return (
    <div className="flex flex-wrap items-center gap-2.5 border-b border-admin-rule pb-4">
      <label className="relative w-full sm:w-64">
        <span className="sr-only">{translate("drive.searchFolder")}</span>
        <AdminIcon
          name="search"
          className="pointer-events-none absolute top-1/2 left-3 z-20 size-4 -translate-y-1/2 text-admin-faint"
        />
        <input
          type="search"
          value={search}
          placeholder={translate("drive.searchFolder")}
          className={`${control} w-full pl-9 placeholder:text-admin-faint`}
          onChange={(event) => onSearch(event.target.value)}
        />
      </label>
      <label>
        <span className="sr-only">{translate("drive.typeFilter")}</span>
        <select
          value={type}
          className={`${control} cursor-pointer`}
          onChange={(event) => onType(event.target.value as FileType)}
        >
          {FILE_TYPES.map((item) => (
            <option key={item} value={item}>
              {translate(`drive.type.${item}`)}
            </option>
          ))}
        </select>
      </label>
      <div className="inline-flex">
        <label>
          <span className="sr-only">{translate("drive.sortBy")}</span>
          <select
            value={sort}
            className={`${control} cursor-pointer rounded-r-none`}
            onChange={(event) => onSort(event.target.value as SortKey)}
          >
            {SORTS.map(([key, label]) => (
              <option key={key} value={key}>
                {translate(label)}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          aria-label={translate(
            direction === "asc" ? "drive.sortAscending" : "drive.sortDescending",
          )}
          title={translate(direction === "asc" ? "drive.sortAscending" : "drive.sortDescending")}
          className={`${control} -ml-px cursor-pointer rounded-l-none`}
          onClick={() => onDirection(direction === "asc" ? "desc" : "asc")}
        >
          <AdminIcon name={direction === "asc" ? "arrowUp" : "arrowDown"} className="size-4" />
        </button>
      </div>
      <p className="text-caption text-admin-soft tabular-nums">
        {translate("drive.itemCount", { count })}
      </p>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        {canAdd ? (
          <>
            <AdminButton tone="quiet" size="compact" onClick={onNewFolder}>
              <AdminIcon name="folderPlus" className="size-4" />
              {translate("drive.newFolder")}
            </AdminButton>
            {upload}
          </>
        ) : null}
        <div
          role="group"
          className="inline-flex rounded-square border border-admin-border bg-admin-surface p-0.75"
        >
          {(["grid", "list"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={layout === item}
              aria-label={translate(item === "grid" ? "drive.gridView" : "drive.listView")}
              className={`inline-flex size-9 cursor-pointer items-center justify-center rounded-md ${layout === item ? "bg-admin-chip text-admin-ink" : "text-admin-soft hover:text-admin-ink"}`}
              onClick={() => onLayout(item)}
            >
              <AdminIcon name={item} className="size-4" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
