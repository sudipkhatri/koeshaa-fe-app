import { useState } from "react";

import { Banner, Button, Sheet, TextField } from "@/components/ui";
import { errorMessage, isNetworkError } from "@/lib/errors";
import { useLocale } from "@/lib/locale";
import { useToast } from "@/lib/toast";

import { useUpdateName } from "./api";

const MAX_NAME = 120;

/** Edits the account name; keeps what was typed when saving fails. */
export function NameSheet({
  visible,
  current,
  onClose,
}: {
  visible: boolean;
  current: string;
  onClose: () => void;
}) {
  const { t, formatClock } = useLocale();
  const toast = useToast();
  const update = useUpdateName();
  const [name, setName] = useState(current);
  const [missing, setMissing] = useState(false);

  const close = () => {
    setName(current);
    setMissing(false);
    update.reset();
    onClose();
  };

  return (
    <Sheet visible={visible} onClose={close} title={t("me.editName")}>
      <TextField
        label={t("me.nameLabel")}
        hint={t("me.nameHint")}
        value={name}
        maxLength={MAX_NAME}
        autoComplete="name"
        onChangeText={(text) => {
          setName(text);
          setMissing(false);
          update.reset();
        }}
        error={missing ? t("me.nameRequired") : undefined}
      />
      {update.error ? (
        <Banner tone="danger">{errorMessage(update.error, t, formatClock)}</Banner>
      ) : null}
      <Button
        title={isNetworkError(update.error) ? t("common.noConnection") : t("me.saveName")}
        loading={update.isPending}
        onPress={() => {
          if (!name.trim()) return setMissing(true);
          update.mutate(name, {
            onSuccess: () => {
              toast(t("me.nameSavedToast"));
              onClose();
            },
          });
        }}
      />
      <Button title={t("me.cancel")} variant="ghost" onPress={close} />
    </Sheet>
  );
}
