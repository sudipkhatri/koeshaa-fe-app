"use client";

import type { components } from "@keoshaa/api-client";
import Link from "next/link";

import { currentContract } from "@/features/organisations";
import { formatDay, formatPaisa } from "@/lib/format";
import { QueryGate } from "@/components/admin/QueryGate";
import { useMessages } from "@/lib/locale";

import { SchoolPage } from "./SchoolPage";
import { useSchoolContracts, useSchoolProgress, useSchoolSeats } from "./school-students-api";
import { ApiNote, ApiTag, Panel, SchoolButton } from "./school-ui";

type WeakTopic = components["schemas"]["WeakTopic"];
type ClassCard = components["schemas"]["ClassCard"];

function weakestTopics(classes: ClassCard[]): WeakTopic[] {
  return classes
    .flatMap((card) => card.weak_topics)
    .sort((left, right) => right.mistake_ideas - left.mistake_ideas)
    .slice(0, 4);
}

export function SchoolHomeScreen({ organisationId }: { organisationId: string }) {
  const { locale, translate } = useMessages();
  const seats = useSchoolSeats(organisationId, true);
  const contracts = useSchoolContracts(organisationId, true);
  const progress = useSchoolProgress(organisationId, true);
  const summary = seats.data;
  const quiet = (progress.data?.classes ?? []).reduce(
    (total, card) => total + card.inactive_students,
    0,
  );
  const topics = weakestTopics(progress.data?.classes ?? []);
  const yearContract = currentContract(contracts.data, summary?.academic_year?.id);
  const seatsPending = seats.isPending || contracts.isPending;
  const seatsError = seats.error ?? contracts.error;

  return (
    <SchoolPage
      icon="overview"
      description={translate("school.pageInfo.schoolHome")}
      title={translate("school.overview")}
      actions={
        <Link
          href={`/school/${organisationId}/import`}
          className="inline-flex min-h-12 items-center justify-center rounded-lg bg-primary px-4.5 font-semibold text-on-primary md:h-10 md:min-h-0"
        >
          {translate("school.addStudents")}
        </Link>
      }
    >
      <ApiNote what={translate("school.overviewGaps")} />

      <QueryGate
        query={{
          isPending: seatsPending,
          error: seatsError,
          refetch: async () => {
            const [seatResult] = await Promise.all([seats.refetch(), contracts.refetch()]);
            return seatResult;
          },
        }}
        isEmpty={false}
        emptyTitle="school.seats"
        emptyMessage="school.seatsEmpty"
      >
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-reward-tint px-4.5 py-4 text-on-reward-tint">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              {translate("school.seatsLeftOf", {
                free: String(summary?.free ?? 0),
                seats: String(summary?.seats ?? 0),
              })}
            </p>
            <p className="mt-0.5 text-caption">{translate("school.seatsBannerBody")}</p>
          </div>
          <SchoolButton tone="quiet" size="sm" disabled>
            {translate("school.askForMore")}
          </SchoolButton>
        </div>
      </QueryGate>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Panel className="flex flex-col gap-1 px-4.5 py-4">
          <p className="text-micro font-semibold tracking-wider text-admin-soft uppercase">
            {translate("school.studentsListed")}
          </p>
          <p className="text-headline font-bold tabular-nums">
            {seats.isPending ? "—" : (summary?.used ?? "—")}
          </p>
          <p className="text-caption text-admin-soft">{translate("school.classesRange")}</p>
        </Panel>
        <Panel className="flex flex-col gap-1 px-4.5 py-4">
          <p className="text-micro font-semibold tracking-wider text-admin-soft uppercase">
            {translate("school.signedIn")}
          </p>
          <p className="flex items-center gap-2 text-headline font-bold tabular-nums">
            —<ApiTag />
          </p>
        </Panel>
        <Panel className="flex flex-col gap-1 px-4.5 py-4">
          <p className="text-micro font-semibold tracking-wider text-admin-soft uppercase">
            {translate("school.studiedWeek")}
          </p>
          <p className="flex items-center gap-2 text-headline font-bold tabular-nums">
            —<ApiTag />
          </p>
        </Panel>
        <Panel className="flex flex-col gap-1 px-4.5 py-4">
          <p className="text-micro font-semibold tracking-wider text-admin-soft uppercase">
            {translate("school.quietDays")}
          </p>
          <p className="text-headline font-bold tabular-nums">{progress.isPending ? "—" : quiet}</p>
          <p className="text-caption text-admin-soft">{translate("school.quietHint")}</p>
        </Panel>
      </div>

      <div className="flex flex-col gap-5 lg:flex-row">
        <Panel className="min-w-0 grow basis-full lg:basis-2/3">
          <div className="flex items-center gap-3 border-b border-admin-rule px-4.5 py-3.5">
            <h2 className="min-w-0 flex-1 text-body font-semibold">
              {translate("school.weakestTopics")}
            </h2>
            <Link
              href={`/school/${organisationId}/progress`}
              className="text-caption font-semibold text-primary underline hover:text-primary-pressed"
            >
              {translate("school.allProgress")}
            </Link>
          </div>
          <div className="px-4.5 py-4.5">
            <QueryGate
              query={progress}
              isEmpty={topics.length === 0}
              emptyTitle="school.topicsEmptyTitle"
              emptyMessage="school.topicsEmpty"
              inset
            >
              <ul className="flex flex-col gap-3">
                {topics.map((topic) => (
                  <li key={topic.topic_id} className="flex flex-col gap-0.5">
                    <span className="font-semibold">{topic.topic_name}</span>
                    <span className="text-caption text-admin-soft">
                      {translate("school.topicChapter", {
                        chapter: String(topic.chapter_number),
                        name: topic.chapter_name,
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            </QueryGate>
            {progress.data?.refreshed_at ? (
              <p className="mt-3 text-caption text-admin-soft">
                {translate("school.refreshedAt", {
                  when: formatDay(progress.data.refreshed_at, locale),
                })}
              </p>
            ) : null}
          </div>
        </Panel>

        <div className="flex min-w-0 grow basis-full flex-col gap-5 lg:basis-1/3">
          <Panel className="flex flex-col gap-3.5 p-4.5">
            <h2 className="text-body font-semibold">{translate("school.seats")}</h2>
            <div className="flex justify-between text-caption text-admin-soft">
              <span>{translate("school.held")}</span>
              <span className="font-bold text-admin-ink tabular-nums">
                {summary ? (
                  <>
                    {summary.used}{" "}
                    <span className="font-normal text-admin-soft">{translate("school.of")}</span>{" "}
                    {summary.seats}
                  </>
                ) : (
                  "—"
                )}
              </span>
            </div>
            <span
              className="block h-2 overflow-hidden rounded-full bg-admin-rule"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={summary?.seats ?? 0}
              aria-valuenow={summary?.used ?? 0}
              aria-label={translate("school.held")}
            >
              <span
                className="block h-full bg-primary"
                style={{
                  width:
                    summary && summary.seats > 0
                      ? `${Math.min(100, (summary.used / summary.seats) * 100)}%`
                      : "0%",
                }}
              />
            </span>
            <dl className="flex flex-col gap-2.5 border-t border-admin-rule pt-3">
              <div className="flex justify-between gap-3 text-caption">
                <dt className="text-admin-soft">{translate("school.academicYear")}</dt>
                <dd className="m-0 font-medium">{summary?.academic_year?.label ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-3 text-caption">
                <dt className="text-admin-soft">{translate("school.contractEnds")}</dt>
                <dd className="m-0 font-medium">
                  {summary?.ends_on
                    ? formatDay(summary.ends_on, locale)
                    : yearContract?.ends_on
                      ? formatDay(yearContract.ends_on, locale)
                      : "—"}
                </dd>
              </div>
              {yearContract ? (
                <div className="flex justify-between gap-3 text-caption">
                  <dt className="text-admin-soft">{translate("school.pricePerSeat")}</dt>
                  <dd className="m-0 font-medium tabular-nums">
                    {formatPaisa(yearContract.price_per_seat_paisa, locale)}
                  </dd>
                </div>
              ) : null}
            </dl>
            <ApiNote what={translate("school.askForMoreNote")} />
          </Panel>

          <Panel className="flex flex-col gap-3 p-4.5">
            <h2 className="text-body font-semibold">{translate("school.toDo")}</h2>
            <ApiNote what={translate("school.toDoEmpty")} />
          </Panel>
        </div>
      </div>
    </SchoolPage>
  );
}
