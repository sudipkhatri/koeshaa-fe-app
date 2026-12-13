"use client";

import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

const buttonTone = {
  primary: "bg-primary text-on-primary enabled:hover:bg-primary-pressed",
  quiet: "bg-admin-chip text-admin-ink enabled:hover:bg-admin-border",
  danger: "bg-admin-bad-ink text-on-danger-fill enabled:hover:opacity-90",
  dangerQuiet: "bg-admin-bad-tint text-admin-bad-ink enabled:hover:opacity-90",
  reward: "bg-admin-warn-tint text-admin-warn-ink enabled:hover:opacity-90",
} as const;

const buttonSize = {
  sm: "md:h-9 px-3 text-caption",
  icon: "min-w-12 md:size-9 md:min-w-0",
  toolbar: "md:h-10 px-3.5 text-caption",
  compact: "md:h-10 px-3.5 text-caption",
  md: "md:h-10 px-4 text-small",
  lg: "md:h-11 px-5 text-small",
} as const;

const TOOLBAR_TONE = "bg-admin-chip text-admin-ink hover:bg-admin-border";

type Tone = keyof typeof buttonTone;
type Size = keyof typeof buttonSize;

function buttonClass(tone: Tone, size: Size, className: string): string {
  return `inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-square font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-admin-border disabled:text-admin-faint md:min-h-0 ${size === "toolbar" ? TOOLBAR_TONE : buttonTone[tone]} ${buttonSize[size]} ${className}`;
}

export function AdminButton({
  tone = "primary",
  size = "md",
  pending = false,
  disabled,
  type = "button",
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: Tone;
  size?: Size;
  pending?: boolean;
  ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      type={type}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={buttonClass(tone, size, className)}
      {...props}
    >
      {children}
    </button>
  );
}

export function AdminButtonLink({
  href,
  tone = "primary",
  size = "md",
  children,
}: {
  href: string;
  tone?: Tone;
  size?: Size;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={buttonClass(tone, size, "")}>
      {children}
    </Link>
  );
}
