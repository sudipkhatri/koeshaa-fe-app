"use client";

/** A segmented row of filter pills (one choice at a time), from the design's toolbar. */
export function FilterPills<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap gap-1 rounded-full bg-admin-chip p-1"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={`inline-flex min-h-11 cursor-pointer items-center rounded-full px-3.5 text-caption font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-primary md:min-h-8 ${selected ? "bg-admin-surface text-admin-ink shadow-soft" : "text-admin-soft hover:text-admin-ink"}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
