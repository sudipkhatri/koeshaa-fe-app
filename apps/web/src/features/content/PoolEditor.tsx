"use client";

import { useState } from "react";
import { ChoiceField } from "@/components/ui/ChoiceField";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";
import { AdminButton } from "@/components/admin/AdminButton";
import { StatusPill } from "@/components/ui/StatusPill";
import { formatDay } from "@/lib/format";
import {
  poolChange,
  useDeletePoolDraft,
  usePublishPool,
  usePutPoolItem,
  useRemovePoolItem,
  useUpdatePoolDraft,
  type PoolVersion,
} from "./pool-api";
import {
  ItemList,
  PickField,
  PoolList,
  PublishDiff,
  type Subject,
  type Availability,
} from "./PoolEditorParts";

export function PoolEditor({
  draft,
  live,
  subjects,
  availability,
  label,
}: {
  draft: PoolVersion;
  live: PoolVersion | null;
  subjects: Subject[];
  availability: Availability[];
  label: string;
}) {
  const { locale, translate } = useMessages();
  const update = useUpdatePoolDraft(draft.id);
  const put = usePutPoolItem(draft.id);
  const remove = useRemovePoolItem(draft.id);
  const publish = usePublishPool(draft.id);
  const discard = useDeletePoolDraft(draft.id);
  const [adding, setAdding] = useState("");
  const [confirming, setConfirming] = useState<"publish" | "delete" | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const busy =
    update.isPending || put.isPending || remove.isPending || publish.isPending || discard.isPending;
  const taken = new Set(draft.items.map((item) => item.subject_id));
  const spare = subjects.filter((subject) => !taken.has(subject.id));
  const change = poolChange(draft, live);

  async function run(action: () => Promise<unknown>) {
    setFailure(null);
    try {
      await action();
    } catch (error) {
      setFailure(errorMessage(error, translate, (seconds) => formatRetryTime(seconds, locale)));
    }
  }

  async function savePick(pick: string) {
    const next = Number(pick);
    if (!Number.isInteger(next) || next < 0 || next === draft.optional_required) return;
    await run(() => update.mutateAsync(next));
  }

  return (
    <section className="rounded-xl border border-primary bg-admin-surface">
      <div className="flex flex-wrap items-center gap-3 border-b border-admin-rule px-5 py-4">
        <span className="min-w-0 grow">
          <h2 className="text-button font-semibold">
            {translate("admin.versionLabel", { version: String(draft.version) })}{" "}
            <StatusPill tone="reward">{translate("admin.draftLabel")}</StatusPill>
          </h2>
          <span className="mt-1 block text-caption text-admin-soft">
            {translate("admin.draftStarted", { date: formatDay(draft.created_at, locale) })}
          </span>
        </span>
        {confirming === "publish" ? (
          <span className="flex flex-col items-end gap-2">
            <span className="text-caption text-admin-soft">
              {translate("admin.publishConfirm", {
                version: String(draft.version),
                label,
              })}
            </span>
            <PublishDiff change={change} subjects={subjects} locale={locale} />
            <span className="flex flex-wrap justify-end gap-2">
              <AdminButton
                size="sm"
                pending={publish.isPending}
                onClick={() => void run(() => publish.mutateAsync())}
              >
                {translate("admin.publishIt")}
              </AdminButton>
              <AdminButton tone="quiet" size="sm" onClick={() => setConfirming(null)}>
                {translate("admin.cancel")}
              </AdminButton>
            </span>
          </span>
        ) : confirming === "delete" ? (
          <span className="flex flex-col items-end gap-2">
            <span className="text-caption text-admin-soft">
              {translate("admin.deleteDraftConfirm", { version: String(draft.version), label })}
            </span>
            <span className="flex flex-wrap justify-end gap-2">
              <AdminButton
                tone="danger"
                size="sm"
                pending={discard.isPending}
                onClick={() => void run(() => discard.mutateAsync())}
              >
                {translate("admin.deleteIt")}
              </AdminButton>
              <AdminButton tone="quiet" size="sm" onClick={() => setConfirming(null)}>
                {translate("admin.cancel")}
              </AdminButton>
            </span>
          </span>
        ) : (
          <span className="flex flex-wrap gap-2">
            <AdminButton tone="dangerQuiet" disabled={busy} onClick={() => setConfirming("delete")}>
              {translate("admin.deleteDraft")}
            </AdminButton>
            <AdminButton disabled={busy} onClick={() => setConfirming("publish")}>
              {translate("admin.publishVersion", { version: String(draft.version) })}
            </AdminButton>
          </span>
        )}
      </div>
      <PoolList
        title={translate("admin.everyoneTakes")}
        kind="compulsory"
        items={draft.items.filter((item) => item.kind === "compulsory")}
        subjects={subjects}
        availability={availability}
        busy={busy}
        onKind={(subjectId, kind) =>
          void run(() => put.mutateAsync({ subject_id: subjectId, kind }))
        }
        onRemove={(subjectId) => void run(() => remove.mutateAsync(subjectId))}
      />
      <div className="border-t border-admin-rule px-5 pt-4.5">
        <div className="mb-2.5 flex flex-wrap items-center gap-3">
          <p className="min-w-0 grow text-micro font-semibold tracking-widest text-admin-soft uppercase">
            {translate("admin.theyChoose")}
          </p>
          <PickField
            key={`${draft.id}:${draft.optional_required}`}
            required={draft.optional_required}
            onSave={(pick) => void savePick(pick)}
          />
        </div>
        <ItemList
          kind="optional"
          items={draft.items.filter((item) => item.kind === "optional")}
          subjects={subjects}
          availability={availability}
          busy={busy}
          onKind={(subjectId, kind) =>
            void run(() => put.mutateAsync({ subject_id: subjectId, kind }))
          }
          onRemove={(subjectId) => void run(() => remove.mutateAsync(subjectId))}
        />
      </div>
      <div className="relative z-20 flex flex-wrap items-end gap-3 rounded-b-xl border-t border-admin-rule bg-admin-page px-5 py-4">
        <ChoiceField
          label={translate("admin.addToPool")}
          placement="above"
          value={adding}
          onChange={(event) => setAdding(event.target.value)}
        >
          <option value="">{translate("admin.addToPool")}</option>
          {spare.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {`${subject.name} · ${subject.code}`}
            </option>
          ))}
        </ChoiceField>
        <AdminButton
          tone="quiet"
          disabled={adding === "" || busy}
          onClick={() => {
            const subjectId = adding;
            setAdding("");
            void run(() => put.mutateAsync({ subject_id: subjectId, kind: "optional" }));
          }}
        >
          {translate("admin.add")}
        </AdminButton>
      </div>
      {failure ? (
        <p role="alert" className="px-5 pb-4 text-caption text-admin-danger">
          {failure}
        </p>
      ) : null}
    </section>
  );
}
