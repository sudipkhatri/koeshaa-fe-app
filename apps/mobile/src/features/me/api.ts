import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { identifierForApi } from "@/features/auth/identifier";
import { useApi } from "@/features/session/use-api";
import { keys } from "@/lib/query";

export type IdentifierKind = "phone" | "email" | "username" | "google";

export interface SignInMethod {
  id: string;
  kind: IdentifierKind;
  value: string;
  verified: boolean;
}

export interface Profile {
  id: string;
  name: string;
  role: "student" | "parent" | "staff";
  /** From `/me`; Home nudges use `GET /me/prompts` instead. */
  secondDeviceNotice: boolean;
  /** Terms or privacy the person has not agreed to in their current version. */
  missingConsents: string[];
  identifiers: SignInMethod[];
  /** Staff authenticator MFA; gates recovery-code minting. */
  mfaEnabled: boolean;
  /** Smaller pictures and no video unless asked (`PUT /me/study-preferences`). */
  dataSaver: boolean;
}

export interface Device {
  id: string;
  name: string;
  /** ISO time the device was last used. */
  lastSeenAt: string;
  isThisDevice: boolean;
}

const MOCK_IDENTIFIERS: SignInMethod[] = [
  { id: "id-phone", kind: "phone", value: "+9779800000002", verified: true },
  { id: "id-email", kind: "email", value: "asha@example.com", verified: true },
];

const MOCK_PROFILE: Profile = {
  id: "demo",
  name: "Aarav",
  role: "student",
  secondDeviceNotice: true,
  missingConsents: [],
  identifiers: MOCK_IDENTIFIERS,
  mfaEnabled: false,
  dataSaver: false,
};

const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
const DAY = 86_400_000;
const mockDevices = (): Device[] => [
  { id: "d1", name: "Redmi 12C", lastSeenAt: ago(0), isThisDevice: true },
  { id: "d2", name: "Samsung Galaxy A14", lastSeenAt: ago(DAY), isThisDevice: false },
  { id: "d3", name: "Tecno Spark 10", lastSeenAt: ago(3 * DAY), isThisDevice: false },
];

/** Prefer `account_type` from `/me`; else infer member role from date of birth. */
const roleOf = (
  user: { account_kind: string; date_of_birth: string | null },
  accountType: string | null,
): Profile["role"] => {
  if (accountType === "student" || accountType === "parent" || accountType === "staff") {
    return accountType;
  }
  return user.account_kind === "staff" ? "staff" : user.date_of_birth ? "student" : "parent";
};

function mapIdentifiers(
  items: readonly {
    id: string;
    kind: IdentifierKind;
    value: string;
    verified_at: string | null;
  }[],
): SignInMethod[] {
  return items.map((item) => ({
    id: item.id,
    kind: item.kind,
    value: item.value,
    verified: item.verified_at !== null,
  }));
}

export function useProfile() {
  const api = useApi();
  return useQuery({
    queryKey: keys.me,
    staleTime: 60_000,
    queryFn: async (): Promise<Profile> => {
      if (!api) return MOCK_PROFILE;
      const { data } = await api.GET("/api/v1/me");
      const me = data?.data;
      if (!me) throw new Error("Empty /me response");
      return {
        id: me.user.id,
        name: me.user.name,
        role: roleOf(me.user, me.account_type),
        secondDeviceNotice: me.second_device_notice ?? false,
        missingConsents: me.missing_consents,
        identifiers: mapIdentifiers(me.user.identifiers),
        mfaEnabled: me.mfa_enabled,
        dataSaver: me.data_saver ?? false,
      };
    },
  });
}

export function useDevices() {
  const api = useApi();
  return useQuery({
    queryKey: keys.devices,
    staleTime: 30_000,
    queryFn: async (): Promise<Device[]> => {
      if (!api) return mockDevices();
      const { data } = await api.GET("/api/v1/me/devices");
      return (data?.data ?? []).map((d) => ({
        id: d.id,
        name: d.name,
        lastSeenAt: d.last_seen_at,
        isThisDevice: d.current,
      }));
    },
  });
}

export function useRemoveDevice() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (api) {
        await api.DELETE("/api/v1/me/devices/{device_id}", {
          params: { path: { device_id: id } },
        });
      } else {
        queryClient.setQueryData<Device[]>(keys.devices, (list) =>
          list?.filter((d) => d.id !== id),
        );
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.devices }),
  });
}

export function useUpdateName() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      const trimmed = name.trim();
      if (api) await api.PATCH("/api/v1/me", { body: { name: trimmed } });
      queryClient.setQueryData<Profile>(keys.me, (me) => (me ? { ...me, name: trimmed } : me));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.me, exact: true }),
  });
}

export type CloseProof = { password: string } | { code: string };

