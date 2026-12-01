type SortDirection = "none" | "ascending" | "descending";

export function SortIcon({ sort }: { sort: SortDirection }) {
  const active = sort !== "none";
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.7 : 1.4}
      className={`size-3 shrink-0 motion-safe:transition-colors motion-safe:duration-150 ${active ? "text-primary" : "text-admin-hint"}`}
    >
      <path
        d={
          sort === "ascending"
            ? "M6 9.6V2.4M3.2 5.2 6 2.4l2.8 2.8"
            : sort === "descending"
              ? "M6 2.4v7.2M3.2 6.8 6 9.6l2.8-2.8"
              : "M3.5 4.8 6 2.3l2.5 2.5M3.5 7.2 6 9.7l2.5-2.5"
        }
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
