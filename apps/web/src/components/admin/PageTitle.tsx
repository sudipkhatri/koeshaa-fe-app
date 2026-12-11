import type { ReactNode } from "react";

import type { AdminIconName } from "./AdminIcon";
import { PageIcon } from "./PageIcon";

/** A page's icon tile, title and one-line description. `leading` replaces the icon (e.g. an avatar). */
export function PageTitle({
  icon,
  leading,
  title,
  description,
}: {
  icon?: AdminIconName;
  leading?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 grow items-center gap-4">
      {leading ?? (icon ? <PageIcon name={icon} /> : null)}
      <div className="min-w-0">
        <h1 className="truncate text-greeting font-bold tracking-tight">{title}</h1>
        {description ? (
          <div className="mt-0.5 truncate text-small text-admin-soft">{description}</div>
        ) : null}
      </div>
    </div>
  );
}
