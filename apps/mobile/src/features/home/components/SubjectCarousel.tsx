import type { ReactNode } from "react";
import { ScrollView } from "react-native";

/** Edge-to-edge horizontal row of compact subject tiles. */
export function SubjectCarousel({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-3 px-4 pb-3 pt-1"
      className="-mx-4"
    >
      {children}
    </ScrollView>
  );
}
