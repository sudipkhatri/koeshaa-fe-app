"use client";

import { AccountSettings, type AccountSection } from "@/features/account";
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
      icon="user"
      description={translate("school.pageInfo.schoolAccount")}
      title={translate("account.myAccount")}
    >
      <AccountSettings
        section={section}
        onClosed={() => session.endLocally()}
        onSignOutEverywhere={() => session.signOutEverywhere()}
      />
    </SchoolPage>
  );
}
