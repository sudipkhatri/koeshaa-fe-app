"use client";

import type { components } from "@keoshaa/api-client";
import { useMemo, useState } from "react";

import { AdminIcon } from "@/components/admin/AdminIcon";
import { useMessages } from "@/lib/locale";

import { humanise, permissionAreas, splitPermission } from "./permission-areas";

type Permission = components["schemas"]["PermissionRead"];

/** Permissions as a grid of area cards: each card has a select-all and one checkbox per action. */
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
  const areas = useMemo(() => permissionAreas(catalog, filter), [catalog, filter]);
  const areaCount = new Set([...selected].map((name) => splitPermission(name).area)).size;

  function setMany(names: string[], on: boolean) {
    const next = new Set(selected);
    for (const name of names) {
      if (on) next.add(name);
      else next.delete(name);
    }
    onChange(next);
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-body font-semibold">{translate("admin.permissionsHeading")}</h2>
          <p className="text-caption text-admin-soft">
            {translate("admin.permissionSummary", { count: selected.size, areas: areaCount })}
          </p>
        </div>
        <label className="relative w-full sm:w-72">
          <span className="sr-only">{translate("admin.filterPermissions")}</span>
          <AdminIcon
            name="search"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-admin-faint"
          />
          <input
            type="search"
            value={filter}
            placeholder={translate("admin.filterPermissions")}
            className="min-h-10 w-full rounded-lg border border-admin-border bg-admin-surface pr-3 pl-9 text-caption text-admin-ink outline-none placeholder:text-admin-faint focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15"
            onChange={(event) => setFilter(event.target.value)}
          />
        </label>
      </div>
      {areas.length === 0 ? (
        <p className="rounded-xl border border-admin-border bg-admin-surface px-5 py-10 text-center text-caption text-admin-soft">
          {translate("admin.noPermissions")}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {areas.map((area) => {
            const names = area.items.map((item) => item.permission.name);
            const on = names.filter((name) => selected.has(name)).length;
            const all = on === names.length;
            const label = humanise(area.key);
            return (
              <fieldset
                key={area.key}
                className={`flex flex-col overflow-hidden rounded-xl border bg-admin-surface ${on > 0 ? "border-primary/40" : "border-admin-border"}`}
              >
                <legend className="sr-only">{label}</legend>
                <div className="flex items-center gap-3 border-b border-admin-rule bg-admin-subtle px-4 py-2.5">
                  <span className="min-w-0 grow">
                    <span className="block truncate text-caption font-semibold">{label}</span>
                    <span className="text-micro text-admin-faint tabular-nums">
                      {translate("admin.groupCount", { selected: on, total: names.length })}
                    </span>
                  </span>
                  {readOnly ? null : (
                    <button
                      type="button"
                      aria-label={translate("admin.selectGroup", { group: label })}
                      aria-pressed={all}
                      className="min-h-8 cursor-pointer rounded-md px-2.5 text-micro font-semibold text-admin-soft hover:bg-admin-page hover:text-admin-ink"
                      onClick={() => setMany(names, !all)}
                    >
                      {translate(all ? "admin.clearAll" : "admin.selectAll")}
                    </button>
                  )}
                </div>
                <ul className="flex flex-col divide-y divide-admin-rule">
                  {area.items.map(({ permission, action }) => {
                    const checked = selected.has(permission.name);
                    return (
                      <li key={permission.name}>
                        <label
                          className={`flex items-start gap-3 px-4 py-2.5 ${readOnly ? "cursor-default" : "cursor-pointer hover:bg-admin-subtle"}`}
                        >
                          <input
                            type="checkbox"
                            aria-label={`${label} ${humanise(action)}`}
                            className="mt-0.5 size-4 shrink-0 cursor-pointer accent-primary disabled:cursor-default"
                            checked={checked}
                            disabled={readOnly}
                            onChange={(event) => setMany([permission.name], event.target.checked)}
                          />
                          <span className="min-w-0">
                            <span className="block text-caption font-medium text-admin-ink">
                              {humanise(action)}
                            </span>
                            {permission.description ? (
                              <span className="block text-micro text-admin-soft">
                                {permission.description}
                              </span>
                            ) : null}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            );
          })}
        </div>
      )}
    </section>
  );
}
