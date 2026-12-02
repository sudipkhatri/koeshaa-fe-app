import { Pressable, View } from "react-native";

import { Banner, Card, StateView, Text, useQueryStateKind } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { errorMessage } from "@/lib/errors";
import { useLocale } from "@/lib/locale";

import {
  useNotificationPrefs,
  useSaveNotificationPref,
  type Channel,
  type KindPreferences,
  type Mode,
} from "./settings-api";

/** Webhooks are for staff integrations, not something a learner sets on a phone. */
const PHONE_CHANNELS: readonly Channel[] = ["in_app", "email", "sms"];

function ModeChoice({
  label,
  modes,
  value,
  onChange,
}: {
  label: string;
  modes: readonly Mode[];
  value: Mode;
  onChange: (mode: Mode) => void;
}) {
  const { t } = useLocale();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      className="flex-row flex-wrap gap-2"
    >
      {modes.map((mode) => {
        const on = mode === value;
        return (
          <Pressable
            key={mode}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => {
              if (!on) onChange(mode);
            }}
            className={cx(
              "min-h-11 justify-center rounded-full border px-3.5",
              on ? "border-primary bg-primary-tint" : "border-border bg-surface",
            )}
          >
            <Text className={cx("font-ui-semibold", on ? "text-primary" : "text-text-muted")}>
              {t(`prefs.mode.${mode}`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function KindCard({
  kind,
  onChange,
}: {
  kind: KindPreferences;
  onChange: (channel: Channel, mode: Mode) => void;
}) {
  const { t } = useLocale();
  const channels = kind.channels.filter((item) => PHONE_CHANNELS.includes(item.channel));
  return (
    <Card className="gap-3">
      <Text className="font-ui-bold">{kind.description}</Text>
      {kind.mandatory ? <Text variant="caption">{t("prefs.alwaysOn")}</Text> : null}
      {channels.map((item) => {
        const channel = t(`prefs.channel.${item.channel}`);
        return (
          <View key={item.channel} className="gap-1.5">
            <Text variant="caption">{channel}</Text>
            {kind.mandatory || item.allowed_modes.length <= 1 ? (
              <Text className="font-ui-semibold">{t(`prefs.mode.${item.mode}`)}</Text>
            ) : (
              <ModeChoice
                label={`${kind.description} · ${channel}`}
                modes={item.allowed_modes}
                value={item.mode}
                onChange={(mode) => onChange(item.channel, mode)}
              />
            )}
          </View>
        );
      })}
    </Card>
  );
}

/** Kinds come from the server with their own wording; the app draws whatever comes back. */
export function NotificationPrefs() {
  const { t, formatClock } = useLocale();
  const prefs = useNotificationPrefs();
  const save = useSaveNotificationPref();
  const kind = useQueryStateKind({ ...prefs, hasData: !!prefs.data });

  return (
    <View className="gap-3">
      <View className="gap-1">
        <Text className="font-ui-semibold">{t("prefs.notifications")}</Text>
        <Text muted>{t("prefs.notificationsBody")}</Text>
      </View>
      {save.error ? (
        <Banner tone="danger">
          {t("prefs.notSaved", { reason: errorMessage(save.error, t, formatClock) })}
        </Banner>
      ) : null}
      {!prefs.data ? (
        <StateView kind={kind ?? "loading"} onRetry={() => void prefs.refetch()} />
      ) : prefs.data.length === 0 ? (
        <Text muted>{t("prefs.empty")}</Text>
      ) : (
        prefs.data.map((item) => (
          <KindCard
            key={item.kind}
            kind={item}
            onChange={(channel, mode) => save.mutate({ kind: item.kind, channel, mode })}
          />
        ))
      )}
    </View>
  );
}
