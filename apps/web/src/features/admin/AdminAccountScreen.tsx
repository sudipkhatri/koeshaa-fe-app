"use client";

import { Avatar } from "@/components/admin/Avatar";
import { AccountSettings, useMe, type AccountSection } from "@/features/account";
import { useSession } from "@/features/session";
import { useMessages } from "@/lib/locale";

import { AdminPage } from "@/components/admin/AdminPage";
import { clearViewSession } from "@/features/accounts";

export function AdminAccountScreen({ section }: { section: AccountSection }) {
  const { translate } = useMessages();
  const session = useSession();
  const name = useMe().data?.user.name;
  return (
    <AdminPage
      icon="user"
      leading={name ? <Avatar name={name} size="lg" /> : undefined}
      description={translate("admin.pageInfo.myAccount")}
      title={translate("account.myAccount")}
      gap="gap-6"
    >
      <AccountSettings
        section={section}
        onClosed={() => {
          clearViewSession();
          session.endLocally();
        }}
        onSignOutEverywhere={async () => {
          clearViewSession();
          return session.signOutEverywhere();
        }}
      />
    </AdminPage>
  );
}
