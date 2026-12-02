import type { components } from "@keoshaa/api-client";
import type { Locale } from "@keoshaa/i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useApi } from "@/features/session/use-api";
import { keys } from "@/lib/query";

import type { Profile } from "./api";

export type KindPreferences = components["schemas"]["KindPreferences"];
export type Channel = components["schemas"]["Channel"];
export type Mode = components["schemas"]["Mode"];
export type PreferenceChange = components["schemas"]["PreferenceChange"];

const MOCK_PREFS: KindPreferences[] = [
  {
    kind: "guardian_request",
    description: "Someone asks to be your parent",
    mandatory: true,
    channels: [{ channel: "in_app", mode: "instant", allowed_modes: ["instant"] }],
  },
  {
    kind: "study_reminder",
    description: "Time to study",
    mandatory: false,
    channels: [
      { channel: "in_app", mode: "daily", allowed_modes: ["instant", "daily", "off"] },
      { channel: "sms", mode: "off", allowed_modes: ["daily", "off"] },
    ],
  },
];

/** Saves the language on the account so emails and texts follow the app. */
export function useSaveLocale() {
  const api = useApi();
  return useMutation({
    mutationFn: async (locale: Locale) => {
      if (api) await api.PATCH("/api/v1/me", { body: { locale } });
    },
  });
}

export function useSaveDataSaver() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (dataSaver: boolean): Promise<boolean> => {
      if (!api) return dataSaver;
      const { data } = await api.PUT("/api/v1/me/study-preferences", {
        body: { data_saver: dataSaver },
      });
      return data?.data.data_saver ?? dataSaver;
    },
    onMutate: (dataSaver) => {
      const before = queryClient.getQueryData<Profile>(keys.me);
      queryClient.setQueryData<Profile>(keys.me, (me) => (me ? { ...me, dataSaver } : me));
      return { before };
    },
    onError: (_error, _value, context) => {
      if (context?.before) queryClient.setQueryData(keys.me, context.before);
    },
    onSuccess: (dataSaver) =>
      queryClient.setQueryData<Profile>(keys.me, (me) => (me ? { ...me, dataSaver } : me)),
  });
}

export function useNotificationPrefs() {
  const api = useApi();
  return useQuery({
    queryKey: keys.notificationPrefs,
    staleTime: 60_000,
    queryFn: async (): Promise<KindPreferences[]> => {
      if (!api) return MOCK_PREFS;
      const { data } = await api.GET("/api/v1/notifications/preferences");
      return data?.data ?? [];
    },
  });
}

const applyChange = (kinds: KindPreferences[], change: PreferenceChange): KindPreferences[] =>
  kinds.map((kind) =>
    kind.kind !== change.kind
      ? kind
      : {
          ...kind,
          channels: kind.channels.map((item) =>
            item.channel === change.channel ? { ...item, mode: change.mode } : item,
          ),
        },
  );

/** Saves one choice as soon as it is tapped; the old choice comes back if saving fails. */
export function useSaveNotificationPref() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (change: PreferenceChange): Promise<KindPreferences[] | null> => {
      if (!api) return null;
      const { data } = await api.PUT("/api/v1/notifications/preferences", {
        body: { changes: [change] },
      });
      return data?.data ?? null;
    },
    onMutate: (change) => {
      const before = queryClient.getQueryData<KindPreferences[]>(keys.notificationPrefs);
      queryClient.setQueryData<KindPreferences[]>(keys.notificationPrefs, (kinds) =>
        kinds ? applyChange(kinds, change) : kinds,
      );
      return { before };
    },
    onError: (_error, _change, context) => {
      if (context?.before) queryClient.setQueryData(keys.notificationPrefs, context.before);
    },
    onSuccess: (saved) => {
      if (saved) queryClient.setQueryData(keys.notificationPrefs, saved);
    },
  });
}
