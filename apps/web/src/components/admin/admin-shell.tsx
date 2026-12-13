"use client";

import { createContext, useContext, type ReactNode } from "react";

export interface AdminShell {
  menuOpen: boolean;
  toggleMenu: () => void;
  collapsed: boolean;
  toggleCollapsed: () => void;
  /** Buttons for the right of the top bar (background tasks, notifications). */
  topBar?: ReactNode;
  /** Translated name of the sidebar group the current page sits in, for the breadcrumb. */
  section?: string;
}

export const AdminShellContext = createContext<AdminShell>({
  menuOpen: false,
  toggleMenu: () => undefined,
  collapsed: false,
  toggleCollapsed: () => undefined,
});

export function useAdminShell(): AdminShell {
  return useContext(AdminShellContext);
}
