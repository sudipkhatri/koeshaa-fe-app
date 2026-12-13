import { ScrollView } from "react-native";

import { Chip } from "@/components/ui";
import { useLocale } from "@/lib/locale";

import { reviseTypeLabel, type ReviseType } from "../revise-items";

export function ReviseTypeChips({
  counts,
  selected,
  onSelect,
}: {
  counts: readonly { type: ReviseType; n: number }[];
  selected: ReviseType | null;
  onSelect: (type: ReviseType | null) => void;
}) {
  const { t, formatNumber } = useLocale();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
      <Chip
        variant="chip"
        label={t("revise.allTypes")}
        tone={selected === null ? "primary" : "surface"}
        selected={selected === null}
        onPress={() => onSelect(null)}
      />
      {counts.map(({ type, n }) => {
        const label = t(reviseTypeLabel[type]);
        return (
          <Chip
            key={type}
            variant="chip"
            label={t("revise.typeChip", { type: label, n: formatNumber(n) })}
            accessibilityLabel={t("revise.typeChipLabel", { type: label, n: formatNumber(n) })}
            tone={selected === type ? "primary" : "surface"}
            selected={selected === type}
            onPress={() => onSelect(type)}
          />
        );
      })}
    </ScrollView>
  );
}
