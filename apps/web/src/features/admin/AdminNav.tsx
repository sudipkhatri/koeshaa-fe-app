"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useState, useEffect } from "react";

import { useMessages } from "@/lib/locale";

import { AdminIcon } from "@/components/admin/AdminIcon";
import { useAdminShell } from "@/components/admin/admin-shell";
import { useAdminCapabilities } from "./use-admin-capabilities";
import { useNavBadges, type BadgeTone, type NavBadge } from "./nav-counts";
import { isChildCurrent, isItemCurrent, NAV_GROUPS, OVERVIEW, type NavItem } from "./nav-items";

const badgeTone: Record<BadgeTone, string> = {
  primary: "bg-primary text-on-primary",
  danger: "bg-admin-bad-tint text-admin-bad-ink",
  reward: "bg-admin-warn-tint text-admin-warn-ink",
};

export function CurrentAdminNav({ onClose }: { onClose: () => void }) {
  const pathname = usePathname() ?? "";
  useEffect(() => {
    onClose();
  }, [pathname, onClose]);
  return <AdminNav pathname={pathname} onClose={onClose} />;
}

export function AdminNav({ pathname, onClose }: { pathname: string; onClose: () => void }) {
  const { translate } = useMessages();
  const { menuOpen, collapsed, toggleCollapsed } = useAdminShell();
  const capabilities = useAdminCapabilities();
  const badges = useNavBadges(translate);
  const [peek, setPeek] = useState(false);
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const expanded = (item: NavItem) => toggled[item.href] ?? isItemCurrent(pathname, item);
  const rail = collapsed && !menuOpen && !peek;
  const width = rail ? "w-62 md:w-18" : "w-62";
  const floating = collapsed && peek && !menuOpen;
  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (capabilities.isSchoolAccount) return capabilities.canOpenNavItem(item.href);
      return (
        !capabilities.isReady ||
        !capabilities.platformGrantsAreKnown ||
        capabilities.canOpenNavItem(item.href)
      );
    }),
  })).filter((group) => group.items.length > 0);
  const link = (item: NavItem) => (
    <NavLink
      item={item}
      label={translate(item.label)}
      current={isItemCurrent(pathname, item)}
      badge={badges(item.href)}
      rail={rail}
      onNavigate={onClose}
      expanded={item.children ? expanded(item) : undefined}
      onToggle={() => setToggled((open) => ({ ...open, [item.href]: !expanded(item) }))}
    />
  );
  return (
    <nav
      id="admin-sidebar"
      aria-label={translate("admin.navigation")}
      onMouseEnter={() => setPeek(true)}
      onMouseLeave={() => setPeek(false)}
      onFocus={() => setPeek(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPeek(false);
      }}
      className={`${menuOpen ? "flex" : "hidden"} fixed inset-y-0 left-0 z-30 h-dvh md:inset-y-3 md:left-3 md:h-auto md:rounded-panel ${width} ${floating ? "shadow-panel" : "shadow-soft"} flex-col transition-all duration-150 bg-admin-surface text-admin-ink md:flex ${rail ? "items-center gap-3.5 px-2 py-4" : "gap-1 px-3 py-4"}`}
    >
      {rail ? (
        <>
          <Brand compact />
          <button
            type="button"
            aria-label={translate("admin.pinMenu")}
            aria-pressed={false}
            onClick={toggleCollapsed}
            className="hidden size-8 cursor-pointer items-center justify-center rounded-square text-admin-quiet hover:bg-admin-page md:flex"
          >
            <AdminIcon name="sidebar" className="size-4.5" strokeWidth={1.8} />
          </button>
        </>
      ) : (
        <div className="flex items-center gap-2.5 px-2 pt-1 pb-3">
          <Brand compact={false} />
          <button
            type="button"
            aria-label={translate(collapsed ? "admin.pinMenu" : "admin.unpinMenu")}
            aria-pressed={!collapsed}
            title={translate(collapsed ? "admin.pinMenu" : "admin.unpinMenu")}
            onClick={toggleCollapsed}
            className="ml-auto hidden size-8 shrink-0 cursor-pointer items-center justify-center rounded-square text-admin-quiet hover:bg-admin-page md:flex"
          >
            <AdminIcon name="sidebar" className="size-4.5" strokeWidth={1.8} />
          </button>
        </div>
      )}
      <ul
        className={`flex min-h-0 flex-col overflow-y-auto ${rail ? "items-center gap-0.5" : "gap-0.5"}`}
      >
        <li>{link(OVERVIEW)}</li>
        {groups.map((group) => (
          <Fragment key={group.label}>
            {rail ? (
              <li aria-hidden="true" className="my-2 h-px w-6.5 shrink-0 bg-admin-rule" />
            ) : (
              <li className="px-3 pt-3.5 pb-1.5 text-tag font-semibold tracking-wider text-admin-faint uppercase">
                {translate(group.label)}
              </li>
            )}
            {group.items.map((item) => (
              <li key={item.href} className={rail ? "relative" : undefined}>
                {link(item)}
                {!rail && item.children && expanded(item) ? (
                  <ul className="mt-1 mb-1.5 flex flex-col gap-0.5 rounded-square bg-admin-page p-1">
                    {item.children.map((child) => {
                      const current = isChildCurrent(pathname, item, child.href);
                      return (
                        <li key={child.href}>
                          <Link
                            href={child.href}
                            aria-current={current ? "page" : undefined}
                            onClick={onClose}
                            className={`flex min-h-11 items-center rounded-lg pr-3 pl-9.5 text-small whitespace-nowrap md:min-h-9 ${current ? "bg-admin-surface font-semibold text-admin-on-tint shadow-soft" : "text-admin-quiet hover:bg-admin-surface hover:text-admin-ink"}`}
                          >
                            {translate(child.label)}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </li>
            ))}
          </Fragment>
        ))}
      </ul>
    </nav>
  );
}

function Brand({ compact }: { compact: boolean }) {
  const { translate } = useMessages();
  return (
    <>
      <span
        aria-hidden="true"
        className="flex size-7.5 shrink-0 items-center justify-center rounded-lg bg-primary text-small font-bold text-on-primary"
      >
        K
      </span>
      <span className={compact ? "sr-only" : "text-button font-bold tracking-tight"}>
        {translate("app.name")}
      </span>
    </>
  );
}

function NavLink({
  item,
  label,
  current,
  badge,
  rail,
  onNavigate,
  expanded,
  onToggle,
}: {
  item: NavItem;
  label: string;
  current: boolean;
  badge: NavBadge | undefined;
  rail: boolean;
  onNavigate: () => void;
  expanded: boolean | undefined;
  onToggle: () => void;
}) {
  const state = current
    ? "bg-primary font-semibold text-on-primary"
    : "text-admin-quiet hover:bg-admin-page hover:text-admin-ink";
  if (rail) {
    return (
      <>
        <Link
          href={item.href}
          title={label}
          aria-label={label}
          aria-current={current ? "page" : undefined}
          onClick={onNavigate}
          className={`flex size-10 items-center justify-center rounded-square ${state}`}
        >
          <AdminIcon name={item.icon} className="size-4.5" />
        </Link>
        {badge ? (
          <span
            className={`absolute top-0.5 right-px h-3.75 min-w-3.75 rounded-full px-0.75 text-center text-badge leading-3.75 font-bold ${badgeTone[badge.tone]}`}
          >
            {badge.text}
          </span>
        ) : null}
      </>
    );
  }
  const rowClass = `flex min-h-11 w-full items-center gap-3 rounded-square px-3 text-small font-medium whitespace-nowrap md:min-h-10 ${state}`;
  if (item.children) {
    return (
      <button
        type="button"
        aria-expanded={expanded}
        onClick={onToggle}
        className={`cursor-pointer ${rowClass}`}
      >
        <AdminIcon name={item.icon} className="size-4.5 shrink-0" />
        {label}
        <AdminIcon
          name="chevronRight"
          className={`ml-auto size-4 opacity-60 motion-safe:transition-transform ${expanded ? "rotate-90" : ""}`}
        />
      </button>
    );
  }
  return (
    <Link
      href={item.href}
      aria-current={current ? "page" : undefined}
      onClick={onNavigate}
      className={rowClass}
    >
      <AdminIcon name={item.icon} className="size-4.5 shrink-0" />
      {label}
      {badge ? (
        <span
          className={`ml-auto inline-flex h-5 items-center rounded-full px-2 text-tag font-semibold ${badgeTone[badge.tone]}`}
        >
          {badge.text}
        </span>
      ) : null}
    </Link>
  );
}
