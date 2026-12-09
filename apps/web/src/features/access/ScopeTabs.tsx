"use client";

import type { components } from "@keoshaa/api-client";
import type { MessageKey } from "@keoshaa/i18n";

import { useMessages } from "@/lib/locale";

type Role = components["schemas"]["RoleRead"];
export type ScopeFilter = "all" | Role["scope_kind"];

const tabs: [ScopeFilter, MessageKey, MessageKey | null][] = [
  ["all", "admin.rolesAll", null],
  ["platform", "admin.platformRoles", "admin.platformRolesHint"],
  ["organisation", "admin.organisationRoles", "admin.organisationRolesHint"],
];

/** All / Platform / Organisation, each with its count. */
export function ScopeTabs({
  roles,
  value,
  onChange,
}: {
  roles: Role[];
  value: ScopeFilter;
  onChange: (next: ScopeFilter) => void;
}) {
  const { translate } = useMessages();
  return (
    <div
      role="group"
      className="inline-flex rounded-lg border border-admin-border bg-admin-page p-1"
    >
      {tabs.map(([key, label, hint]) => {
        const count =
          key === "all" ? roles.length : roles.filter((r) => r.scope_kind === key).length;
        const active = value === key;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={active}
            title={hint ? translate(hint) : undefined}
            className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md px-3 text-caption font-semibold transition-colors md:min-h-8 ${active ? "bg-admin-surface text-admin-ink shadow-card" : "text-admin-soft hover:text-admin-ink"}`}
            onClick={() => onChange(key)}
          >
            {translate(label)}
            <span className="text-micro text-admin-faint tabular-nums">{count}</span>
          </button>
        );
      })}
    </div>
  );
}
