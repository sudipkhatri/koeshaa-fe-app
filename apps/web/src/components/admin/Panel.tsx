import type { ReactNode } from "react";

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={`min-w-0 overflow-hidden rounded-xl border border-admin-border bg-admin-surface ${className}`}
    >
      {children}
    </section>
  );
}
