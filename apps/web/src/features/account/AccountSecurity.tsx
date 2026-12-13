"use client";

import { QueryGate } from "@/components/admin/QueryGate";

import { AuthenticatorPanel } from "./AuthenticatorPanel";
import { useMe } from "./api";
import { CloseAccount } from "./CloseAccount";
import { DevicesPanel } from "./DevicesPanel";
import { PasswordForm } from "./PasswordForm";

/** The security page body; session handlers come from the shell so it can clear its own state. */
export function AccountSecurity({
  onClosed,
  onSignOutEverywhere,
}: {
  /** The account is closed and every session already ended on the server. */
  onClosed: () => void;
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
              canUseCode={data.user.identifiers.some((item) => item.kind !== "username")}
              onClosed={onClosed}
            />
          </div>
          <div className="min-w-0 grow basis-70">
            <AuthenticatorPanel
              mfaEnabled={data.mfa_enabled}
              canDisable={data.account_type !== "staff"}
            />
          </div>
        </div>
      ) : null}
    </QueryGate>
  );
}
