"use client";

import type { MessageKey } from "@keoshaa/i18n";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { useMessages } from "@/lib/locale";

import { SchoolIcon, type SchoolIconName } from "./SchoolIcons";
import { ApiTag } from "./school-ui";
import { useMySchools, type MySchool } from "./school-api";

type NavHref = "" | "/students" | "/import" | "/progress" | "/people" | "/details" | "/drive";

const MAIN: readonly { href: NavHref; label: MessageKey; icon: SchoolIconName; count?: boolean }[] =
  [
    { href: "", label: "school.overview", icon: "overview" },
    { href: "/students", label: "school.students", icon: "students", count: true },
    { href: "/import", label: "school.import", icon: "import" },
    { href: "/progress", label: "school.progress", icon: "progress" },
  ];

const SCHOOL: readonly { href: NavHref; label: MessageKey; icon: SchoolIconName }[] = [
  { href: "/people", label: "school.people", icon: "people" },
  { href: "/details", label: "school.details", icon: "details" },
  { href: "/drive", label: "school.drive", icon: "drive" },
];

function isCurrent(pathname: string, base: string, href: NavHref): boolean {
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
  const base = `/school/${organisationId}`;
  useEffect(() => {
    onClose();
  }, [pathname, onClose]);

  const link = (item: {
    href: NavHref;
    label: MessageKey;
    icon: SchoolIconName;
    count?: boolean;
  }) => {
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
        {item.count ? (
          <span className="flex items-center gap-1 text-caption text-admin-soft tabular-nums">
            —
            <ApiTag />
          </span>
        ) : null}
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
        {MAIN.map((item) => (
          <li key={item.href || "overview"}>{link(item)}</li>
        ))}
        <li className="mt-3.5 px-2.5 text-tag font-semibold tracking-widest text-admin-faint uppercase">
          {translate("school.thisSchool")}
        </li>
        {SCHOOL.map((item) => (
          <li key={item.href}>{link(item)}</li>
        ))}
      </ul>
    </nav>
  );
}

/** Used only to satisfy unused import when organisationId-only routes need membership. */
export function useMembership(organisationId: string): MySchool | null | undefined {
  const mine = useMySchools();
  if (!mine.data) return undefined;
  return mine.data.find((school) => school.organisation_id === organisationId) ?? null;
}
