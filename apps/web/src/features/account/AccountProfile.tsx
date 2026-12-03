"use client";

import { ApiNote } from "@/components/admin/ApiNote";
import { QueryGate } from "@/components/admin/QueryGate";
import { useMessages } from "@/lib/locale";

import { AccountFacts } from "./AccountFacts";
import { useMe } from "./api";
import { ProfileForm } from "./ProfileForm";
import { SignInMethods } from "./SignInMethods";

/** The profile page body; the shell around it comes from the admin or school route. */
export function AccountProfile() {
  const { translate } = useMessages();
  const me = useMe();
  const data = me.data;

  return (
    <QueryGate
      query={me}
      isEmpty={false}
      emptyTitle="state.errorTitle"
      emptyMessage="state.errorMessage"
    >
      {data ? (
        <div className="flex flex-col gap-5">
          {data.missing_consents.length > 0 ? (
            <div className="flex flex-col gap-3">
              <div
                role="status"
                className="rounded-xl border border-reward bg-reward-tint px-5 py-4 text-on-reward-tint"
              >
                <p className="font-semibold">{translate("account.consentTitle")}</p>
                <p className="text-caption">
                  {translate("account.consentBody", {
                    documents: data.missing_consents.join(", "),
                  })}
                </p>
              </div>
              <ApiNote what={translate("account.consentApiNote")} />
            </div>
          ) : null}
          <div className="flex flex-wrap items-start gap-5">
            <div className="flex min-w-0 grow-2 basis-110 flex-col gap-5">
              <ProfileForm key={data.user.id} user={data.user} />
              <SignInMethods user={data.user} />
            </div>
            <div className="min-w-0 grow basis-70">
              <AccountFacts me={data} />
            </div>
          </div>
        </div>
      ) : null}
    </QueryGate>
  );
}
