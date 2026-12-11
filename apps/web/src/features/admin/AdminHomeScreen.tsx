"use client";

import type { components } from "@keoshaa/api-client";
import { useTable } from "@tanstack/react-table";
import Link from "next/link";
import { useMemo, useState } from "react";

import { DataTable, dataTableFeatures } from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import { AdminButtonLink } from "@/components/admin/AdminButton";
import { ApiTag } from "@/components/admin/ApiNote";
import { Panel } from "@/components/admin/Panel";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { AdminPage } from "@/components/admin/AdminPage";
import { flattenPages } from "@/lib/pagination";
import { useDeliveries } from "@/features/webhooks";
import { useSchoolLeads, homeLeadsColumns, type HomeLeadRow } from "@/features/school-leads";
import { CountCard } from "./OverviewCards";
import { useOrganisations } from "@/features/organisations";
import { QueryGate } from "@/components/admin/QueryGate";

type Lead = components["schemas"]["SchoolLeadRead"];
type Delivery = components["schemas"]["DeliveryRead"];
type Translate = ReturnType<typeof useMessages>["translate"];

const emptyLeads: HomeLeadRow[] = [];

const DAY_MS = 24 * 60 * 60 * 1000;

export function AdminHomeScreen() {
  const { translate } = useMessages();
  const leads = useSchoolLeads(null);
  const organisations = useOrganisations(null, "");
  const failedDeliveries = useDeliveries("failed", null);
  const openLeads = flattenPages(leads.data).filter(
    (lead) => lead.status === "new" || lead.status === "contacted",
  );
  const schools = flattenPages(organisations.data);
  const [since] = useState(() => Date.now() - DAY_MS);
  const failedToday = flattenPages(failedDeliveries.data).filter(
    (delivery) => new Date(delivery.created_at).getTime() >= since,
  );
  const count = (rows: readonly { status: string }[], status: string) =>
    rows.filter((row) => row.status === status).length;
  const more = (value: number, hasMore: boolean) =>
    hasMore ? translate("admin.countMore", { count: value }) : String(value);

  return (
    <AdminPage
      icon="overview"
      description={translate("admin.pageInfo.overview")}
      title={translate("admin.overview")}
      actions={
        <AdminButtonLink href="/admin/organisations">
          {translate("admin.createSchool")}
        </AdminButtonLink>
      }
    >
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <CountCard
          label={translate("admin.organisations")}
          query={organisations}
          value={more(schools.length, organisations.hasNextPage)}
          detail={translate("admin.schoolsActiveMix", {
            active: count(schools, "active"),
            suspended: count(schools, "suspended"),
          })}
        />
        <CountCard
          label={translate("admin.seatsHeld")}
          value="—"
          detail={translate("admin.seatsBought")}
        >
          <ApiTag />
        </CountCard>
        <CountCard
          label={translate("admin.openLeads")}
          query={leads}
          value={more(openLeads.length, leads.hasNextPage)}
          detail={translate("admin.leadMix", {
            fresh: count(openLeads, "new"),
            contacted: count(openLeads, "contacted"),
          })}
        />
        <CountCard
          label={translate("admin.failedDeliveriesLabel")}
          query={failedDeliveries}
          value={String(failedToday.length)}
          danger={failedToday.length > 0}
          detail={translate("admin.failedLastDay")}
        />
      </div>
      <div className="flex flex-wrap items-start gap-6">
        <Panel className="grow-2 basis-105">
          <div className="flex items-center gap-3 px-6 py-4">
            <h2 className="grow text-section font-bold">{translate("admin.leadsToCall")}</h2>
            <Link
              className="text-small font-semibold text-primary hover:text-primary-pressed"
              href="/admin/school-leads"
            >
              {translate("admin.allLeads")}
            </Link>
          </div>
          <QueryGate
            query={leads}
            isEmpty={openLeads.length === 0}
            emptyTitle="admin.emptyLeads"
            emptyMessage="admin.emptyLeadsBody"
            inset
          >
            <LeadsToCall leads={openLeads} translate={translate} />
          </QueryGate>
        </Panel>
        <Panel className="flex grow basis-70 flex-col gap-1 py-2">
          <h2 className="px-6 py-3.5 text-section font-bold">{translate("admin.needsALook")}</h2>
          {failedToday.length > 0 ? (
            <Alert
              href="/admin/deliveries"
              tone="danger"
              title={failedTitle(failedToday.length, translate)}
              detail={failedDetail(failedToday, translate)}
            />
          ) : null}
          <Alert
            href="/admin/organisations"
            tone="reward"
            title={translate("admin.seatLimitTitle")}
          />
          <Alert href="/admin/organisations" tone="sky" title={translate("admin.contractsTitle")} />
        </Panel>
      </div>
    </AdminPage>
  );
}

function LeadsToCall({ leads, translate }: { leads: Lead[]; translate: Translate }) {
  const { locale } = useMessages();
  const columns = useMemo(() => homeLeadsColumns({ locale, translate }), [locale, translate]);
  const table = useTable({
    features: dataTableFeatures,
    data: leads.length === 0 ? emptyLeads : leads,
    columns,
    getRowId: (row) => row.id,
  });
  return (
    <div className="-mb-px">
      <DataTable table={table} minWidth="min-w-110" bare />
    </div>
  );
}

const alertTone = {
  danger: "bg-admin-bad-tint text-admin-bad-ink",
  reward: "bg-admin-warn-tint text-admin-warn-ink",
  sky: "bg-sky-tint text-on-sky-tint",
} as const;

function Alert({
  href,
  tone,
  title,
  detail,
}: {
  href: string;
  tone: keyof typeof alertTone;
  title: string;
  detail?: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3.5 border-t border-admin-rule px-6 py-3.5 hover:bg-admin-subtle"
    >
      <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${alertTone[tone]}`}>
        <AdminIcon name={tone === "sky" ? "info" : "alert"} />
      </span>
      <span className="flex min-w-0 flex-col items-start">
        <span className="text-small font-semibold text-admin-ink">{title}</span>
        {detail ? <span className="text-caption text-admin-soft">{detail}</span> : <ApiTag />}
      </span>
    </Link>
  );
}

function failedTitle(count: number, translate: Translate): string {
  if (count === 1) return translate("admin.failedDelivery");
  return translate("admin.failedDeliveries", { count: String(count) });
}

function failedDetail(rows: Delivery[], translate: Translate): string {
  const channels = [...new Set(rows.map((row) => row.channel))]
    .map((channel) => deliveryChannel(channel, translate))
    .join(", ");
  const attempts = Math.max(...rows.map((row) => row.attempts));
  return translate("admin.failedDeliveriesDetail", { channels, attempts });
}

function deliveryChannel(channel: string, translate: Translate): string {
  if (channel === "in_app" || channel === "email" || channel === "sms" || channel === "webhook") {
    return translate(`admin.deliveryChannel.${channel}`);
  }
  return channel;
}
