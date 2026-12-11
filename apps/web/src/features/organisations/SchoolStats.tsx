"use client";

import { useMessages } from "@/lib/locale";

import { useOrganisationSeats } from "./organisation-seats-api";

/** The three figures across the top of a school: seats used, seats left and the year. */
export function SchoolStats({ organisationId }: { organisationId: string }) {
  const { translate } = useMessages();
  const seats = useOrganisationSeats(organisationId, true);
  const data = seats.data;
  if (!data) return null;
  const share = data.seats > 0 ? Math.min(100, Math.round((data.used / data.seats) * 100)) : 0;
  const tight = share >= 90;
  return (
    <section className="grid gap-6 sm:grid-cols-3">
      <div className="rounded-2xl bg-admin-surface p-5.5 shadow-soft">
        <p className="text-caption text-admin-soft">{translate("admin.seatsUsed")}</p>
        <p className="mt-1.5 text-greeting font-bold">
          {data.used} <span className="text-body font-medium text-admin-soft">/ {data.seats}</span>
        </p>
        <div className="mt-3 h-1.5 rounded-full bg-admin-chip">
          <div
            className={`h-1.5 rounded-full ${tight ? "bg-reward" : "bg-primary"}`}
            style={{ width: `${share}%` }}
          />
        </div>
      </div>
      <div className="rounded-2xl bg-admin-surface p-5.5 shadow-soft">
        <p className="text-caption text-admin-soft">{translate("admin.seatsLeft")}</p>
        <p className={`mt-1.5 text-greeting font-bold ${tight ? "text-admin-warn-ink" : ""}`}>
          {data.free}
        </p>
      </div>
      <div className="rounded-2xl bg-admin-surface p-5.5 shadow-soft">
        <p className="text-caption text-admin-soft">{translate("admin.academicYear")}</p>
        <p className="mt-1.5 text-greeting font-bold">{data.academic_year?.label ?? "—"}</p>
      </div>
    </section>
  );
}
