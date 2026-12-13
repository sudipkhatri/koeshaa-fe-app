"use client";

import { useState } from "react";

import { AdminIcon } from "@/components/admin/AdminIcon";
import { Modal } from "@/components/admin/Modal";
import { useMessages } from "@/lib/locale";

import type { WidgetOption } from "./use-dashboard-layout";

/** "Manage widgets": every widget of a dashboard, each turned on or off from its detail pane. */
export function WidgetsMenu<Id extends string>({
  widgets,
  hidden,
  onToggle,
  onReset,
}: {
  widgets: readonly WidgetOption<Id>[];
  hidden: ReadonlySet<Id>;
  onToggle: (id: Id, visible: boolean) => void;
  onReset?: () => void;
}) {
  const { translate } = useMessages();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-square bg-admin-chip px-3.5 text-caption font-semibold text-admin-ink hover:bg-admin-border"
        onClick={() => setOpen(true)}
      >
        <AdminIcon name="columns" className="size-4" />
        {translate("admin.widgets")}
      </button>
      {open ? (
        <Modal
          wide
          icon={<AdminIcon name="columns" className="size-5 text-admin-soft" />}
          title={translate("admin.widgets")}
          closeLabel={translate("admin.closePanel")}
          onClose={() => setOpen(false)}
        >
          <WidgetsBrowser
            widgets={widgets}
            hidden={hidden}
            onToggle={onToggle}
            onReset={
              onReset
                ? () => {
                    onReset();
                    setOpen(false);
                  }
                : undefined
            }
          />
        </Modal>
      ) : null}
    </>
  );
}

function WidgetsBrowser<Id extends string>({
  widgets,
  hidden,
  onToggle,
  onReset,
}: {
  widgets: readonly WidgetOption<Id>[];
  hidden: ReadonlySet<Id>;
  onToggle: (id: Id, visible: boolean) => void;
  onReset?: () => void;
}) {
  const { translate } = useMessages();
  const [selectedId, setSelectedId] = useState<Id | undefined>(widgets[0]?.id);
  const selected = widgets.find((widget) => widget.id === selectedId) ?? widgets[0];

  return (
    <div className="flex min-h-96 flex-col sm:flex-row">
      <div className="flex shrink-0 flex-col border-b border-admin-rule p-2 sm:w-60 sm:border-r sm:border-b-0">
        <ul aria-label={translate("admin.widgets")} className="flex flex-col gap-0.5">
          {widgets.map((widget) => {
            const on = !hidden.has(widget.id);
            const current = widget.id === selected?.id;
            return (
              <li key={widget.id}>
                <button
                  type="button"
                  aria-current={current ? "true" : undefined}
                  className={`flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-small ${current ? "bg-admin-subtle font-semibold text-admin-ink" : "text-admin-soft hover:bg-admin-subtle hover:text-admin-ink"}`}
                  onClick={() => setSelectedId(widget.id)}
                >
                  <span className="grid size-4 shrink-0 place-items-center text-primary">
                    {on ? <AdminIcon name="check" className="size-4" /> : null}
                  </span>
                  <span className="grow">{translate(widget.label)}</span>
                  <span className="sr-only">
                    {", "}
                    {translate(on ? "admin.widgetEnabled" : "admin.widgetDisabled")}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {onReset ? (
          <button
            type="button"
            className="mt-auto flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-small font-semibold text-admin-ink hover:bg-admin-subtle"
            onClick={onReset}
          >
            <AdminIcon name="restore" className="size-4" />
            {translate("admin.resetLayout")}
          </button>
        ) : null}
      </div>
      {selected ? (
        <WidgetDetail
          widget={selected}
          on={!hidden.has(selected.id)}
          onToggle={(visible) => onToggle(selected.id, visible)}
        />
      ) : null}
    </div>
  );
}

function WidgetDetail<Id extends string>({
  widget,
  on,
  onToggle,
}: {
  widget: WidgetOption<Id>;
  on: boolean;
  onToggle: (visible: boolean) => void;
}) {
  const { translate } = useMessages();
  const name = translate(widget.label);
  return (
    <section aria-label={name} className="flex grow flex-col gap-5 p-6">
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-admin-chip text-admin-ink">
          <AdminIcon name={widget.icon} className="size-6" />
        </span>
        <div className="flex min-w-0 grow flex-col gap-1">
          <h3 className="text-section font-bold text-admin-ink">{name}</h3>
          <p className="text-small text-admin-soft">{translate(widget.description)}</p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-caption font-semibold ${on ? "bg-primary-tint text-on-primary-tint" : "bg-admin-chip text-admin-soft"}`}
        >
          {translate(on ? "admin.widgetEnabled" : "admin.widgetDisabled")}
        </span>
      </div>
      <div>
        <button
          type="button"
          className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3.5 text-small font-semibold ${on ? "border-admin-border text-admin-bad-ink hover:bg-admin-bad-tint" : "border-primary bg-primary text-on-primary hover:bg-primary-pressed"}`}
          onClick={() => onToggle(!on)}
        >
          <AdminIcon name={on ? "close" : "plus"} className="size-4" />
          {translate(on ? "admin.disableWidget" : "admin.enableWidget")}
        </button>
      </div>
    </section>
  );
}
