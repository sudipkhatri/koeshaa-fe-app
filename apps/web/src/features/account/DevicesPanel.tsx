"use client";

import { useTable } from "@tanstack/react-table";
import { useMemo, useState } from "react";

import { DataTable, dataTableFeatures } from "@/components/ui/data-table";
import { AdminButton } from "@/components/admin/AdminButton";
import { QueryGate } from "@/components/admin/QueryGate";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { FormAlert } from "@/components/admin/FormAlert";
import { deviceColumns } from "./device-columns";
import { useDevices, useSignOutDevice, type Device } from "./security-api";

const noDevices: Device[] = [];

export function DevicesPanel({
  onSignOutEverywhere,
}: {
  onSignOutEverywhere: () => Promise<unknown>;
}) {
  const { locale, translate } = useMessages();
  const devices = useDevices();
  const signOut = useSignOutDevice();
  const [confirming, setConfirming] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const failure = signOut.error
    ? errorMessage(signOut.error, translate, (seconds) => formatRetryTime(seconds, locale))
    : undefined;

  const columns = useMemo(
    () =>
      deviceColumns({
        locale,
        translate,
        signingOutId: signOut.isPending ? (signOut.variables ?? null) : null,
        onSignOut: (device) => signOut.mutate(device.id),
      }),
    [locale, signOut, translate],
  );
  const table = useTable({
    features: dataTableFeatures,
    data: devices.data ?? noDevices,
    columns,
    getRowId: (row) => row.id,
  });

  return (
    <section className="overflow-hidden rounded-xl border border-admin-border bg-admin-surface">
      <div className="flex flex-wrap items-center gap-3 border-b border-admin-rule px-6 py-4">
        <div className="flex min-w-0 grow flex-col gap-0.5">
          <h2 className="text-body font-semibold">{translate("account.devicesTitle")}</h2>
          <p className="text-caption text-admin-soft">{translate("account.devicesBody")}</p>
        </div>
        <AdminButton
          tone="dangerQuiet"
          aria-expanded={confirming}
          onClick={() => setConfirming((open) => !open)}
        >
          {translate("account.signOutEverywhere")}
        </AdminButton>
      </div>
      {confirming ? (
        <div
          role="alertdialog"
          aria-label={translate("account.everywhereTitle")}
          className="flex flex-col gap-3 border-b border-admin-rule bg-admin-danger-soft px-6 py-4"
        >
          <p className="font-semibold">{translate("account.everywhereTitle")}</p>
          <p className="text-caption">{translate("account.everywhereBody")}</p>
          <div className="flex flex-wrap gap-2.5">
            <AdminButton tone="quiet" onClick={() => setConfirming(false)}>
              {translate("account.cancel")}
            </AdminButton>
            <AdminButton
              tone="danger"
              pending={leaving}
              onClick={() => {
                setLeaving(true);
                void onSignOutEverywhere().finally(() => setLeaving(false));
              }}
            >
              {translate("account.signOutEverywhere")}
            </AdminButton>
          </div>
        </div>
      ) : null}
      <QueryGate
        query={devices}
        isEmpty={false}
        emptyTitle="state.errorTitle"
        emptyMessage="state.errorMessage"
      >
        <DataTable table={table} bare minWidth="min-w-150" roomy />
      </QueryGate>
      <div className="flex flex-col gap-2 border-t border-admin-rule px-6 py-3.5">
        <FormAlert message={failure} />
        <p className="text-caption text-admin-soft">{translate("account.devicesFoot")}</p>
      </div>
    </section>
  );
}
