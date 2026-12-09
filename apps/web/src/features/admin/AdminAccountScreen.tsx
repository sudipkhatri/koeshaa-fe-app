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

import { AdminPage } from "@/components/admin/AdminPage";
import { clearViewSession } from "@/features/accounts";

export function AdminAccountScreen({ section }: { section: AccountSection }) {
  const { translate } = useMessages();
  const session = useSession();
  return (
    <AdminPage
      icon="user"
      description={translate("admin.pageInfo.myAccount")}
      title={translate(accountSectionTitle(section))}
      tabs={<AccountTabs base="/admin/account" current={section} />}
      gap="gap-5"
    >
      {section === "profile" ? <AccountProfile /> : null}
      {section === "security" ? (
        <AccountSecurity
          onClosed={() => {
            clearViewSession();
            session.endLocally();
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
