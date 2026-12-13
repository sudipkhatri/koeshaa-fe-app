import { View } from "react-native";

import { Button, Mascot, Sheet, Text } from "@/components/ui";
import { useAccess } from "@/features/learn/study-api";
import { useLocale } from "@/lib/locale";
import { useToast } from "@/lib/toast";

interface UnlockSheetProps {
  visible: boolean;
  onClose: () => void;
}

/** Plans are not built yet: locked chapters explain that and offer to be told later. */
export function UnlockSheet({ visible, onClose }: UnlockSheetProps) {
  const { t, formatNumber } = useLocale();
  const toast = useToast();
  const access = useAccess(visible);
  const plan = access.data?.plan_state;
  return (
    <Sheet visible={visible} onClose={onClose}>
      <View className="items-center">
        <Mascot size={90} />
      </View>
      <Text variant="heading" accessibilityRole="header" className="text-center">
        {t("learn.unlockTitle")}
      </Text>
      <Text muted className="text-center">
        {t("learn.unlockBody")}
      </Text>
      {plan ? (
        <Text variant="caption" muted className="text-center">
          {t("learn.accessPlan", {
            plan: t(plan === "paid" ? "learn.planPaid" : "learn.planFree"),
            n: formatNumber(access.data?.open_chapters.length ?? 0),
          })}
        </Text>
      ) : null}
      <Button
        title={t("learn.notify")}
        onPress={() => {
          onClose();
          toast(t("learn.notifyToast"));
        }}
      />
      <Button title={t("learn.keepExploring")} variant="ghost" onPress={onClose} />
    </Sheet>
  );
}
