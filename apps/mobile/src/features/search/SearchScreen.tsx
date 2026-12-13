import { isMockMode } from "@/lib/config";

import { DemoSearchScreen } from "./DemoSearchScreen";
import { LiveSearchScreen } from "./LiveSearchScreen";
import { SearchNeedsCourse } from "./SearchNeedsCourse";

/** Learner reads do not expose `course_id` yet — keep the live field unmounted. */
const LIVE_COURSE_ID: string | undefined = undefined;

/**
 * Live course search needs `course_id`. Until a learner read exposes it, show the empty gate
 * only — do not mount a half-wired search field.
 */
export function SearchScreen() {
  if (isMockMode()) return <DemoSearchScreen />;
  if (!LIVE_COURSE_ID) return <SearchNeedsCourse />;
  return <LiveSearchScreen courseId={LIVE_COURSE_ID} />;
}
