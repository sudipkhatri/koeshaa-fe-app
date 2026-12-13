"use client";

import type { components } from "@keoshaa/api-client";
import { useState } from "react";

import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminPage } from "@/components/admin/AdminPage";
import { useGradeLevels, useStreams, useSubjectCatalog } from "@/features/curriculum";
import { PoolEditor } from "./PoolEditor";
import { draftVersion, liveVersion, useCreatePoolVersion, usePoolVersions } from "./pool-api";
import { StudentSees, VersionsCard, VersionView } from "./PoolVersions";
import { QueryGate } from "@/components/admin/QueryGate";

type Grade = components["schemas"]["GradeLevelRead"];
type Stream = components["schemas"]["StreamRead"];

interface Pair {
  value: string;
  gradeId: string;
  streamId: string | null;
  label: string;
}

function pairs(
  grades: Grade[],
  streams: Stream[],
  translate: (key: "admin.poolPair", params: { grade: string; stream: string }) => string,
): Pair[] {
  const ordered = [...grades].sort((left, right) => left.sort_order - right.sort_order);
  const next: Pair[] = [];
  for (const grade of ordered) {
    if (!grade.has_streams) {
      next.push({ value: `${grade.id}:`, gradeId: grade.id, streamId: null, label: grade.name });
      continue;
    }
    for (const stream of streams) {
      next.push({
        value: `${grade.id}:${stream.id}`,
        gradeId: grade.id,
        streamId: stream.id,
        label: translate("admin.poolPair", { grade: grade.name, stream: stream.name }),
      });
    }
  }
  return next;
}

export function PoolScreen() {
  const { locale, translate } = useMessages();
  const grades = useGradeLevels();
  const streams = useStreams();
  const options = pairs(grades.data ?? [], streams.data ?? [], translate);
  const [choice, setChoice] = useState<string | null>(null);
  const [versionId, setVersionId] = useState<string | null>(null);
  const selected = options.find((option) => option.value === choice) ?? options[0];
  const gradeId = selected?.gradeId ?? "";
  const streamKey = selected?.streamId ?? "";
  const versions = usePoolVersions(gradeId, streamKey);
  const catalog = useSubjectCatalog(gradeId, streamKey);
  const create = useCreatePoolVersion();
  const [failure, setFailure] = useState<string | null>(null);
  const list = [...(versions.data ?? [])].sort((left, right) => right.version - left.version);
  const draft = draftVersion(list);
  const live = liveVersion(list);
  const shown = list.find((version) => version.id === versionId) ?? draft ?? live ?? list[0];
  const label = selected?.label ?? "";

  async function start() {
    if (!selected) return;
    setFailure(null);
    try {
      const created = await create.mutateAsync({
        gradeId: selected.gradeId,
        streamId: selected.streamId,
        optionalRequired: live?.optional_required ?? 0,
        items: (live?.items ?? []).map(({ subject_id, kind }) => ({ subject_id, kind })),
      });
      setVersionId(created.id);
    } catch (error) {
      setFailure(errorMessage(error, translate, (seconds) => formatRetryTime(seconds, locale)));
    }
  }

  return (
    <AdminPage
      icon="content"
      description={translate("admin.poolIntro")}
      title={translate("admin.poolTitle", {
        label: selected?.label ?? translate("admin.subjectPools"),
      })}
      back={{ href: "/admin/curriculum", label: translate("admin.curriculum") }}
      gap="gap-4"
      actions={
        <select
          aria-label={translate("admin.poolPairLabel")}
          value={selected?.value ?? ""}
          onChange={(event) => {
            setChoice(event.target.value);
            setVersionId(null);
          }}
          className="min-h-12 cursor-pointer rounded-square border border-admin-border bg-admin-subtle px-2.5 text-small text-admin-ink md:h-9 md:min-h-0"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      }
    >
      <QueryGate
        query={grades.isSuccess ? streams : grades}
        isEmpty={grades.isSuccess && streams.isSuccess && options.length === 0}
        emptyTitle="admin.emptyGrades"
        emptyMessage="admin.emptyGradesBody"
      >
        {failure ? (
          <p role="alert" className="text-caption text-admin-danger">
            {failure}
          </p>
        ) : null}
        <QueryGate
          query={versions}
          isEmpty={versions.isSuccess && list.length === 0}
          emptyTitle="admin.emptyPools"
          emptyMessage="admin.emptyPoolsBody"
        >
          <div className="flex flex-wrap items-start gap-4">
            <div className="flex w-full min-w-0 flex-col gap-4 lg:w-80">
              <VersionsCard
                versions={list}
                selectedId={shown?.id}
                onSelect={setVersionId}
                onStart={draft ? undefined : () => void start()}
                starting={create.isPending}
              />
              <StudentSees shown={live ?? draft} label={label} locale={locale} />
            </div>
            <div className="flex min-w-0 grow basis-110 flex-col gap-4">
              {shown && shown.state === "draft" ? (
                <PoolEditor draft={shown} live={live} subjects={catalog.data ?? []} label={label} />
              ) : shown ? (
                <VersionView version={shown} locale={locale} />
              ) : null}
            </div>
          </div>
        </QueryGate>
        {versions.isSuccess && list.length === 0 ? (
          <AdminButton
            pending={create.isPending}
            onClick={() => void start()}
            className="self-start"
          >
            {translate("admin.startVersion")}
          </AdminButton>
        ) : null}
      </QueryGate>
    </AdminPage>
  );
}
