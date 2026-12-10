"use client";

import Link, { type LinkProps } from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const toneClass = {
  primary: "bg-primary text-on-primary enabled:hover:bg-primary-pressed",
  quiet: "border border-border bg-surface text-text enabled:hover:bg-surface-muted",
  danger: "bg-danger-fill text-on-danger-fill enabled:hover:opacity-90",
} as const;

type Tone = keyof typeof toneClass;

/** Links are never `:enabled`, so they need their own hover classes. */
const linkHoverClass: Record<Tone, string> = {
  primary: "hover:bg-primary-pressed",
  quiet: "hover:bg-surface-muted",
  danger: "hover:opacity-90",
};

function buttonClassName(tone: Tone, extra: string): string {
  return `inline-flex min-h-12 cursor-pointer items-center justify-center rounded-card px-4 font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 ${toneClass[tone]} ${extra}`;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  pending?: boolean;
  tone?: Tone;
};

export function Button({
  pending = false,
  tone = "primary",
  children,
  disabled,
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={buttonClassName(tone, className)}
      {...props}
    >
      {children}
    </button>
  );
}

/** A link that looks and focuses like `Button`, for actions that navigate. */
export function ButtonLink({
  tone = "primary",
  className = "",
  children,
  ...props
}: LinkProps & { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <Link className={buttonClassName(tone, `${linkHoverClass[tone]} ${className}`)} {...props}>
      {children}
    </Link>
  );
}
