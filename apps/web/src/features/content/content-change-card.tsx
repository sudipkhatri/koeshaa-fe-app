"use client";

import { NetworkError } from "@keoshaa/core";
import { useState, type ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";

import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { useAdminUser } from "@/features/accounts";
import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { ApiNote } from "@/components/admin/ApiNote";
import { changeKindName, changeStatusMessageKey } from "./content-change-labels";
import {
  changeTone,
  proposedLines,
  useChange,
  useDecideChange,
  useSubmitChange,
  type Change,
} from "./content-changes-api";
import { StatusPill } from "@/components/ui/StatusPill";
import { formatDay } from "@/lib/format";

type FieldLine = { key: string; value: string };

function FieldBlock({
  title,
  lines,
  tone,
  emptyNote,
}: {
  title: string;
  lines: FieldLine[];
  tone: "page" | "success";
  emptyNote?: ReactNode;
}) {
  const box =
    tone === "success"
      ? "rounded-xl bg-success-tint px-3.5 py-3 text-caption text-on-success-tint"
      : "rounded-xl bg-admin-page px-3.5 py-3 text-caption text-admin-soft";
  return (
    <div className="min-w-0 grow basis-70">
      <p className="mb-2 text-micro font-semibold tracking-widest text-admin-soft uppercase">
        {title}
      </p>
      <div className={box}>
        {lines.length === 0 ? (
          <>—{emptyNote ? <div className="mt-2">{emptyNote}</div> : null}</>
        ) : (
          <ul className="flex flex-col gap-2">
            {lines.map((line) => (
              <li key={line.key}>
                <span className="text-admin-soft">{line.key}: </span>
                <span className="text-caption">{line.value}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function SeeItPanel({ detail }: { detail: UseQueryResult<Change> }) {
  const { translate } = useMessages();
  if (detail.isPending) {
    return <p className="text-caption text-admin-soft">{translate("ui.loading")}</p>;
  }
  if (detail.error) {
    const message =
      detail.error instanceof NetworkError
        ? translate("state.offlineMessage")
        : translate("state.errorMessage");
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-caption text-admin-danger">{message}</p>
        <AdminButton tone="quiet" size="sm" onClick={() => void detail.refetch()}>
          {translate("ui.retry")}
        </AdminButton>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-4">
      <FieldBlock
        title={translate("admin.now")}
        lines={detail.data.current ? proposedLines(detail.data.current) : []}
        tone="page"
      />
      <FieldBlock
        title={translate("admin.proposed")}
        lines={proposedLines(detail.data.proposed)}
        tone="success"
      />
    </div>
  );
}

export function ChangeCard({ change }: { change: Change }) {
  const { locale, translate } = useMessages();
  const author = useAdminUser(change.author_id);
  const decide = useDecideChange();
  const submit = useSubmitChange();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const [seeing, setSeeing] = useState(false);
  const detail = useChange(change.id, seeing);
  const status = change.status.toLowerCase();
  const waiting = status === "in_review";
  const draft = status === "draft";
  const approved = status === "approved";
  const kindName = changeKindName(change.entity_type, translate);
  const listProposed = proposedLines(change.proposed);
  const listCurrent = change.current ? proposedLines(change.current) : [];
  const statusKey = changeStatusMessageKey(change.status);

  async function decideChange(decision: "approved" | "rejected") {
    setError("");
    setOffline(false);
    try {
      await decide.mutateAsync({
        changeId: change.id,
        decision,
        notes: decision === "rejected" ? note.trim() || null : null,
      });
      setRejecting(false);
      setNote("");
    } catch (failure) {
      setOffline(failure instanceof NetworkError);
      setError(errorMessage(failure, translate, (seconds) => formatRetryTime(seconds, locale)));
    }
  }

  async function submitDraft() {
    setError("");
    setOffline(false);
    try {
      await submit.mutateAsync(change.id);
    } catch (failure) {
      setOffline(failure instanceof NetworkError);
      setError(errorMessage(failure, translate, (seconds) => formatRetryTime(seconds, locale)));
    }
  }

  return (
    <article className="overflow-hidden rounded-xl border border-admin-border bg-admin-surface">
      <div className="flex flex-wrap items-center gap-2.5 px-5 py-3.5">
        <span className="min-w-0 grow">
          <h2 className="text-body font-semibold">
            {`${kindName} · ${change.entity_id.slice(-8)}`}
          </h2>
          <span className="mt-0.75 block text-caption text-admin-soft">
            {`${author.data?.name ?? "—"} · ${formatDay(change.created_at, locale)}`}
          </span>
        </span>
        <StatusPill tone={changeTone(change.status)}>
          {statusKey ? translate(statusKey) : change.status}
        </StatusPill>
        {draft ? (
          <AdminButton
            size="sm"
            pending={submit.isPending}
            disabled={submit.isPending}
            onClick={() => void submitDraft()}
          >
            {translate(offline ? "common.noConnection" : "admin.submitChange")}
          </AdminButton>
        ) : null}
        {approved ? (
          <AdminButton
            tone="quiet"
            size="sm"
            pending={seeing && detail.isFetching}
            aria-expanded={seeing}
            onClick={() => setSeeing((open) => !open)}
          >
            {translate(seeing ? "admin.hideIt" : "admin.seeIt")}
          </AdminButton>
        ) : null}
      </div>

      {draft && error ? (
        <p
          role="alert"
          className="border-t border-admin-rule px-5 py-3 text-caption text-admin-danger"
        >
          {error}
        </p>
      ) : null}

      {waiting ? (
        <>
          <div className="flex flex-wrap gap-4 px-5 py-4.5">
            <FieldBlock
              title={translate("admin.now")}
              lines={listCurrent}
              tone="page"
              emptyNote={<ApiNote what={translate("admin.nowMissing")} />}
            />
            <FieldBlock title={translate("admin.proposed")} lines={listProposed} tone="success" />
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-admin-rule bg-admin-page px-5 py-3.5">
            <p className="min-w-0 grow text-caption text-admin-soft">
              {translate("admin.approveWrites")}
            </p>
            {rejecting ? (
              <>
                <AdminTextInput
                  label={translate("admin.rejectNote")}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
                <AdminButton
                  tone="quiet"
                  disabled={decide.isPending}
                  onClick={() => setRejecting(false)}
                >
                  {translate("admin.cancel")}
                </AdminButton>
                <AdminButton
                  tone="danger"
                  pending={decide.isPending}
                  disabled={decide.isPending}
                  onClick={() => void decideChange("rejected")}
                >
                  {translate(offline ? "common.noConnection" : "admin.reject")}
                </AdminButton>
              </>
            ) : (
              <>
                <AdminButton
                  tone="dangerQuiet"
                  disabled={decide.isPending}
                  onClick={() => setRejecting(true)}
                >
                  {translate("admin.reject")}
                </AdminButton>
                <AdminButton
                  pending={decide.isPending}
                  disabled={decide.isPending}
                  onClick={() => void decideChange("approved")}
                >
                  {translate(offline ? "common.noConnection" : "admin.approve")}
                </AdminButton>
              </>
            )}
            {error ? <p className="w-full text-caption text-admin-danger">{error}</p> : null}
          </div>
        </>
      ) : change.notes ? (
        <div className="border-t border-admin-rule bg-admin-page px-5 py-3">
          <p className="text-caption text-admin-soft">{change.notes}</p>
        </div>
      ) : null}

      {seeing ? (
        <div className="border-t border-admin-rule px-5 py-4.5">
          <SeeItPanel detail={detail} />
        </div>
      ) : null}
    </article>
  );
}
