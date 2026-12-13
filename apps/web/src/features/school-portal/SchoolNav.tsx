"use client";

import type { MessageKey } from "@keoshaa/i18n";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { useMessages } from "@/lib/locale";

import { SchoolIcon, type SchoolIconName } from "./SchoolIcons";
import type { SchoolNavHref } from "./school-capabilities";
import { useSchoolCapabilities } from "./use-school-capabilities";
import { useMySchools, type MySchool } from "./school-api";

const MAIN: readonly { href: SchoolNavHref; label: MessageKey; icon: SchoolIconName }[] = [
  { href: "", label: "school.overview", icon: "overview" },
  { href: "/students", label: "school.students", icon: "students" },
  { href: "/import", label: "school.import", icon: "import" },
  { href: "/progress", label: "school.progress", icon: "progress" },
  { href: "/change-requests", label: "school.changeRequests", icon: "requests" },
];

const SCHOOL: readonly { href: SchoolNavHref; label: MessageKey; icon: SchoolIconName }[] = [
  { href: "/people", label: "school.people", icon: "people" },
  { href: "/details", label: "school.details", icon: "details" },
];

function isCurrent(pathname: string, base: string, href: SchoolNavHref): boolean {
  const target = `${base}${href}`;
  if (href === "") return pathname === base || pathname === `${base}/`;
  return pathname === target || pathname.startsWith(`${target}/`);
}

export function SchoolNav({
  organisationId,
  school,
  menuOpen,
  onClose,
}: {
  organisationId: string;
  school: MySchool;
  menuOpen: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname() ?? "";
  const { translate } = useMessages();
  const capabilities = useSchoolCapabilities(organisationId);
  const base = `/school/${organisationId}`;
  useEffect(() => {
    onClose();
  }, [pathname, onClose]);

  const mainItems = MAIN.filter(
    (item) => !capabilities.isReady || capabilities.canOpenNavItem(item.href),
  );
  const schoolItems = SCHOOL.filter(
    (item) => !capabilities.isReady || capabilities.canOpenNavItem(item.href),
  );

  const link = (item: { href: SchoolNavHref; label: MessageKey; icon: SchoolIconName }) => {
    const current = isCurrent(pathname, base, item.href);
    return (
      <Link
        href={`${base}${item.href}`}
        onClick={onClose}
        aria-current={current ? "page" : undefined}
        className={`flex min-h-12 items-center gap-3 rounded-square px-3 text-small font-medium md:min-h-10 ${current ? "bg-primary font-semibold text-on-primary" : "text-admin-ink hover:bg-admin-page"}`}
      >
        <SchoolIcon name={item.icon} className={`size-4.5 ${current ? "" : "text-admin-soft"}`} />
        <span className="min-w-0 flex-1 truncate">{translate(item.label)}</span>
      </Link>
    );
  };

  return (
    <nav
      id="school-sidebar"
      aria-label={translate("school.navigation")}
      className={`${menuOpen ? "flex" : "hidden"} fixed inset-y-0 left-0 z-30 h-dvh w-62 flex-col gap-1 shadow-soft md:inset-y-3 md:left-3 md:h-auto md:rounded-panel bg-admin-surface px-3 py-4 text-admin-ink md:flex`}
    >
      <div className="flex items-center gap-2.25 px-2">
        <span
          aria-hidden="true"
          className="flex size-7.5 shrink-0 items-center justify-center rounded-square bg-primary text-body font-bold text-on-primary"
        >
          K
        </span>
        <span className="min-w-0 flex flex-col">
          <span className="truncate text-small font-bold tracking-tight">{school.name}</span>
          <span className="text-tag text-admin-soft">{translate("school.onKeoshaa")}</span>
        </span>
      </div>
      <ul className="flex min-h-0 flex-col gap-0.5 overflow-y-auto">
        {mainItems.map((item) => (
          <li key={item.href || "overview"}>{link(item)}</li>
        ))}
        {schoolItems.length > 0 ? (
          <li className="mt-3.5 px-2.5 text-tag font-semibold tracking-widest text-admin-faint uppercase">
            {translate("school.thisSchool")}
          </li>
        ) : null}
        {schoolItems.map((item) => (
          <li key={item.href}>{link(item)}</li>
        ))}
      </ul>
    </nav>
  );
}

export function useMembership(organisationId: string): MySchool | null | undefined {
  const mine = useMySchools();
  if (!mine.data) return undefined;
  return mine.data.find((school) => school.organisation_id === organisationId) ?? null;
}
