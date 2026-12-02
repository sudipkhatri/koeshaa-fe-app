import { router } from "expo-router";
import { useRef, useState } from "react";
import { View } from "react-native";

import {
  Banner,
  Button,
  Header,
  Icon,
  Mascot,
  Screen,
  Segmented,
  Text,
  TextField,
} from "@/components/ui";
import { CodeInput } from "@/features/onboarding/components/CodeInput";
import { useCountdownUntil } from "@/features/onboarding/useCountdown";
import { useSession } from "@/features/session";
import { errorMessage } from "@/lib/errors";
import { useLocale } from "@/lib/locale";
import { useTheme } from "@/lib/theme";

import { useCloseAccount, useSendCloseCode, type CloseProof } from "./api";

type Method = "password" | "code";

const RESEND_SECONDS = 60;
const CODE = /^\d{6}$/;

export function CloseAccountScreen() {
  const { t, formatClock } = useLocale();
  const { colors } = useTheme();
  const { core, endLocally } = useSession();
  const close = useCloseAccount();
  const sendCode = useSendCloseCode();
  const [method, setMethod] = useState<Method>("password");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [closed, setClosed] = useState(false);
  const [resendUntil, setResendUntil] = useState(0);
  const left = useCountdownUntil(resendUntil);
  /** Closing is destructive: a second tap before the first answer must not send again. */
  const sending = useRef(false);

  const send = () => {
    sendCode.mutate(undefined, {
      onSuccess: () => setResendUntil(Date.now() + RESEND_SECONDS * 1000),
    });
  };

  const submit = () => {
    let proof: CloseProof;
    if (method === "password") {
      if (!password) return setError(t("closeAccount.passwordError"));
      proof = { password };
    } else {
      if (!CODE.test(code)) return setError(t("closeAccount.codeError"));
      proof = { code };
    }
    if (sending.current) return;
    sending.current = true;
    close.mutate(proof, {
      onSuccess: () => {
        // The backend has ended every session; drop the tokens now so nothing refreshes them.
        void core?.clear();
        setClosed(true);
      },
      onSettled: () => {
        sending.current = false;
      },
    });
  };

  if (closed) {
    return (
      <Screen
        edges={["top", "bottom"]}
        footer={
          <Button
            title={t("closeAccount.backToStart")}
            size="lg"
            onPress={() => void endLocally().then(() => router.replace("/onboarding/welcome"))}
          />
        }
      >
        <View className="items-center gap-3 pt-14">
          <Mascot mood="sleepy" size={130} />
          <Text variant="headline" accessibilityRole="header" className="text-center">
            {t("closeAccount.closedTitle")}
          </Text>
          <Text muted className="text-center">
            {t("closeAccount.closedBody")}
          </Text>
        </View>
      </Screen>
    );
  }

  const failure = error || (close.error ? errorMessage(close.error, t, formatClock) : "");
  const codeSent = sendCode.data !== undefined;

  return (
    <Screen
      scroll
      edges={["top", "bottom"]}
      footer={
        <>
          <Button
            title={t("closeAccount.close")}
            variant="danger"
            size="lg"
            loading={close.isPending}
            disabled={method === "code" && !codeSent}
            onPress={submit}
          />
          <Button title={t("closeAccount.keep")} variant="ghost" onPress={() => router.back()} />
        </>
      }
    >
      <Header title={t("me.closeAccount")} />
      <Text muted className="mt-2">
        {t("closeAccount.intro")}
      </Text>
      <View className="my-3 gap-2">
        {(["off", "kept", "deleted"] as const).map((key) => (
          <View key={key} className="flex-row items-start gap-2">
            <View className="mt-1">
              <Icon name="warn" size={18} color={colors.danger} />
            </View>
            <Text className="flex-1">{t(`closeAccount.${key}`)}</Text>
          </View>
        ))}
      </View>
      <Banner tone="success" icon="check" className="mb-4">
        {t("closeAccount.reopen")}
      </Banner>

      <Text className="mb-2 font-ui-semibold">{t("closeAccount.method")}</Text>
      <Segmented<Method>
        label={t("closeAccount.method")}
        value={method}
        onChange={(next) => {
          setMethod(next);
          setError("");
          close.reset();
        }}
        options={[
          { value: "password", label: t("closeAccount.withPassword") },
          { value: "code", label: t("closeAccount.withCode") },
        ]}
      />

      <View className="mt-4 gap-3">
        {method === "password" ? (
          <TextField
            label={t("closeAccount.passwordLabel")}
            secureTextEntry
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              setError("");
              close.reset();
            }}
            error={failure || undefined}
          />
        ) : (
          <>
            <Text muted>
              {codeSent
                ? t("closeAccount.codeSent", { to: sendCode.data?.sentTo ?? "" })
                : t("closeAccount.codeIntro")}
            </Text>
            {codeSent ? (
              <CodeInput
                value={code}
                onChange={(text) => {
                  setCode(text);
                  setError("");
                  close.reset();
                }}
              />
            ) : null}
            <Button
              title={
                !codeSent
                  ? t("closeAccount.sendCode")
                  : left > 0
                    ? t("code.resendIn", { time: formatClock(left) })
                    : t("code.resend")
              }
              variant={codeSent ? "ghost" : "secondary"}
              loading={sendCode.isPending}
              disabled={left > 0}
              onPress={send}
            />
            {sendCode.error ? (
              <Banner tone="danger">{errorMessage(sendCode.error, t, formatClock)}</Banner>
            ) : null}
            {failure ? <Banner tone="danger">{failure}</Banner> : null}
          </>
        )}
      </View>
    </Screen>
  );
}
