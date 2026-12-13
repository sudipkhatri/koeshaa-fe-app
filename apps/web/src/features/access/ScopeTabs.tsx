"use client";

import type { components } from "@keoshaa/api-client";
import type { MessageKey } from "@keoshaa/i18n";

import { FilterPills } from "@/components/ui/FilterPills";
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
    <FilterPills
      label={translate("admin.scope")}
      value={value}
      onChange={onChange}
      options={tabs.map(([key, label, hint]) => ({
        value: key,
        label: translate(label),
        hint: hint ? translate(hint) : undefined,
        count: key === "all" ? roles.length : roles.filter((r) => r.scope_kind === key).length,
      }))}
    />
  );
}
