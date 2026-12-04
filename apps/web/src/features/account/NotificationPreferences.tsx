"use client";

import { useState } from "react";

import { StatusPill } from "@/components/ui/StatusPill";
import { AdminButton } from "@/components/admin/AdminButton";
import { QueryGate } from "@/components/admin/QueryGate";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { AccountCard } from "./AccountCard";
import { FormAlert } from "@/components/admin/FormAlert";
import {
  usePreferences,
  useSavePreferences,
  type Channel,
  type KindPreferences,
  type Mode,
  type PreferenceChange,
} from "./notifications-api";

const CHANNEL_ORDER: readonly Channel[] = ["in_app", "email", "sms", "webhook"];

const cellKey = (kind: string, channel: Channel) => `${kind}|${channel}`;

export function NotificationPreferences() {
  const { translate } = useMessages();
  const preferences = usePreferences();
  return (
    <AccountCard title={translate("account.prefsTitle")} body={translate("account.prefsBody")}>
      <p className="text-caption text-admin-soft">{translate("account.prefsOffNote")}</p>
      <QueryGate
        query={preferences}
        isEmpty={preferences.data?.length === 0}
        emptyTitle="account.emptyPrefs"
        emptyMessage="account.emptyPrefsBody"
        inset
      >
        {preferences.data ? <PreferencesGrid kinds={preferences.data} /> : null}
      </QueryGate>
    </AccountCard>
  );
}

function PreferencesGrid({ kinds }: { kinds: KindPreferences[] }) {
  const { locale, translate } = useMessages();
  const save = useSavePreferences();
  const [draft, setDraft] = useState<Record<string, Mode>>({});
  const channels = CHANNEL_ORDER.filter((channel) =>
    kinds.some((kind) => kind.channels.some((item) => item.channel === channel)),
  );
  const changes: PreferenceChange[] = kinds.flatMap((kind) =>
    kind.channels.flatMap((item) => {
      const chosen = draft[cellKey(kind.kind, item.channel)];
      return chosen && chosen !== item.mode
        ? [{ kind: kind.kind, channel: item.channel, mode: chosen }]
        : [];
    }),
  );
  const failure = save.error
    ? errorMessage(save.error, translate, (seconds) => formatRetryTime(seconds, locale))
    : undefined;

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-x-auto">
        <table className="w-full min-w-150 text-left">
          <thead>
            <tr className="border-b border-admin-rule text-micro font-semibold tracking-widest text-admin-soft uppercase">
              <th scope="col" className="py-2.5 pr-4">
                {translate("account.kind")}
              </th>
              {channels.map((channel) => (
                <th key={channel} scope="col" className="px-2 py-2.5">
                  {translate(`account.channel.${channel}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {kinds.map((kind) => (
              <tr key={kind.kind} className="border-b border-admin-rule last:border-b-0">
                <th scope="row" className="py-3 pr-4 align-top font-normal">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{kind.description}</span>
                    {kind.mandatory ? (
                      <StatusPill tone="quiet">{translate("account.alwaysOn")}</StatusPill>
                    ) : null}
                  </span>
                  <code className="text-micro text-admin-soft">{kind.kind}</code>
                </th>
                {channels.map((channel) => {
                  const item = kind.channels.find((entry) => entry.channel === channel);
                  if (!item || item.allowed_modes.length === 0) {
                    return (
                      <td
                        key={channel}
                        className="px-2 py-3 align-top text-caption text-admin-faint"
                      >
                        {translate("account.notAvailable")}
                      </td>
                    );
                  }
                  const key = cellKey(kind.kind, channel);
                  const mode = draft[key] ?? item.mode;
                  const modes = item.allowed_modes.includes(item.mode)
                    ? item.allowed_modes
                    : [item.mode, ...item.allowed_modes];
                  return (
                    <td key={channel} className="px-2 py-3 align-top">
                      {kind.mandatory ? (
                        <span className="text-caption font-medium">
                          {translate(`account.mode.${item.mode}`)}
                        </span>
                      ) : (
                        <select
                          aria-label={translate("account.channelFor", {
                            channel: translate(`account.channel.${channel}`),
                            kind: kind.description,
                          })}
                          value={mode}
                          onChange={(event) =>
                            setDraft((current) => ({
                              ...current,
                              [key]: event.target.value as Mode,
                            }))
                          }
                          className="min-h-12 cursor-pointer rounded-lg border border-admin-border bg-admin-surface px-2.5 text-small text-admin-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:h-9 md:min-h-0"
                        >
                          {modes.map((choice) => (
                            <option key={choice} value={choice}>
                              {translate(`account.mode.${choice}`)}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-caption text-admin-soft">{translate("account.prefsFoot")}</p>
      <FormAlert message={failure} />
      {save.isSuccess && changes.length === 0 ? (
        <p role="status" className="text-caption text-admin-soft">
          {translate("account.prefsSaved")}
        </p>
      ) : null}
      <div>
        <AdminButton
          pending={save.isPending}
          disabled={changes.length === 0}
          onClick={() => {
            save.mutate(changes, { onSuccess: () => setDraft({}) });
          }}
        >
          {translate("account.savePrefs")}
        </AdminButton>
      </div>
    </div>
  );
}
