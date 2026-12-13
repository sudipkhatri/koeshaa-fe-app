"use client";

import Link from "next/link";

import { formatDay } from "@/lib/format";
import { QueryGate } from "@/components/admin/QueryGate";
import { useMessages } from "@/lib/locale";

import { ProgressDocument } from "./ProgressDocument";
import { SchoolPage } from "./SchoolPage";
import { SCHOOL_PERM } from "./school-capabilities";
import { useSchoolProgress } from "./school-students-api";
import { useSchoolCapabilities } from "./use-school-capabilities";
import { ApiNote, Panel } from "./school-ui";

export function SchoolProgressScreen({ organisationId }: { organisationId: string }) {
  const { locale, translate } = useMessages();
  const capabilities = useSchoolCapabilities(organisationId);
  const progress = useSchoolProgress(organisationId, true);
  const classes = progress.data?.classes ?? [];

  return (
    <SchoolPage
      icon="overview"
      title={translate("school.progress")}
      description={
        progress.data
          ? translate("school.refreshedAt", {
              when: formatDay(progress.data.refreshed_at, locale),
            })
          : undefined
      }
    >
      <p className="text-caption text-admin-soft">{translate("school.progressIntro")}</p>
      {capabilities.hasPermission(SCHOOL_PERM.documentsCreate) ? (
        <ProgressDocument organisationId={organisationId} />
      ) : null}
      <QueryGate
        query={progress}
        isEmpty={classes.length === 0}
        emptyTitle="school.emptyProgress"
        emptyMessage="school.emptyProgressBody"
      >
        <div className="flex flex-col gap-4">
          {classes.map((card) => (
            <Panel key={`${card.grade_level_id}:${card.section ?? ""}`} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-body font-semibold">
                    {card.grade_name}
                    {card.section ? ` · ${card.section}` : ""}
                  </h2>
                  <p className="text-caption text-admin-soft">
                    {translate("school.classStudents", { count: String(card.students) })}
                  </p>
                </div>
                <Link
                  href={`/school/${organisationId}/progress/${card.grade_level_id}${card.section ? `?section=${encodeURIComponent(card.section)}` : ""}`}
                  className="text-caption font-semibold text-primary underline hover:text-primary-pressed"
                >
                  {translate("school.openClass")}
                </Link>
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-3 text-caption">
                <div>
                  <dt className="text-admin-soft">{translate("school.ideasLearnt")}</dt>
                  <dd className="m-0 text-title font-bold tabular-nums">
                    {card.figures.ideas_learnt}
                  </dd>
                </div>
                <div>
                  <dt className="text-admin-soft">{translate("school.chaptersDone")}</dt>
                  <dd className="m-0 text-title font-bold tabular-nums">
                    {card.figures.chapters_done}
                  </dd>
                </div>
                <div>
                  <dt className="text-admin-soft">{translate("school.daysAWeek")}</dt>
                  <dd className="m-0 text-title font-bold tabular-nums">
                    {card.figures.active_days_per_week}
                  </dd>
                </div>
              </dl>
              {card.weak_topics.length > 0 ? (
                <div className="mt-4">
                  <p className="text-caption font-semibold">{translate("school.gettingWrong")}</p>
                  <ul className="mt-1.5 flex flex-col gap-1 text-caption text-admin-soft">
                    {card.weak_topics.slice(0, 3).map((topic) => (
                      <li key={topic.topic_id}>{topic.topic_name}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {card.inactive_students > 0 ? (
                <p className="mt-3 text-caption text-admin-soft">
                  {translate("school.inactiveCount", { count: String(card.inactive_students) })}
                </p>
              ) : null}
            </Panel>
          ))}
        </div>
      </QueryGate>
      <ApiNote what={translate("school.progressGaps")} />
    </SchoolPage>
  );
}
