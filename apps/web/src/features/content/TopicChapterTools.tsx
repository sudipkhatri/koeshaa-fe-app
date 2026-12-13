"use client";

import { useState } from "react";

import { AdminButton } from "@/components/admin/AdminButton";
import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { useActionError } from "@/lib/use-action-error";
import { useMessages } from "@/lib/locale";

import { useReplaceChapterExercise, useReplaceTopicSteps } from "./content-edit-api";

export function TopicChapterTools() {
  const { translate } = useMessages();
  const { failure, run } = useActionError();
  const [chapterId, setChapterId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [stepSlug, setStepSlug] = useState("");
  const replaceExercise = useReplaceChapterExercise(chapterId.trim());
  const replaceSteps = useReplaceTopicSteps(topicId.trim());

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <AdminTextInput
          label={translate("admin.chapterId")}
          value={chapterId}
          onChange={(e) => setChapterId(e.target.value)}
        />
        <AdminButton
          tone="quiet"
          size="sm"
          pending={replaceExercise.isPending}
          disabled={!chapterId.trim()}
          onClick={() => void run(() => replaceExercise.mutateAsync({ items: [] }))}
        >
          {translate("admin.clearExercise")}
        </AdminButton>
        <AdminTextInput
          label={translate("admin.topicId")}
          value={topicId}
          onChange={(e) => setTopicId(e.target.value)}
        />
        <AdminTextInput
          label={translate("admin.stepSlug")}
          value={stepSlug}
          onChange={(e) => setStepSlug(e.target.value)}
        />
        <AdminButton
          size="sm"
          pending={replaceSteps.isPending}
          disabled={!topicId.trim() || !stepSlug.trim()}
          onClick={() =>
            void run(() =>
              replaceSteps.mutateAsync({ steps: [{ slug: stepSlug.trim(), kind: "ideas" }] }),
            )
          }
        >
          {translate("admin.replaceSteps")}
        </AdminButton>
      </div>
      {failure ? (
        <p role="alert" className="text-caption text-admin-danger">
          {failure}
        </p>
      ) : null}
    </div>
  );
}
