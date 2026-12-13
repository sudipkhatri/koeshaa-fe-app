import { initials } from "@/lib/format";

const tints = [
  "bg-admin-brand-soft text-admin-on-tint",
  "bg-admin-warn-tint text-admin-warn-ink",
  "bg-sky-tint text-on-sky-tint",
  "bg-admin-chip text-admin-quiet",
] as const;

const sizes = {
  sm: "size-8 text-micro",
  md: "size-9 text-caption",
  lg: "size-12 text-small",
} as const;

/** Initials in a soft circle; the tint is picked from the name so a person keeps the same colour. */
export function Avatar({ name, size = "md" }: { name: string; size?: keyof typeof sizes }) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return (
    <span
      aria-hidden="true"
      className={`inline-grid shrink-0 place-items-center rounded-full font-bold ${sizes[size]} ${tints[hash % tints.length]}`}
    >
      {initials(name)}
    </span>
  );
}
