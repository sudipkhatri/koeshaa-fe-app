"use client";

import type { MessageKey } from "@keoshaa/i18n";
import { NetworkError } from "@keoshaa/core";
import { useState, type FormEvent } from "react";

import { ChoiceField } from "@/components/ui/ChoiceField";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminPage } from "@/components/admin/AdminPage";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { Panel } from "@/components/admin/Panel";
import { QueryGate } from "@/components/admin/QueryGate";
import { useGradeLevels } from "@/features/curriculum";

import {
  DEMO_SET_MAX,
  DEMO_SET_MIN,
  demoQuestionIdSchema,
  demoSetSchema,
  useDemoSet,
  useReplaceDemoSet,
  type DemoQuestion,
} from "./demo-sets-api";

interface Grade {
  id: string;
  code: string;
  name: string;
}

export function DemoSetsScreen() {
  const { translate } = useMessages();
  const grades = useGradeLevels();
  const [gradeId, setGradeId] = useState("");
  const ordered = [...(grades.data ?? [])].sort(
    (left, right) => left.sort_order - right.sort_order,
  );
  const grade = ordered.find((item) => item.id === gradeId);

  return (
    <AdminPage
      title={translate("admin.demoSets")}
      description={translate("admin.demoSetsSubtitle")}
    >
      <Panel className="flex flex-wrap items-end gap-3.5 px-4.5 py-3.5">
        <ChoiceField
          label={translate("admin.demoSetGrade")}
          value={gradeId}
          onChange={(event) => setGradeId(event.target.value)}
        >
          <option value="">{translate("admin.demoSetChooseGrade")}</option>
          {ordered.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </ChoiceField>
        <p className="mb-2 min-w-0 grow basis-70 text-caption text-admin-soft">
          {translate("admin.demoSetsIntro", {
            min: String(DEMO_SET_MIN),
            max: String(DEMO_SET_MAX),
          })}
        </p>
      </Panel>
      {grade ? <DemoSetEditor key={grade.id} grade={grade} /> : null}
    </AdminPage>
  );
}

function DemoSetEditor({ grade }: { grade: Grade }) {
  const current = useDemoSet(grade.code);
  return (
    <QueryGate
      query={current}
      isEmpty={false}
      emptyTitle="admin.demoSets"
      emptyMessage="admin.demoSets"
    >
      <DemoSetForm grade={grade} initial={current.data ?? []} />
    </QueryGate>
  );
}

function DemoSetForm({ grade, initial }: { grade: Grade; initial: DemoQuestion[] }) {
  const { locale, translate } = useMessages();
  const replace = useReplaceDemoSet(grade.id, grade.code);
  const stems = new Map(initial.map((question) => [question.id, question.stem]));
  const [ids, setIds] = useState(() => initial.map((question) => question.id));
  const [draftId, setDraftId] = useState("");
  const [addError, setAddError] = useState<MessageKey | null>(null);
  const [saveError, setSaveError] = useState("");
  const [offline, setOffline] = useState(false);
  const [saved, setSaved] = useState(false);
  const validity = demoSetSchema.safeParse(ids);
  const validityKey = validity.success ? null : (validity.error.issues[0]?.message as MessageKey);

  function addQuestion(event: FormEvent) {
    event.preventDefault();
    const parsed = demoQuestionIdSchema.safeParse(draftId);
    if (!parsed.success) return setAddError("admin.invalidId");
    if (ids.includes(parsed.data)) return setAddError("admin.demoSetDuplicate");
    if (ids.length >= DEMO_SET_MAX) return setAddError("admin.demoSetTooMany");
    setIds([...ids, parsed.data]);
    setDraftId("");
    setAddError(null);
    setSaved(false);
  }

  function removeQuestion(id: string) {
    setIds(ids.filter((item) => item !== id));
    setSaved(false);
  }

  async function save() {
    setSaveError("");
    setOffline(false);
    try {
      await replace.mutateAsync(ids);
      setSaved(true);
    } catch (failure) {
      setOffline(failure instanceof NetworkError);
      setSaveError(errorMessage(failure, translate, (seconds) => formatRetryTime(seconds, locale)));
    }
  }

  return (
    <Panel>
      <h2 className="border-b border-admin-rule px-5 py-3.5 text-body font-semibold">
        {translate("admin.demoSetFor", { grade: grade.name })}
      </h2>
      {ids.length === 0 ? (
        <p className="px-5 py-4 text-caption text-admin-soft">{translate("admin.demoSetEmpty")}</p>
      ) : (
        <ol className="divide-y divide-admin-rule">
          {ids.map((id, index) => {
            const label = stems.get(id) ?? translate("admin.demoSetAddedById", { id });
            return (
              <li key={id} className="flex items-center gap-3 px-5 py-3">
                <span className="w-6 shrink-0 text-caption text-admin-soft tabular-nums">
                  {index + 1}
                </span>
                <span className="min-w-0 grow truncate text-caption">{label}</span>
                <AdminButton
                  tone="quiet"
                  size="sm"
                  aria-label={translate("admin.demoSetRemoveOne", { question: label })}
                  onClick={() => removeQuestion(id)}
                >
                  {translate("admin.demoSetRemove")}
                </AdminButton>
              </li>
            );
          })}
        </ol>
      )}
      <form
        onSubmit={addQuestion}
        className="flex flex-wrap items-end gap-3 border-t border-admin-rule px-5 py-4"
      >
        <AdminTextInput
          className="min-w-0 grow basis-70"
          label={translate("admin.demoSetQuestionId")}
          value={draftId}
          error={addError ? translate(addError) : undefined}
          onChange={(event) => setDraftId(event.target.value)}
        />
        <AdminButton type="submit" tone="quiet">
          {translate("admin.demoSetAdd")}
        </AdminButton>
      </form>
      <div className="flex flex-wrap items-center gap-3 border-t border-admin-rule bg-admin-page px-5 py-4">
        <p className="min-w-0 grow text-caption text-admin-soft tabular-nums" aria-live="polite">
          {translate("admin.demoSetCount", {
            count: String(ids.length),
            min: String(DEMO_SET_MIN),
            max: String(DEMO_SET_MAX),
          })}
          {validityKey ? ` · ${translate(validityKey)}` : null}
          {saved ? ` · ${translate("admin.demoSetSaved")}` : null}
        </p>
        <AdminButton
          pending={replace.isPending}
          disabled={!validity.success}
          onClick={() => void save()}
        >
          {translate(offline ? "common.noConnection" : "admin.demoSetSave")}
        </AdminButton>
        {saveError ? <p className="w-full text-caption text-admin-danger">{saveError}</p> : null}
      </div>
    </Panel>
  );
}
