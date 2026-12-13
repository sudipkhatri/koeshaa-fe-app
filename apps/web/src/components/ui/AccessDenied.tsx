import { ButtonLink } from "./Button";

/** Access-denied state for a whole page or a panel. */
export function AccessDenied({
  title,
  message,
  actionHref,
  actionLabel,
  level = "panel",
}: {
  title: string;
  message: string;
  actionHref?: string;
  actionLabel?: string;
  level?: "page" | "panel";
}) {
  const Heading = level === "page" ? "h1" : "h2";
  const body = (
    <section className="flex w-full max-w-md flex-col items-center gap-4 text-center">
      <span
        aria-hidden="true"
        className="flex size-12 items-center justify-center rounded-full bg-surface-muted text-text"
      >
        <LockMark />
      </span>
      <div className="flex flex-col gap-2">
        <Heading
          className={level === "page" ? "text-greeting font-semibold" : "text-body font-semibold"}
        >
          {title}
        </Heading>
        <p className="text-text-muted">{message}</p>
      </div>
      {actionHref && actionLabel ? (
        <ButtonLink href={actionHref} tone="quiet">
          {actionLabel}
        </ButtonLink>
      ) : null}
    </section>
  );
  if (level === "page") {
    return (
      <main className="flex w-full grow flex-col items-center justify-center px-4 py-16 sm:px-7">
        {body}
      </main>
    );
  }
  return <div className="flex justify-center px-4 py-8">{body}</div>;
}

function LockMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      className="size-6"
    >
      <rect x="4.5" y="9" width="11" height="7.5" rx="1.5" />
      <path d="M7 9V6.8a3 3 0 0 1 6 0V9" />
    </svg>
  );
}
