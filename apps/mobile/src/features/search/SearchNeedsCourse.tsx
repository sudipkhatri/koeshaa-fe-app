import { Screen, StateView } from "@/components/ui";
import { useLocale } from "@/lib/locale";

/** Empty gate until a learner API exposes `course_id`. */
export function SearchNeedsCourse() {
  const { t } = useLocale();
  return (
    <Screen edges={["top"]}>
      <StateView
        kind="empty"
        title={t("search.comingSoonTitle")}
        message={t("search.needsCourseBody")}
      />
    </Screen>
  );
}
