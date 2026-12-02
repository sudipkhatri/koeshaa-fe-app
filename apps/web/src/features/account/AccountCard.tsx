import type { ReactNode } from "react";

/** One titled card on an account page. */
export function AccountCard({
  title,
  body,
  action,
  children,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-admin-border bg-admin-surface px-6 py-5">
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex min-w-0 grow flex-col gap-0.5">
          <h2 className="text-body font-semibold">{title}</h2>
          {body ? <p className="text-caption text-admin-soft">{body}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function FormAlert({ message }: { message: string | undefined }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-caption text-admin-danger">
      {message}
    </p>
  );
}
