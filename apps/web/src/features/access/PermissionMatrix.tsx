"use client";

import type { components } from "@keoshaa/api-client";
import { useMemo, useState } from "react";

import { AdminIcon } from "@/components/admin/AdminIcon";
import { useMessages } from "@/lib/locale";

import { humanise, permissionAreas, splitPermission } from "./permission-areas";

type Permission = components["schemas"]["PermissionRead"];

/** Permissions as one row per area, each action a toggle pill. */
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
    <section className="flex flex-col overflow-hidden rounded-2xl border border-admin-border bg-admin-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div>
          <h2 className="text-body font-semibold">{translate("admin.permissionsHeading")}</h2>
          <p className="text-caption text-admin-soft">
            {translate("admin.permissionSummary", { count: selected.size, areas: areaCount })}
          </p>
        </div>
        <label className="relative w-full sm:w-64">
          <span className="sr-only">{translate("admin.filterPermissions")}</span>
          <AdminIcon
            name="search"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-admin-faint"
          />
          <input
            type="search"
            value={filter}
            placeholder={translate("admin.filterPermissions")}
            className="min-h-11 w-full rounded-lg border border-admin-border bg-admin-page pr-3 pl-9 text-admin-ink placeholder:text-admin-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:min-h-10"
            onChange={(event) => setFilter(event.target.value)}
          />
        </label>
      </div>
      {areas.length === 0 ? (
        <p className="border-t border-admin-rule px-5 py-10 text-center text-caption text-admin-soft">
          {translate("admin.noPermissions")}
        </p>
      ) : (
        <ul className="divide-y divide-admin-rule border-t border-admin-rule">
          {areas.map((area) => {
            const names = area.items.map((item) => item.permission.name);
            const on = names.filter((name) => selected.has(name)).length;
            const label = humanise(area.key);
            return (
              <li key={area.key}>
                <fieldset className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
                  <legend className="sr-only">{label}</legend>
                  <div className="flex w-full min-w-0 items-center gap-3 sm:w-48">
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-caption font-semibold text-admin-ink">
                        {label}
                      </span>
                      <span className="text-micro text-admin-faint tabular-nums">
                        {translate("admin.groupCount", { selected: on, total: names.length })}
                      </span>
                    </span>
                  </div>
                  <div className="flex min-w-0 grow flex-wrap gap-2">
                    {area.items.map(({ permission, action }) => {
                      const checked = selected.has(permission.name);
                      return (
                        <label
                          key={permission.name}
                          title={permission.description}
                          className={`relative inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-caption font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary has-disabled:cursor-not-allowed md:min-h-9 ${checked ? "border-primary bg-primary text-on-primary" : "border-admin-border bg-admin-surface text-admin-quiet hover:border-admin-faint hover:text-admin-ink"} ${readOnly && !checked ? "opacity-60" : ""}`}
                        >
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={checked}
                            disabled={readOnly}
                            aria-label={`${label} ${humanise(action)}`}
                            onChange={(event) => setMany([permission.name], event.target.checked)}
                          />
                          {checked ? <AdminIcon name="check" className="size-3.5" /> : null}
                          {humanise(action)}
                        </label>
                      );
                    })}
                  </div>
                  {readOnly ? null : (
                    <button
                      type="button"
                      aria-label={translate("admin.selectGroup", { group: label })}
                      aria-pressed={on === names.length}
                      className="inline-flex min-h-9 shrink-0 cursor-pointer items-center rounded-md px-2.5 text-micro font-semibold text-admin-soft hover:bg-admin-page hover:text-admin-ink"
                      onClick={() => setMany(names, on !== names.length)}
                    >
                      {translate(on === names.length ? "admin.clearAll" : "admin.selectAll")}
                    </button>
                  )}
                </fieldset>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
