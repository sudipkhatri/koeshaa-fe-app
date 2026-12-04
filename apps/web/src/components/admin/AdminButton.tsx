"use client";

import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

const buttonTone = {
  primary: "bg-primary text-on-primary enabled:hover:bg-primary-pressed",
  quiet: "border border-admin-border bg-admin-surface text-admin-ink enabled:hover:bg-admin-page",
  danger: "bg-danger-fill text-on-danger-fill enabled:hover:opacity-90",
  dangerQuiet: "border border-admin-danger-line bg-admin-danger-soft text-admin-danger",
  reward: "border border-reward bg-reward-tint text-on-reward-tint",
} as const;

const buttonSize = {
  sm: "md:h-8 px-3 text-caption",
  md: "md:h-9 px-4",
  lg: "md:h-10 px-4.5",
} as const;

type Tone = keyof typeof buttonTone;
type Size = keyof typeof buttonSize;

function buttonClass(tone: Tone, size: Size, className: string): string {
  return `inline-flex min-h-12 cursor-pointer items-center justify-center gap-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-45 md:min-h-0 ${buttonTone[tone]} ${buttonSize[size]} ${className}`;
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
