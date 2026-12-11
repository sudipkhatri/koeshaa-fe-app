"use client";

import type { ReactNode } from "react";

import { useMessages } from "@/lib/locale";

import packageJson from "../../../package.json";

/** The footer bar at the bottom of every console page; a page may add something on the right. */
export function AppFooter({ children }: { children?: ReactNode }) {
  const { translate } = useMessages();
  return (
    <footer className="flex w-full shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 pt-3 pb-4 sm:px-6">
      <p className="text-micro text-admin-faint">
        {translate("app.copyright", {
          year: new Date().getFullYear(),
          version: packageJson.version,
        })}
      </p>
      {children}
    </footer>
  );
}
