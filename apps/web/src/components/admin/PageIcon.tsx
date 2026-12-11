import { AdminIcon, type AdminIconName } from "./AdminIcon";

/** The icon tile at the start of a page header. */
export function PageIcon({ name }: { name: AdminIconName }) {
  return (
    <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-tile bg-admin-brand-soft text-admin-on-tint">
      <AdminIcon name={name} className="size-5.5" />
    </span>
  );
}
