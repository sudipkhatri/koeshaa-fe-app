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

import { SchoolPage } from "./SchoolPage";

export function SchoolAccountScreen({
  organisationId,
  section,
}: {
  organisationId: string;
  section: AccountSection;
}) {
  const { translate } = useMessages();
  const session = useSession();
  return (
    <SchoolPage
      title={translate(accountSectionTitle(section))}
      tabs={<AccountTabs base={`/school/${organisationId}/account`} current={section} />}
    >
      {section === "profile" ? <AccountProfile /> : null}
      {section === "security" ? (
        <AccountSecurity
          onSignOut={() => void session.signOut()}
          onSignOutEverywhere={() => session.signOutEverywhere()}
        />
      ) : null}
      {section === "notifications" ? <AccountNotifications /> : null}
    </SchoolPage>
  );
}
