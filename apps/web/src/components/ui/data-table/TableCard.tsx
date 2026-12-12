"use client";

import { createContext, useContext, type ReactNode } from "react";

const InTableCard = createContext(false);

/** True inside a TableCard: the toolbar, table and empty states drop their own card. */
export function useInTableCard(): boolean {
  return useContext(InTableCard);
}

/** One white card holding a table's toolbar and whatever the query shows (rows, empty, error). */
export function TableCard({ children }: { children: ReactNode }) {
  return (
    <InTableCard.Provider value>
      <section className="flex min-h-80 min-w-0 shrink flex-col overflow-hidden rounded-2xl bg-admin-surface shadow-soft">
        {children}
      </section>
    </InTableCard.Provider>
  );
}