export function useSendCloseCode() {
  const api = useApi();
  return useMutation({
    mutationFn: async () => {
      if (!api) return { sentTo: "asha@example.com", expiresIn: 600 };
      const { data } = await api.POST("/api/v1/me/close/code");
      const sent = data?.data;
      if (!sent) throw new Error("Empty close code response");
      return { sentTo: sent.sent_to, expiresIn: sent.expires_in };
    },
  });
}

export function useCloseAccount() {
  const api = useApi();
  return useMutation({
    mutationFn: async (proof: CloseProof) => {
      if (api) await api.POST("/api/v1/me/close", { body: proof });
    },
  });
}

export function useChangePassword() {
  const api = useApi();
  return useMutation({
    mutationFn: async (input: { currentPassword: string; newPassword: string }) => {
      if (api) {
        await api.POST("/api/v1/me/password", {
          body: { current_password: input.currentPassword, new_password: input.newPassword },
        });
      }
    },
  });
}

export function useSendIdentifierCode() {
  const api = useApi();
  return useMutation({
    mutationFn: async (raw: string) => {
      const identifier = identifierForApi(raw);
      if (!api) return { sentTo: identifier, expiresIn: 600 };
      const { data } = await api.POST("/api/v1/me/identifiers/code", {
        body: { identifier },
      });
      const sent = data?.data;
      if (!sent) throw new Error("Empty identifier code response");
      return { sentTo: sent.sent_to, expiresIn: sent.expires_in };
    },
  });
}

export function useAddIdentifier() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      identifier: string;
      code: string;
      currentPassword: string;
      /** Swap this phone or email for the new one instead of adding. */
      replaceId?: string;
    }) => {
      const identifier = identifierForApi(input.identifier);
      if (!api) {
        const id = `mock-${Date.now()}`;
        const kind = identifier.includes("@") ? "email" : "phone";
        queryClient.setQueryData<Profile>(keys.me, (me) =>
          me
            ? {
                ...me,
                identifiers: [
                  ...me.identifiers.filter((item) => item.id !== input.replaceId),
                  { id, kind, value: identifier, verified: true },
                ],
              }
            : me,
        );
        return;
      }
      if (input.replaceId) {
        await api.POST("/api/v1/me/identifiers/replace", {
          body: {
            replace_id: input.replaceId,
            identifier,
            code: input.code,
            current_password: input.currentPassword,
          },
        });
        return;
      }
      await api.POST("/api/v1/me/identifiers", {
        body: {
          identifier,
          code: input.code,
          current_password: input.currentPassword,
        },
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.me, exact: true }),
  });
}

export function useRemoveIdentifier() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; currentPassword: string }) => {
      if (api) {
        await api.DELETE("/api/v1/me/identifiers/{identifier_id}", {
          params: { path: { identifier_id: input.id } },
          body: { current_password: input.currentPassword },
        });
      } else {
        queryClient.setQueryData<Profile>(keys.me, (me) =>
          me ? { ...me, identifiers: me.identifiers.filter((item) => item.id !== input.id) } : me,
        );
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.me, exact: true }),
  });
}

/** Staff MFA: mint a fresh set of recovery codes (shown once). */
export function useMintRecoveryCodes() {
  const api = useApi();
  return useMutation({
    mutationFn: async (code: string): Promise<string[]> => {
      if (!api) {
        return Array.from({ length: 10 }, (_, i) => `DEMO-${100000 + i}`);
      }
      const { data } = await api.POST("/api/v1/me/mfa/recovery-codes", {
        body: { code },
      });
      const codes = data?.data;
      if (!codes?.length) throw new Error("Empty recovery codes response");
      return codes;
    },
  });
}

export function useSetupMfa() {
  const api = useApi();
  return useMutation({
    mutationFn: async (
      currentPassword: string,
    ): Promise<{ secret: string; otpauthUri: string }> => {
      if (!api) return { secret: "JBSWY3DPEHPK3PXP", otpauthUri: "otpauth://totp/Keoshaa:demo" };
      const { data } = await api.POST("/api/v1/me/mfa/setup", {
        body: { current_password: currentPassword },
      });
      const setup = data?.data;
      if (!setup) throw new Error("Empty MFA setup response");
      return { secret: setup.secret, otpauthUri: setup.otpauth_uri };
    },
  });
}

export function useEnableMfa() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (code: string): Promise<string[]> => {
      if (!api) return Array.from({ length: 10 }, (_, i) => `DEMO-${100000 + i}`);
      const { data } = await api.POST("/api/v1/me/mfa/enable", { body: { code } });
      const codes = data?.data?.recovery_codes;
      if (!codes?.length) throw new Error("Empty MFA enable response");
      return codes;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: keys.me, exact: true }),
  });
}

export function useDisableMfa() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: { password?: string | null; code?: string | null }): Promise<void> => {
      if (!api) return;
      await api.POST("/api/v1/me/mfa/disable", { body });
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: keys.me, exact: true }),
  });
}
