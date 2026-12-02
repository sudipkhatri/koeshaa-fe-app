import { useRef, useState } from "react";
import { Pressable, View } from "react-native";

import { Banner, Button, Sheet, Text, TextField } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { errorMessage, isNetworkError } from "@/lib/errors";
import { useLocale } from "@/lib/locale";
import { useToast } from "@/lib/toast";

import { useSendFeedback, type FeedbackReason, type FeedbackTarget } from "./api";

const MAX_MESSAGE = 1000;

/** "Wrong answer" only makes sense when a question is on screen. */
const REASONS: Record<FeedbackTarget, readonly FeedbackReason[]> = {
  question: ["wrong_answer", "unclear", "typo", "bug", "other"],
  topic_step: ["unclear", "typo", "bug", "other"],
  screen: ["unclear", "typo", "bug", "other"],
};

/** Flags a problem with a screen, question or topic step; keeps what was typed if sending fails. */
export function ReportProblemSheet({
  visible,
  onClose,
  targetType,
  targetId,
}: {
  visible: boolean;
  onClose: () => void;
  targetType: FeedbackTarget;
  targetId: string;
}) {
  const { t, formatClock } = useLocale();
  const toast = useToast();
  const send = useSendFeedback();
  const [reason, setReason] = useState<FeedbackReason | null>(null);
  const [message, setMessage] = useState("");
  const [missing, setMissing] = useState(false);
  const sending = useRef(false);

  const close = () => {
    setReason(null);
    setMessage("");
    setMissing(false);
    send.reset();
    onClose();
  };

  const submit = () => {
    if (!reason) return setMissing(true);
    if (sending.current) return;
    sending.current = true;
    send.mutate(
      { targetType, targetId, reason, message },
      {
        onSuccess: () => {
          toast(t("feedback.sentToast"));
          close();
        },
        onSettled: () => {
          sending.current = false;
        },
      },
    );
  };

  return (
    <Sheet visible={visible} onClose={close} title={t("feedback.title")}>
      <Text muted>{t("feedback.body")}</Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t("feedback.reasonLabel")}
        className="gap-2"
      >
        {REASONS[targetType].map((item) => {
          const on = item === reason;
          return (
            <Pressable
              key={item}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => {
                setReason(item);
                setMissing(false);
                send.reset();
              }}
              className={cx(
                "min-h-12 justify-center rounded-lg border px-4",
                on ? "border-primary bg-primary-tint" : "border-border bg-surface",
              )}
            >
              <Text className={cx("font-ui-semibold", on ? "text-primary" : "text-text")}>
                {t(`feedback.reason.${item}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {missing ? <Text className="text-on-danger-tint">{t("feedback.reasonRequired")}</Text> : null}
      <TextField
        label={t("feedback.messageLabel")}
        hint={t("feedback.messageHint")}
        value={message}
        maxLength={MAX_MESSAGE}
        onChangeText={(text) => {
          setMessage(text);
          send.reset();
        }}
      />
      {send.error ? (
        <Banner tone="danger">{errorMessage(send.error, t, formatClock)}</Banner>
      ) : null}
      <Button
        title={isNetworkError(send.error) ? t("common.noConnection") : t("feedback.send")}
        loading={send.isPending}
        onPress={submit}
      />
      <Button title={t("me.cancel")} variant="ghost" onPress={close} />
    </Sheet>
  );
}
