import { useLocalSearchParams } from "expo-router";

import { ChapterScreen } from "@/features/learn/ChapterScreen";

export default function ChapterRoute() {
  const { ref, tab } = useLocalSearchParams<{ ref: string | string[]; tab?: string | string[] }>();
  return <ChapterScreen chapterRef={ref} tab={tab} />;
}
