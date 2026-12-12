"use client";

import type { components } from "@keoshaa/api-client";
import type { MessageKey } from "@keoshaa/i18n";
import { useMemo, useState } from "react";

import { AdminIcon } from "@/components/admin/AdminIcon";
import { useMessages } from "@/lib/locale";

import {
  PERMISSION_GROUPS,
  humanise,
  permissionAreas,
  permissionColumn,
  permissionGroup,
  splitPermission,
  type PermissionColumn,
} from "./permission-areas";
import { PermissionRow } from "./PermissionRow";

type Permission = components["schemas"]["PermissionRead"];

const GROUP_LABELS = {
  people: "admin.groupPeople",
  learning: "admin.groupLearning",
  schools: "admin.groupSchools",
  system: "admin.groupSystem",
} as const satisfies Record<string, MessageKey>;

export const COLUMN_LABELS = {
  view: "admin.permView",
  manage: "admin.permManage",
  other: "admin.permOther",
} as const satisfies Record<PermissionColumn, MessageKey>;

/** Permissions as a grid: one row per area, grouped like the sidebar, with View, Manage and Other columns. */
export function PermissionMatrix({
  catalog,
  selected,
  readOnly,
  onChange,
}: {
  catalog: Permission[];
  selected: Set<string>;
  readOnly: boolean;
  onChange: (next: Set<string>) => void;
}) {
  const { translate } = useMessages();
  const [filter, setFilter] = useState("");
  const [onlySelected, setOnlySelected] = useState(false);
  const areas = useMemo(() => {
    const all = permissionAreas(catalog, filter);
    if (!onlySelected) return all;
    return all.filter((area) => area.items.some((item) => selected.has(item.permission.name)));
  }, [catalog, filter, onlySelected, selected]);
  const areaCount = new Set([...selected].map((name) => splitPermission(name).area)).size;

  function turnOnColumn(column: "view" | "manage") {
    const next = new Set(selected);
    for (const area of areas) {
      for (const { permission, action } of area.items) {
        const kind = permissionColumn(action);
        if (kind === "view" || (column === "manage" && kind === "manage"))
          next.add(permission.name);
      }
    }
    onChange(next);
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-section font-bold">{translate("admin.permissionsHeading")}</h2>
          <p className="text-caption text-admin-soft">
            {translate("admin.permissionSummary", { count: selected.size, areas: areaCount })}
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
          <label className="inline-flex cursor-pointer items-center gap-2 text-caption">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={onlySelected}
              onChange={(event) => setOnlySelected(event.target.checked)}
            />
            {translate("admin.selectedOnly")}
          </label>
          <label className="relative w-full sm:w-64">
            <span className="sr-only">{translate("admin.filterPermissions")}</span>
            <AdminIcon
              name="search"
              className="pointer-events-none absolute top-1/2 left-3 z-20 size-4 -translate-y-1/2 text-admin-faint"
            />
            <input
              type="search"
              value={filter}
              placeholder={translate("admin.filterPermissions")}
              className="min-h-10 w-full rounded-square border border-transparent bg-admin-subtle pr-3 pl-9 text-caption text-admin-ink outline-none placeholder:text-admin-faint focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15"
              onChange={(event) => setFilter(event.target.value)}
            />
          </label>
        </div>
      </div>
      {areas.length === 0 ? (
        <p className="rounded-2xl bg-admin-surface shadow-soft px-5 py-10 text-center text-caption text-admin-soft">
          {translate("admin.noPermissions")}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-admin-surface shadow-soft">
          <table className="w-full min-w-140 border-collapse text-left">
            <thead>
              <tr className="border-b border-admin-rule bg-admin-subtle text-micro font-semibold text-admin-soft">
                <th scope="col" className="px-4 py-2.5">
                  <span className="sr-only">{translate("admin.permissionsHeading")}</span>
                </th>
                {(["view", "manage"] as const).map((column) => (
                  <th key={column} scope="col" className="w-28 px-3 py-2.5 text-center">
                    {readOnly ? (
                      translate(COLUMN_LABELS[column])
                    ) : (
                      <button
                        type="button"
                        title={translate("admin.permColumnAll", {
                          column: translate(COLUMN_LABELS[column]),
                        })}
                        className="cursor-pointer rounded-md px-1.5 hover:bg-admin-chip hover:text-admin-ink"
                        onClick={() => turnOnColumn(column)}
                      >
                        {translate(COLUMN_LABELS[column])}
                      </button>
                    )}
                  </th>
                ))}
                <th scope="col" className="px-3 py-2.5">
                  {translate(COLUMN_LABELS.other)}
                </th>
              </tr>
            </thead>
            {PERMISSION_GROUPS.map((group) => {
              const rows = areas.filter((area) => permissionGroup(area.key) === group);
              if (rows.length === 0) return null;
              return (
                <tbody key={group}>
                  <tr className="border-b border-admin-rule">
                    <th
                      scope="colgroup"
                      colSpan={4}
                      className="bg-admin-subtle px-5 py-2.5 text-caption font-semibold text-admin-ink"
                    >
                      {translate(GROUP_LABELS[group])}
                    </th>
                  </tr>
                  {rows.map((area) => (
                    <PermissionRow
                      key={area.key}
                      area={area}
                      label={humanise(area.key)}
                      selected={selected}
                      readOnly={readOnly}
                      onChange={onChange}
                    />
                  ))}
                </tbody>
              );
            })}
          </table>
        </div>
      )}
      {readOnly ? null : (
        <p className="text-micro text-admin-soft">{translate("admin.permColumnHint")}</p>
      )}
    </section>
  );
}
