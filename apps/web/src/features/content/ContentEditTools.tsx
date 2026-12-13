"use client";

import { BlockTools } from "./BlockTools";
import { ContentImportTools } from "./ContentImportTools";
import { ItemEditTools } from "./ItemEditTools";
import { TopicChapterTools } from "./TopicChapterTools";

/** Composer for content mutation tools (each tool owns one concern). */
export function ContentEditTools() {
  return (
    <div className="flex flex-col gap-4">
      <BlockTools />
      <TopicChapterTools />
      <ItemEditTools />
      <ContentImportTools />
    </div>
  );
}
