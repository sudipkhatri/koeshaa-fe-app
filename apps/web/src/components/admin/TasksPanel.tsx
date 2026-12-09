"use client";

import { useState } from "react";

import { useBackgroundTasks, type TaskKind, type TaskStatus } from "@/lib/background-tasks";
import { timeAgo } from "@/lib/format";
import { useMessages } from "@/lib/locale";

import { AdminIcon, type AdminIconName } from "./AdminIcon";
import { HeaderPanel, PanelTabs } from "./HeaderPanel";

const kindIcon: Record<TaskKind, [AdminIconName, string]> = {
  upload: ["upload", "text-primary"],
  delete: ["trash", "text-admin-danger"],
  move: ["arrowRight", "text-on-sky-tint"],
  export: ["arrowDown", "text-reward"],
  bulk: ["check", "text-primary"],
};
const statusTone: Record<TaskStatus, string> = {
  running: "text-on-sky-tint",
  finished: "text-on-success-tint",
  failed: "text-admin-danger",
};

type Filter = "all" | "running" | "finished";

/** Top-bar panel listing work running in this browser: uploads, bulk changes and exports. */
export function TasksPanel() {
  const { locale, translate } = useMessages();
  const tasks = useBackgroundTasks((s) => s.tasks);
  const dismiss = useBackgroundTasks((s) => s.dismiss);
  const clearFinished = useBackgroundTasks((s) => s.clearFinished);
  const [filter, setFilter] = useState<Filter>("all");
  const running = tasks.filter((task) => task.status === "running").length;
  const shown = tasks.filter(
    (task) =>
      filter === "all" ||
      (filter === "running" ? task.status === "running" : task.status !== "running"),
  );

  return (
    <HeaderPanel
      icon="list"
      label={translate("admin.tasks.title")}
      badge={running || undefined}
      title={translate("admin.tasks.title")}
      count={tasks.length}
      action={
        tasks.length > running ? (
          <button
            type="button"
            className="cursor-pointer text-caption font-semibold text-primary hover:underline"
            onClick={clearFinished}
          >
            {translate("admin.tasks.clear")}
          </button>
        ) : null
      }
    >
      <PanelTabs
        value={filter}
        onChange={setFilter}
        tabs={[
          { id: "all", label: translate("admin.tasks.all") },
          { id: "running", label: translate("admin.tasks.running", { count: running }) },
          {
            id: "finished",
            label: translate("admin.tasks.finished", { count: tasks.length - running }),
          },
        ]}
      />
      {shown.length === 0 ? (
        <p className="px-4 py-10 text-center text-caption text-admin-faint">
          {translate("admin.tasks.empty")}
        </p>
      ) : (
        <ul className="flex flex-col gap-2 px-3 pb-3">
          {shown.map((task) => {
            const [icon, tone] = kindIcon[task.kind];
            return (
              <li
                key={task.id}
                className="flex items-start gap-3 rounded-xl border border-admin-rule bg-admin-subtle px-3 py-2.5"
              >
                <AdminIcon name={icon} className={`mt-0.5 size-4.5 shrink-0 ${tone}`} />
                <div className="min-w-0 grow">
                  <p className="flex flex-wrap items-baseline gap-x-2 text-caption">
                    <span className="font-semibold text-admin-ink">{task.label}</span>
                    <span className={`text-micro font-semibold ${statusTone[task.status]}`}>
                      {translate(`admin.tasks.status.${task.status}`)}
                    </span>
                  </p>
                  {task.detail ? (
                    <p className="truncate text-micro text-admin-soft">{task.detail}</p>
                  ) : null}
                  {task.status === "running" && task.total > 0 ? (
                    <div
                      role="progressbar"
                      aria-label={task.label}
                      aria-valuemin={0}
                      aria-valuemax={task.total}
                      aria-valuenow={task.done}
                      className="mt-1.5 h-1 overflow-hidden rounded-full bg-admin-rule"
                    >
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.round((task.done / task.total) * 100)}%` }}
                      />
                    </div>
                  ) : null}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-0.5">
                  <span className="text-micro text-admin-faint tabular-nums">
                    {task.total.toLocaleString(locale === "ne" ? "ne-NP" : "en")}
                  </span>
                  <span className="text-micro text-admin-faint">
                    {timeAgo(task.startedAt, locale)}
                  </span>
                </div>
                {task.status === "running" ? null : (
                  <button
                    type="button"
                    aria-label={translate("admin.tasks.dismiss", { name: task.label })}
                    className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-admin-faint hover:bg-admin-page hover:text-admin-ink"
                    onClick={() => dismiss(task.id)}
                  >
                    <AdminIcon name="close" className="size-3.5" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </HeaderPanel>
  );
}
