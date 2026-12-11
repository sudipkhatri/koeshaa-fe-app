"use client";

import type { components } from "@keoshaa/api-client";
import { useState } from "react";

import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { useRestoreStream, useRetireStream, useStreams } from "./curriculum-api";
import { formatDay } from "@/lib/format";
import { QueryGate } from "@/components/admin/QueryGate";
import { StreamForm } from "./StreamForm";

type Stream = components["schemas"]["StreamRead"];

export function StreamsPanel({
  includeRetired,
  onIncludeRetiredChange,
}: {
  includeRetired: boolean;
  onIncludeRetiredChange: (next: boolean) => void;
}) {
  const { translate } = useMessages();
  const streams = useStreams(includeRetired);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const list = streams.data ?? [];
  const editing = list.find((stream) => stream.id === editingId);

  return (
    <section className="flex w-full min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <label className="mr-auto inline-flex min-h-12 cursor-pointer items-center gap-2 md:min-h-0">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={includeRetired}
            onChange={(event) => onIncludeRetiredChange(event.target.checked)}
          />
          <span className="text-caption">{translate("admin.showRetired")}</span>
        </label>
        <AdminButton
          tone="primary"
          aria-expanded={adding}
          onClick={() => {
            setAdding((open) => !open);
            setEditingId(null);
          }}
        >
          <AdminIcon name="plus" className="size-4" />
          {translate("admin.addStream")}
        </AdminButton>
      </div>
      {adding ? <StreamForm onDone={() => setAdding(false)} /> : null}
      {editing ? (
        <StreamForm key={editing.id} stream={editing} onDone={() => setEditingId(null)} />
      ) : null}
      <QueryGate
        query={streams}
        isEmpty={list.length === 0}
        emptyTitle="admin.emptyStreams"
        emptyMessage="admin.emptyStreamsBody"
      >
        <ul className="overflow-hidden rounded-2xl bg-admin-surface shadow-soft">
          {list.map((stream) => (
            <StreamRow
              key={stream.id}
              stream={stream}
              onEdit={() => {
                setEditingId(stream.id);
                setAdding(false);
              }}
            />
          ))}
        </ul>
      </QueryGate>
      <p className="text-caption text-admin-soft">{translate("admin.streamCodeFixed")}</p>
    </section>
  );
}

function StreamRow({ stream, onEdit }: { stream: Stream; onEdit: () => void }) {
  const { locale, translate } = useMessages();
  const retire = useRetireStream();
  const restore = useRestoreStream();
  const [failure, setFailure] = useState<string | null>(null);
  const retired = Boolean(stream.retired_at);
  const pending = retire.isPending || restore.isPending;

  async function onToggle() {
    setFailure(null);
    try {
      if (retired) await restore.mutateAsync(stream.id);
      else await retire.mutateAsync(stream.id);
    } catch (error) {
      setFailure(errorMessage(error, translate, (seconds) => formatRetryTime(seconds, locale)));
    }
  }

  return (
    <li className="flex flex-col gap-2 border-b border-admin-rule px-4.5 py-2.75 last:border-b-0">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="font-semibold">{stream.name}</span>
          {retired && stream.retired_at ? (
            <p className="text-caption text-admin-soft">
              {translate("admin.retiredOn", { date: formatDay(stream.retired_at, locale) })}
            </p>
          ) : null}
        </div>
        <span className="text-caption text-admin-soft">{stream.code}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <AdminButton tone="quiet" size="sm" onClick={onEdit}>
          {translate("admin.edit")}
        </AdminButton>
        <AdminButton tone="quiet" size="sm" pending={pending} onClick={() => void onToggle()}>
          {translate(retired ? "admin.bringBack" : "admin.retire")}
        </AdminButton>
      </div>
      {failure ? (
        <p role="alert" className="text-caption text-admin-danger">
          {failure}
        </p>
      ) : null}
    </li>
  );
}
