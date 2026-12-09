"use client";

import type { ReactNode } from "react";

import { useMessages } from "@/lib/locale";

import packageJson from "../../../package.json";

/** The footer bar at the bottom of every console page; a page may add something on the right. */
export function AppFooter({ children }: { children?: ReactNode }) {
  const { translate } = useMessages();
  return (
    <footer className="sticky bottom-0 z-10 mt-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-admin-border bg-admin-surface/95 px-4 py-2.5 backdrop-blur sm:px-7">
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
