"use client";

import { useToasts, type ToastVariant } from "@/lib/toast";
import { useMessages } from "@/lib/locale";

import { AdminIcon, type AdminIconName } from "./AdminIcon";

const look: Record<ToastVariant, { icon: AdminIconName; tone: string }> = {
  success: { icon: "check", tone: "text-on-success-tint bg-success-tint" },
  error: { icon: "alert", tone: "text-on-danger-tint bg-danger-tint" },
  info: { icon: "info", tone: "text-on-sky-tint bg-sky-tint" },
  warning: { icon: "alert", tone: "text-on-reward-tint bg-reward-tint" },
};

/** One toast: icon, variant, title and description, with a close button. */
export function Toast({
  icon,
  variant,
  title,
  description,
  onClose,
}: {
  icon?: AdminIconName;
  variant: ToastVariant;
  title: string;
  description?: string;
  onClose?: () => void;
}) {
  const { translate } = useMessages();
  const style = look[variant];
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className="flex w-80 items-center gap-3.5 rounded-2xl border border-admin-border bg-admin-surface py-3 pr-3 pl-3.5 shadow-menu sm:w-96"
    >
      <span
        className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full ${style.tone}`}
      >
        <AdminIcon name={icon ?? style.icon} className="size-4" />
      </span>
      <div className="min-w-0 grow">
        <p className="text-small font-semibold text-admin-ink">{title}</p>
        {description ? <p className="text-caption text-admin-soft">{description}</p> : null}
      </div>
      {onClose ? (
        <button
          type="button"
          aria-label={translate("admin.closePanel")}
          className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-admin-ink hover:bg-admin-page"
          onClick={onClose}
        >
          <AdminIcon name="close" className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

/** Renders queued toasts in the top-right corner, under the top bar; mount once per app. */
export function Toaster() {
  const toasts = useToasts((s) => s.toasts);
  const dismiss = useToasts((s) => s.dismiss);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-16 right-4 z-50 flex flex-col items-end gap-2"
    >
      {toasts.map((item) => (
        <div key={item.id} className="pointer-events-auto">
          <Toast
            variant={item.variant}
            title={item.title}
            description={item.description}
            onClose={() => dismiss(item.id)}
          />
        </div>
      ))}
    </div>
  );
}
