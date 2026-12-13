import type { ReactNode } from "react";

import { Button } from "./Button";

/**
 * A whole-page message (error, not found, no access) centred in the space the layout leaves.
 * The parent must be a flex column so the page can grow to fill it. Pass `role="alert"` only for
 * failures that should be announced.
 */
export function PageState({
  title,
  message,
  retryLabel,
  onRetry,
  action,
  role,
}: {
  title: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
  action?: ReactNode;
  role?: "alert";
}) {
  return (
    <main className="flex w-full grow flex-col items-center justify-center px-4 py-16 sm:px-7">
      <section role={role} className="flex max-w-md flex-col items-center gap-4 text-center">
        <h1 className="text-greeting font-semibold">{title}</h1>
        <p className="text-text-muted">{message}</p>
        {onRetry && retryLabel ? <Button onClick={onRetry}>{retryLabel}</Button> : action}
      </section>
    </main>
  );
}
