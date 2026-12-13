import { isMockMode } from "@/lib/config";

import { DemoTopicContent } from "./DemoTopicContent";
import { LiveTopicContent } from "./LiveTopicContent";

export function ContentScreen({ contentRef }: { contentRef: string | string[] | undefined }) {
  return isMockMode() ? (
    <DemoTopicContent contentRef={contentRef} />
  ) : (
    <LiveTopicContent contentRef={contentRef} />
  );
}
