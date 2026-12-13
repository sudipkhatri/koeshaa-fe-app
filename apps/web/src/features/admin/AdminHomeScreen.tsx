"use client";

import type { components } from "@keoshaa/api-client";
import { useTable } from "@tanstack/react-table";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";

import { DataTable, dataTableFeatures } from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import { ApiTag } from "@/components/admin/ApiNote";
import { Panel } from "@/components/admin/Panel";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { AdminPage } from "@/components/admin/AdminPage";
import { AdminButtonLink } from "@/components/admin/AdminButton";
import { flattenPages } from "@/lib/pagination";
import { useDeliveries } from "@/features/webhooks";
import { useSchoolLeads, homeLeadsColumns, type HomeLeadRow } from "@/features/school-leads";
import { CountCard } from "./OverviewCards";
import { DashboardGrid, useDashboardLayout, WidgetsMenu } from "@/components/admin/widgets";
import { OVERVIEW_WIDGETS, type OverviewWidget } from "./overview-widgets";
import { ADMIN_PERM } from "./admin-capabilities";
import { useAdminCapabilities } from "./use-admin-capabilities";
import { useOrganisations } from "@/features/organisations";
import { QueryGate } from "@/components/admin/QueryGate";

type Lead = components["schemas"]["SchoolLeadRead"];
type Delivery = components["schemas"]["DeliveryRead"];
type Translate = ReturnType<typeof useMessages>["translate"];

const emptyLeads: HomeLeadRow[] = [];

const DAY_MS = 24 * 60 * 60 * 1000;

function overviewAllows(
  capabilities: ReturnType<typeof useAdminCapabilities>,
  permission: (typeof ADMIN_PERM)[keyof typeof ADMIN_PERM],
): boolean {
  if (capabilities.isSchoolAccount && !capabilities.isReady) return false;
  if (!capabilities.isReady || !capabilities.platformGrantsAreKnown) return true;
  return capabilities.hasPermission(permission);
}

export function AdminHomeScreen() {
  const { translate } = useMessages();
  const dashboard = useDashboardLayout("admin_overview", OVERVIEW_WIDGETS);
  const capabilities = useAdminCapabilities();
  const showSchools = overviewAllows(capabilities, ADMIN_PERM.organisationsRead);
  const showLeads = overviewAllows(capabilities, ADMIN_PERM.schoolLeads);
  const showDeliveries = overviewAllows(capabilities, ADMIN_PERM.notificationsManage);
  const showCreateSchool = overviewAllows(capabilities, ADMIN_PERM.organisationsManage);
  const showSchoolPortal =
    capabilities.isReady &&
    capabilities.isSchoolAccount &&
    !showSchools &&
    !showLeads &&
    !showDeliveries &&
    !showCreateSchool;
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

  const allowed: Record<OverviewWidget, boolean> = {
    organisations: showSchools,
    seats: true,
    open_leads: showLeads,
    failed_deliveries: showDeliveries,
    leads_to_call: showLeads,
    needs_a_look: true,
  };

  const widgets: Record<OverviewWidget, ReactNode> = {
    organisations: (
      <CountCard
        label={translate("admin.organisations")}
        query={organisations}
        value={more(schools.length, organisations.hasNextPage)}
        detail={translate("admin.schoolsActiveMix", {
          active: count(schools, "active"),
          suspended: count(schools, "suspended"),
        })}
      />
    ),
    seats: (
      <CountCard
        label={translate("admin.seatsHeld")}
        value="—"
        detail={translate("admin.seatsBought")}
      >
        <ApiTag />
      </CountCard>
    ),
    open_leads: (
      <CountCard
        label={translate("admin.openLeads")}
        query={leads}
        value={more(openLeads.length, leads.hasNextPage)}
        detail={translate("admin.leadMix", {
          fresh: count(openLeads, "new"),
          contacted: count(openLeads, "contacted"),
        })}
      />
    ),
    failed_deliveries: (
      <CountCard
        label={translate("admin.failedDeliveriesLabel")}
        query={failedDeliveries}
        value={String(failedToday.length)}
        danger={failedToday.length > 0}
        detail={translate("admin.failedLastDay")}
      />
    ),
    leads_to_call: (
      <Panel className="flex h-full flex-col overflow-hidden">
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
    ),
    needs_a_look: (
      <Panel className="flex h-full flex-col gap-1 overflow-hidden py-2">
        <h2 className="px-6 py-3.5 text-section font-bold">{translate("admin.needsALook")}</h2>
        {showDeliveries && failedToday.length > 0 ? (
          <Alert
            href="/admin/deliveries"
            tone="danger"
            title={failedTitle(failedToday.length, translate)}
            detail={failedDetail(failedToday, translate)}
          />
        ) : null}
        {showSchools ? (
          <Alert
            href="/admin/organisations"
            tone="reward"
            title={translate("admin.seatLimitTitle")}
          />
        ) : null}
        {showSchools ? (
          <Alert href="/admin/organisations" tone="sky" title={translate("admin.contractsTitle")} />
        ) : null}
      </Panel>
    ),
  };

  return (
    <AdminPage
      icon="overview"
      description={translate("admin.pageInfo.overview")}
      title={translate("admin.overview")}
      actions={
        <>
          <WidgetsMenu
            widgets={OVERVIEW_WIDGETS.filter((widget) => allowed[widget.id])}
            hidden={dashboard.hidden}
            onToggle={dashboard.toggle}
            onReset={dashboard.customised ? () => dashboard.reset() : undefined}
          />
          {showCreateSchool ? (
            <AdminButtonLink href="/admin/organisations">
              {translate("admin.createSchool")}
            </AdminButtonLink>
          ) : null}
        </>
      }
    >
      {showSchoolPortal ? (
        <Panel className="flex flex-col items-start gap-3 p-4.5">
          <p className="text-body">{translate("admin.schoolPortalNote")}</p>
          <AdminButtonLink href="/school">{translate("admin.openSchoolPortal")}</AdminButtonLink>
        </Panel>
      ) : dashboard.ready ? (
        <DashboardGrid
          label={translate("admin.dashboardWidgets")}
          onMove={dashboard.move}
          onHide={(id) => dashboard.toggle(id as OverviewWidget, false)}
          items={dashboard.layout
            .filter((item) => !item.hidden && allowed[item.id])
            .map((item) => ({
              ...item,
              name: translate(
                OVERVIEW_WIDGETS.find((widget) => widget.id === item.id)?.label ?? "admin.widgets",
              ),
              content: widgets[item.id],
            }))}
        />
      ) : null}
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
