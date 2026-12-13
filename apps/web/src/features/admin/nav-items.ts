import type { MessageKey } from "@keoshaa/i18n";

import type { AdminIconName } from "@/components/admin/AdminIcon";

export type AdminHref =
  | "/admin"
  | "/admin/accounts"
  | "/admin/roles"
  | "/admin/curriculum"
  | "/admin/curriculum/grades"
  | "/admin/curriculum/streams"
  | "/admin/subjects"
  | "/admin/pools"
  | "/admin/content"
  | "/admin/releases"
  | "/admin/change-requests"
  | "/admin/school-leads"
  | "/admin/organisations"
  | "/admin/settings"
  | "/admin/webhooks"
  | "/admin/deliveries"
  | "/admin/site-pages"
  | "/admin/drive";

export interface NavItem {
  href: AdminHref;
  label: MessageKey;
  icon: AdminIconName;
  children?: readonly { href: AdminHref; label: MessageKey }[];
}

export const OVERVIEW: NavItem = { href: "/admin", label: "admin.overview", icon: "overview" };

export const NAV_GROUPS: readonly { label: MessageKey; items: readonly NavItem[] }[] = [
  {
    label: "admin.groupPeople",
    items: [
      { href: "/admin/accounts", label: "admin.accounts", icon: "accounts" },
      { href: "/admin/roles", label: "admin.roles", icon: "roles" },
    ],
  },
  {
    label: "admin.groupLearning",
    items: [
      {
        href: "/admin/curriculum",
        label: "admin.curriculum",
        icon: "curriculum",
        children: [
          { href: "/admin/curriculum", label: "admin.academicYears" },
          { href: "/admin/curriculum/grades", label: "admin.gradeLevels" },
          { href: "/admin/curriculum/streams", label: "admin.streams" },
          { href: "/admin/subjects", label: "admin.subjects" },
          { href: "/admin/pools", label: "admin.subjectPools" },
        ],
      },
      { href: "/admin/content", label: "admin.content", icon: "content" },
      { href: "/admin/releases", label: "admin.releases", icon: "releases" },
    ],
  },
  {
    label: "admin.groupStudents",
    items: [{ href: "/admin/change-requests", label: "admin.changeRequests", icon: "requests" }],
  },
  {
    label: "admin.groupSchools",
    items: [
      { href: "/admin/school-leads", label: "admin.leads", icon: "leads" },
      { href: "/admin/organisations", label: "admin.organisations", icon: "schools" },
    ],
  },
  {
    label: "admin.groupSystem",
    items: [
      { href: "/admin/settings", label: "admin.settings", icon: "settings" },
      { href: "/admin/webhooks", label: "admin.webhooks", icon: "webhooks" },
      { href: "/admin/deliveries", label: "admin.deliveries", icon: "deliveries" },
      { href: "/admin/site-pages", label: "admin.sitePages", icon: "sitePages" },
      { href: "/admin/drive", label: "admin.drive", icon: "drive" },
    ],
  },
];

export function isCurrent(pathname: string, href: AdminHref): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** A parent is current when any of its sub-items is; a sub-item sharing the parent's address matches only exactly. */
export function isItemCurrent(pathname: string, item: NavItem): boolean {
  if (!item.children) return isCurrent(pathname, item.href);
  return item.children.some((child) => isChildCurrent(pathname, item, child.href));
}

export function isChildCurrent(pathname: string, parent: NavItem, href: AdminHref): boolean {
  return href === parent.href ? pathname === href : isCurrent(pathname, href);
}

/** The sidebar group a page sits in, for the top bar's breadcrumb. */
export function navGroupFor(pathname: string): MessageKey | undefined {
  for (const group of NAV_GROUPS) {
    const item = group.items.find((entry) => isItemCurrent(pathname, entry));
    if (item) return item.children ? item.label : group.label;
  }
  return undefined;
}
