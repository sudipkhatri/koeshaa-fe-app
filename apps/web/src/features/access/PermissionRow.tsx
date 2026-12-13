"use client";

import { useMessages } from "@/lib/locale";

import {
  humanise,
  permissionColumn,
  togglePermission,
  type PermissionArea,
  type PermissionColumn,
} from "./permission-areas";

/** One area in the permission grid: name with select-all, then its View, Manage and Other ticks. */
export function PermissionRow({
  area,
  label,
  selected,
  readOnly,
  onChange,
}: {
  area: PermissionArea;
  label: string;
  selected: Set<string>;
  readOnly: boolean;
  onChange: (next: Set<string>) => void;
}) {
  const { translate } = useMessages();
  const names = area.items.map((item) => item.permission.name);
  const on = names.filter((name) => selected.has(name)).length;
  const all = on === names.length;

  function items(column: PermissionColumn) {
    return area.items.filter((item) => permissionColumn(item.action) === column);
  }

  function box({ permission, action }: PermissionArea["items"][number], showName: boolean) {
    return (
      <label
        key={permission.name}
        title={permission.description || undefined}
        className={`inline-flex min-h-9 items-center gap-2 rounded-md px-1.5 text-caption ${readOnly ? "cursor-default" : "cursor-pointer hover:bg-admin-subtle"}`}
      >
        <input
          type="checkbox"
          aria-label={`${label} ${humanise(action)}`}
          className="size-4 shrink-0 cursor-pointer accent-primary disabled:cursor-default"
          checked={selected.has(permission.name)}
          disabled={readOnly}
          onChange={(event) =>
            onChange(togglePermission(selected, area, permission.name, event.target.checked))
          }
        />
        {showName ? humanise(action) : null}
      </label>
    );
  }

  function tickCell(column: "view" | "manage") {
    const list = items(column);
    return (
      <td className="px-3 py-1.5 text-center">
        {list.length === 0 ? (
          <span className="text-admin-faint">—</span>
        ) : (
          <span className="inline-flex flex-col items-start">
            {list.map((item) => box(item, list.length > 1))}
          </span>
        )}
      </td>
    );
  }

  return (
    <tr role="group" aria-label={label} className="border-b border-admin-rule last:border-b-0">
      <th scope="row" className="px-5 py-3 text-left font-normal">
        <span className="flex items-center gap-3">
          <span className="min-w-0 grow">
            <span className="block text-small font-semibold text-admin-ink">{label}</span>
            <span className="text-micro text-admin-faint tabular-nums">
              {translate("admin.groupCount", { selected: on, total: names.length })}
            </span>
          </span>
          {readOnly ? null : (
            <button
              type="button"
              aria-label={translate("admin.selectGroup", { group: label })}
              aria-pressed={all}
              className="min-h-8 shrink-0 cursor-pointer rounded-md px-2 text-micro font-semibold text-admin-soft hover:bg-admin-chip hover:text-admin-ink"
              onClick={() => {
                const next = new Set(selected);
                for (const name of names) {
                  if (all) next.delete(name);
                  else next.add(name);
                }
                onChange(next);
              }}
            >
              {translate(all ? "admin.clearAll" : "admin.selectAll")}
            </button>
          )}
        </span>
      </th>
      {tickCell("view")}
      {tickCell("manage")}
      <td className="px-3 py-1.5">
        <span className="flex flex-wrap gap-x-2">
          {items("other").map((item) => box(item, true))}
        </span>
      </td>
    </tr>
  );
}
