"use client";

import {
  AccountNotifications,
  AccountProfile,
  AccountSecurity,
  AccountTabs,
  accountSectionTitle,
  type AccountSection,
} from "@/features/account";
import { useSession } from "@/features/session";
import { useMessages } from "@/lib/locale";

import { AdminPage } from "./AdminPage";
import { clearViewSession } from "./view-session";

export function AdminAccountScreen({ section }: { section: AccountSection }) {
  const { translate } = useMessages();
  const session = useSession();
  return (
    <AdminPage
      title={translate(accountSectionTitle(section))}
      tabs={<AccountTabs base="/admin/account" current={section} />}
      gap="gap-5"
    >
      {section === "profile" ? <AccountProfile /> : null}
      {section === "security" ? (
        <AccountSecurity
          onSignOut={() => {
            clearViewSession();
            void session.signOut();
          }}
          onSignOutEverywhere={async () => {
            clearViewSession();
            return session.signOutEverywhere();
          }}
        />
      ) : null}
      {section === "notifications" ? <AccountNotifications /> : null}
    </AdminPage>
  );
}
