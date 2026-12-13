"use client";

import type { components } from "@keoshaa/api-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { requireData } from "@/lib/pagination";
import { api } from "@/lib/api";

import { accountKeys } from "./api";
import type { CloseValues, PasswordChangeValues } from "./schemas";

export type Device = components["schemas"]["DeviceRead"];

const DEVICES_STALE_MS = 15_000;
const devicesKey = ["me", "devices"] as const;

export function useDevices() {
  return useQuery({
    queryKey: devicesKey,
    staleTime: DEVICES_STALE_MS,
    queryFn: async (): Promise<Device[]> => {
      const { data } = await api.GET("/api/v1/me/devices");
      return requireData(data);
    },
  });
}

export function useSignOutDevice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (deviceId: string): Promise<void> => {
      await api.DELETE("/api/v1/me/devices/{device_id}", {
        params: { path: { device_id: deviceId } },
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: devicesKey }),
  });
}

export function useChangePassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: PasswordChangeValues): Promise<void> => {
      await api.POST("/api/v1/me/password", {
        body: { current_password: values.currentPassword, new_password: values.newPassword },
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: devicesKey }),
  });
}

export function useSendCloseCode() {
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.POST("/api/v1/me/close/code");
      return requireData(data);
    },
  });
}

export function useCloseAccount() {
  return useMutation({
    mutationFn: async (values: CloseValues): Promise<void> => {
      await api.POST("/api/v1/me/close", {
        body:
          values.method === "code"
            ? { code: values.secret, password: null }
            : { password: values.secret, code: null },
      });
    },
  });
}

export function useNewRecoveryCodes() {
  return useMutation({
    mutationFn: async (code: string): Promise<string[]> => {
      const { data } = await api.POST("/api/v1/me/mfa/recovery-codes", { body: { code } });
      return requireData(data);
    },
  });
}

type MfaSetup = components["schemas"]["MfaSetupRead"];
type MfaEnabled = components["schemas"]["MfaEnabledRead"];

export function useSetupMfa() {
  return useMutation({
    mutationFn: async (currentPassword: string): Promise<MfaSetup> => {
      const { data } = await api.POST("/api/v1/me/mfa/setup", {
        body: { current_password: currentPassword },
      });
      return requireData(data);
    },
  });
}

export function useEnableMfa() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (code: string): Promise<MfaEnabled> => {
      const { data } = await api.POST("/api/v1/me/mfa/enable", { body: { code } });
      return requireData(data);
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: accountKeys.me, exact: true }),
  });
}

export function useDisableMfa() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: { password?: string | null; code?: string | null }): Promise<void> => {
      await api.POST("/api/v1/me/mfa/disable", { body });
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: accountKeys.me, exact: true }),
  });
}
