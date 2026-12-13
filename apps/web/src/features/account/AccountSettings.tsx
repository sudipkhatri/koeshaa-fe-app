"use client";

import { useState } from "react";

import { QueryGate } from "@/components/admin/QueryGate";
import { PageTabs } from "@/components/admin/PageTabs";
import { useMessages } from "@/lib/locale";

import type { AccountSection } from "./AccountTabs";
import { AccountProfile } from "./AccountProfile";
import { AuthenticatorPanel } from "./AuthenticatorPanel";
import { useMe } from "./api";
import { CloseAccount } from "./CloseAccount";
import { DevicesPanel } from "./DevicesPanel";
import { useNotificationStream } from "./notification-stream";
import { useUnreadCount } from "./notifications-api";
import { NotificationList } from "./NotificationList";
import { NotificationPreferences } from "./NotificationPreferences";
import { PasswordForm } from "./PasswordForm";

const FIRST_TAB: Record<AccountSection, string> = {
  profile: "profile",
  security: "password",
  notifications: "inbox",
};

/** Every account setting as a section list beside its panel; session handlers come from the shell so it can clear its own state. */
export function AccountSettings({
  section = "profile",
  onClosed,
  onSignOutEverywhere,
}: {
  /** Which tab opens first, from the account route. */
  section?: AccountSection;
  /** The account is closed and every session already ended on the server. */
  onClosed: () => void;
  onSignOutEverywhere: () => Promise<unknown>;
}) {
  const { translate } = useMessages();
  const me = useMe();
  const data = me.data;
  const [tab, setTab] = useState(FIRST_TAB[section]);
  const live = useNotificationStream();
  const unread = useUnreadCount().data ?? 0;
  return (
    <QueryGate
      query={me}
      isEmpty={false}
      emptyTitle="state.errorTitle"
      emptyMessage="state.errorMessage"
    >
      {data ? (
        <div className="flex flex-col gap-6">
          <PageTabs
            orientation="vertical"
            label={translate("account.myAccount")}
            value={tab}
            onChange={setTab}
            tabs={[
              {
                id: "profile",
                label: translate("account.profile"),
                icon: "user",
                panel: <AccountProfile />,
              },
              {
                id: "password",
                label: translate("account.tabs.password"),
                icon: "lock",
                panel: <PasswordForm />,
              },
              {
                id: "authenticator",
                label: translate("account.tabs.authenticator"),
                icon: "roles",
                hint: translate(data.mfa_enabled ? "account.tabs.on" : "account.tabs.off"),
                panel: (
                  <AuthenticatorPanel
                    mfaEnabled={data.mfa_enabled}
                    canDisable={data.account_type !== "staff"}
                  />
                ),
              },
              {
                id: "devices",
                label: translate("account.tabs.devices"),
                icon: "device",
                panel: <DevicesPanel onSignOutEverywhere={onSignOutEverywhere} />,
              },
              {
                id: "notificationSettings",
                label: translate("account.tabs.notificationSettings"),
                icon: "bell",
                panel: <NotificationPreferences />,
              },
              {
                id: "inbox",
                label: translate("account.tabs.inbox"),
                icon: "bell",
                hint: unread > 0 ? String(unread) : undefined,
                hintTone: "alert",
                panel: <NotificationList live={live} />,
              },
              {
                id: "close",
                label: translate("account.tabs.close"),
                icon: "trash",
                danger: true,
                panel: (
                  <CloseAccount
                    canUseCode={data.user.identifiers.some((item) => item.kind !== "username")}
                    onClosed={onClosed}
                  />
                ),
              },
            ]}
          />
        </div>
      ) : null}
    </QueryGate>
  );
}
