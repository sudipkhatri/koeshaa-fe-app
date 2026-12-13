"use client";

/**
 * The one segmented toggle for table filters (one choice at a time), e.g.
 * All / Platform / Organisation. Every screen uses this; do not hand-roll another.
 */
export function FilterPills<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string; count?: number; hint?: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex flex-wrap rounded-lg border border-admin-border bg-admin-page p-1"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            title={option.hint}
            onClick={() => onChange(option.value)}
            className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md px-3 text-caption font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-primary md:min-h-8 ${selected ? "bg-admin-surface text-admin-ink shadow-menu" : "text-admin-soft hover:text-admin-ink"}`}
          >
            {option.label}
            {option.count === undefined ? null : (
              <span className="text-micro text-admin-faint tabular-nums">{option.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
