"use client";

import Link from "next/link";
import { useState } from "react";

import { formatDay } from "@/lib/format";
import { QueryGate } from "@/components/admin/QueryGate";
import { useMessages } from "@/lib/locale";

import { SchoolPage } from "./SchoolPage";
import { organisationIdSchema } from "./schemas";
import { useSchoolClassProgress } from "./school-students-api";
import { ApiNote, Panel, SchoolButton } from "./school-ui";

const ROWS = 20;

export function SchoolClassProgressScreen({
  organisationId,
  gradeLevelId,
  section: initialSection = "",
}: {
  organisationId: string;
  gradeLevelId: string;
  section?: string;
}) {
  const { locale, translate } = useMessages();
  const validGrade = organisationIdSchema.safeParse(gradeLevelId).success;
  const [section, setSection] = useState(initialSection);
  const [offset, setOffset] = useState(0);
  const progress = useSchoolClassProgress(
    organisationId,
    gradeLevelId,
    section,
    ROWS,
    offset,
    validGrade,
  );

  if (!validGrade) {
    return (
      <SchoolPage icon="overview" title={translate("school.classProgress")}>
        <p className="text-caption text-admin-soft">{translate("school.notFoundBody")}</p>
      </SchoolPage>
    );
  }
  const card = progress.data?.card;
  const students = progress.data?.students;
  const inactive = progress.data?.inactive ?? [];
  const total = students?.total ?? 0;
  const end = Math.min(offset + (students?.items.length ?? 0), total);

  return (
    <SchoolPage
      title={
        card
          ? `${card.grade_name}${card.section ? ` · ${card.section}` : ""}`
          : translate("school.classProgress")
      }
      description={
        progress.data
          ? translate("school.refreshedAt", {
              when: formatDay(progress.data.refreshed_at, locale),
            })
          : undefined
      }
      actions={
        <Link
          href={`/school/${organisationId}/progress`}
          className="text-caption font-semibold text-primary hover:text-primary-pressed"
        >
          {translate("school.progress")}
        </Link>
      }
    >
      <div className="flex flex-wrap gap-2">
        {["", "A", "B"].map((value) => (
          <SchoolButton
            key={value || "all"}
            tone={section === value ? "primary" : "quiet"}
            size="sm"
            onClick={() => {
              setSection(value);
              setOffset(0);
            }}
          >
            {value
              ? translate("school.sectionLabel", { section: value })
              : translate("school.allSections")}
          </SchoolButton>
        ))}
      </div>

      <QueryGate
        query={progress}
        isEmpty={false}
        emptyTitle="school.emptyProgress"
        emptyMessage="school.emptyProgressBody"
      >
        {card ? (
          <dl className="grid grid-cols-3 gap-3 rounded-2xl bg-admin-surface p-5 shadow-soft sm:p-7 text-caption">
            <div>
              <dt className="text-admin-soft">{translate("school.ideasLearnt")}</dt>
              <dd className="m-0 text-title font-bold tabular-nums">{card.figures.ideas_learnt}</dd>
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
        ) : null}

        <Panel>
          <div className="border-b border-admin-rule px-4.5 py-3">
            <h2 className="text-section font-bold">{translate("school.everyoneInClass")}</h2>
          </div>
          <ul className="divide-y divide-admin-rule">
            {(students?.items ?? []).map((row) => (
              <li
                key={row.student_id}
                className="flex flex-wrap items-center justify-between gap-2 px-4.5 py-3"
              >
                <Link
                  href={`/school/${organisationId}/students/${row.student_id}`}
                  className="font-semibold text-admin-ink hover:text-primary"
                >
                  {row.name}
                </Link>
                <span className="text-caption text-admin-soft tabular-nums">
                  {row.last_active_on ? formatDay(row.last_active_on, locale) : "—"}
                </span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-3 border-t border-admin-rule px-4.5 py-3">
            <p className="text-caption text-admin-soft tabular-nums">
              {translate("school.showingRange", {
                start: String(total === 0 ? 0 : offset + 1),
                end: String(end),
                total: String(total),
              })}
            </p>
            <div className="ml-auto flex gap-2">
              <SchoolButton
                tone="quiet"
                size="sm"
                disabled={offset === 0}
                onClick={() => setOffset((current) => Math.max(0, current - ROWS))}
              >
                {translate("school.previous")}
              </SchoolButton>
              <SchoolButton
                tone="quiet"
                size="sm"
                disabled={end >= total}
                onClick={() => setOffset((current) => current + ROWS)}
              >
                {translate("school.next")}
              </SchoolButton>
            </div>
          </div>
        </Panel>

        <Panel className="p-5">
          <h2 className="text-section font-bold">{translate("school.goneQuiet")}</h2>
          <p className="mt-1 text-caption text-admin-soft">{translate("school.goneQuietBody")}</p>
          {inactive.length === 0 ? (
            <p className="mt-3 text-caption text-admin-soft">{translate("school.noQuiet")}</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {inactive.map((row) => (
                <li key={row.student_id} className="flex justify-between gap-3 text-caption">
                  <Link
                    href={`/school/${organisationId}/students/${row.student_id}`}
                    className="font-semibold text-admin-ink hover:text-primary"
                  >
                    {row.name}
                  </Link>
                  <span className="text-admin-soft">
                    {row.inactive_days == null
                      ? translate("school.neverOpened")
                      : translate("school.daysQuiet", { days: String(row.inactive_days) })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </QueryGate>
      <ApiNote what={translate("school.classProgressGaps")} />
    </SchoolPage>
  );
}
