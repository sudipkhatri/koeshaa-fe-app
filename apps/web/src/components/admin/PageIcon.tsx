import { AdminIcon, type AdminIconName } from "./AdminIcon";

/** The icon tile at the start of a page header. */
export function PageIcon({ name }: { name: AdminIconName }) {
  return (
    <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-admin-border bg-admin-subtle text-admin-quiet">
      <AdminIcon name={name} className="size-5.5" />
    </span>
  );
}
