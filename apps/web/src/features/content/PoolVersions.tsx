"use client";

import type { Locale } from "@keoshaa/i18n";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { useAdminUser } from "@/features/accounts";
import { formatDay } from "@/lib/format";
import { useMessages } from "@/lib/locale";

import type { PoolVersion } from "./pool-api";
import { ItemGroup, StatePill } from "./PoolEditorParts";

function summary(version: PoolVersion, translate: ReturnType<typeof useMessages>["translate"]) {
  return translate("admin.poolSummary", {
    compulsory: String(version.items.filter((item) => item.kind === "compulsory").length),
    optional: String(version.items.filter((item) => item.kind === "optional").length),
    pick: String(version.optional_required),
  });
}

/** Every version of one pool, newest first, with its state from the server. */
export function VersionsCard({
  versions,
  selectedId,
  onSelect,
  onStart,
  starting,
}: {
  versions: PoolVersion[];
  selectedId: string | undefined;
  onSelect: (id: string) => void;
  onStart?: () => void;
  starting: boolean;
}) {
  const { locale, translate } = useMessages();
  return (
    <section className="overflow-hidden rounded-2xl bg-admin-surface shadow-soft">
      <div className="flex items-center gap-3 border-b border-admin-rule px-4 py-3">
        <h2 className="grow text-small font-bold">{translate("admin.poolVersions")}</h2>
        {onStart ? (
          <AdminButton size="toolbar" pending={starting} onClick={onStart}>
            <AdminIcon name="plus" className="size-3.5" />
            {translate("admin.startVersion")}
          </AdminButton>
        ) : null}
      </div>
      <ul className="flex flex-col gap-0.5 p-2">
        {versions.map((version) => {
          const current = version.id === selectedId;
          return (
            <li key={version.id}>
              <button
                type="button"
                aria-current={current ? "true" : undefined}
                className={`flex w-full cursor-pointer flex-col gap-1 rounded-lg px-3 py-2.5 text-left ${current ? "bg-admin-subtle" : "hover:bg-admin-subtle"}`}
                onClick={() => onSelect(version.id)}
              >
                <span className="flex items-center gap-2">
                  <strong className="font-semibold">
                    {translate("admin.versionLabel", { version: String(version.version) })}
                  </strong>
                  <StatePill state={version.state} />
                </span>
                <span className="text-caption text-admin-soft">
                  {formatDay(version.published_at ?? version.created_at, locale)} ·{" "}
                  {summary(version, translate)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** A published version, read only. */
export function VersionView({ version, locale }: { version: PoolVersion; locale: Locale }) {
  const { translate } = useMessages();
  return (
    <section className="rounded-2xl bg-admin-surface pb-4 shadow-soft">
      <div className="flex flex-wrap items-center gap-3 border-b border-admin-rule px-5 py-4">
        <span className="min-w-0 grow">
          <h2 className="text-button font-semibold">
            {translate("admin.versionLabel", { version: String(version.version) })}{" "}
            <StatePill state={version.state} />
          </h2>
          <PublishedLine version={version} locale={locale} />
        </span>
      </div>
      <ItemGroup
        title={translate("admin.everyoneTakes")}
        items={version.items.filter((item) => item.kind === "compulsory")}
      />
      <ItemGroup
        title={translate("admin.theyChoose")}
        aside={
          <span className="text-caption text-admin-soft">
            {translate("admin.mustPick")} {version.optional_required}
          </span>
        }
        items={version.items.filter((item) => item.kind === "optional")}
      />
    </section>
  );
}

function PublishedLine({ version, locale }: { version: PoolVersion; locale: Locale }) {
  const { translate } = useMessages();
  const person = useAdminUser(version.published_by ?? "", Boolean(version.published_by));
  const date = version.published_at ? formatDay(version.published_at, locale) : "—";
  const name = person.data?.name;
  const text = summary(version, translate);
  return (
    <span className="mt-1 block text-caption text-admin-soft">
      {name
        ? translate("admin.publishedBy", { date, name, summary: text })
        : translate("admin.publishedOn", { date, summary: text })}
    </span>
  );
}

/** What a student choosing subjects gets from the live version (or the draft before any is live). */
export function StudentSees({
  shown,
  label,
  locale,
}: {
  shown: PoolVersion | null;
  label: string;
  locale: Locale;
}) {
  const { translate } = useMessages();
  const list = (items: PoolVersion["items"]) =>
    new Intl.ListFormat(locale === "ne" ? "ne" : "en", {
      style: "long",
      type: "conjunction",
    }).format(items.map((item) => item.name));
  const compulsory = shown?.items.filter((item) => item.kind === "compulsory") ?? [];
  const optional = shown?.items.filter((item) => item.kind === "optional") ?? [];
  const arriving = (shown?.items ?? []).filter(
    (item) => item.availability === "coming_soon" && item.expected_on,
  );
  return (
    <section className="rounded-2xl bg-admin-surface p-5 shadow-soft">
      <h2 className="text-small font-bold">{translate("admin.studentSees")}</h2>
      {shown ? (
        <>
          <p className="mt-2 text-caption text-admin-soft">
            {translate(
              shown.state === "draft" ? "admin.studentSeesIntro" : "admin.studentSeesLive",
              {
                version: translate("admin.versionLabel", { version: String(shown.version) }),
                label,
              },
            )}
          </p>
          <ul className="mt-3 list-disc pl-4.5 text-caption">
            {compulsory.length > 0 ? (
              <li>{translate("admin.alreadyChosen", { names: list(compulsory) })}</li>
            ) : null}
            {optional.length > 0 ? (
              <li>
                {translate("admin.anyOf", {
                  count: String(shown.optional_required),
                  names: list(optional),
                })}
              </li>
            ) : null}
            {arriving.map((item) => (
              <li key={item.subject_id}>
                {translate("admin.arrivingOn", {
                  name: item.name,
                  date: formatDay(item.expected_on ?? "", locale),
                })}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-2 text-caption text-admin-soft">—</p>
      )}
      <p className="mt-3 border-t border-admin-rule pt-3 text-caption text-on-reward-tint">
        {translate("admin.publishWarn")}
      </p>
    </section>
  );
}
