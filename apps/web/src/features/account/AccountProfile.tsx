"use client";

import { QueryGate } from "@/components/admin/QueryGate";
import { useMessages } from "@/lib/locale";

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
            </div>
          ) : null}
          <ProfileForm key={data.user.id} user={data.user} />
          <SignInMethods user={data.user} />
        </div>
      ) : null}
    </QueryGate>
  );
}
