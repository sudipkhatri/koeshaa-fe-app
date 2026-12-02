"use client";

import { QueryGate } from "@/features/admin/QueryGate";

import { AuthenticatorPanel } from "./AuthenticatorPanel";
import { useMe } from "./api";
import { CloseAccount } from "./CloseAccount";
import { DevicesPanel } from "./DevicesPanel";
import { PasswordForm } from "./PasswordForm";

/** The security page body; sign-out handlers come from the shell so it can clear its own state. */
export function AccountSecurity({
  onSignOut,
  onSignOutEverywhere,
}: {
  onSignOut: () => void;
  onSignOutEverywhere: () => Promise<unknown>;
}) {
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
        <div className="flex flex-wrap items-start gap-5">
          <div className="flex min-w-0 grow-2 basis-110 flex-col gap-5">
            <PasswordForm />
            <DevicesPanel onSignOutEverywhere={onSignOutEverywhere} />
            <CloseAccount
              hasEmail={data.user.identifiers.some((item) => item.kind === "email")}
              onClosed={onSignOut}
            />
          </div>
          <div className="min-w-0 grow basis-70">
            <AuthenticatorPanel mfaEnabled={data.mfa_enabled} />
          </div>
        </div>
      ) : null}
    </QueryGate>
  );
}
