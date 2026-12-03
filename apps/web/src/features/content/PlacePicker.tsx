"use client";

import type { components } from "@keoshaa/api-client";
import { useState } from "react";
import { ChoiceField } from "@/components/ui/ChoiceField";
import { useMessages } from "@/lib/locale";
import { ApiNote } from "@/components/admin/ApiNote";
import { type SignOff } from "./content-new-api";
import { ChapterForm, IdeaForm, TopicForm, type Named } from "./PlaceForms";

export function PlacePicker({
  subjects,
  gradeName,
  subjectId,
  onSubject,
  chapterId,
  onChapter,
  topicId,
  onTopic,
  ideaId,
  onIdea,
  signOff,
}: {
  subjects: components["schemas"]["SubjectRead"][];
  gradeName: (gradeId: string) => string | undefined;
  subjectId: string;
  onSubject: (subjectId: string) => void;
  chapterId: string;
  onChapter: (chapterId: string) => void;
  topicId: string;
  onTopic: (topicId: string) => void;
  ideaId: string;
  onIdea: (ideaId: string) => void;
  signOff: () => SignOff | null;
}) {
  const { translate } = useMessages();
  const [chapters, setChapters] = useState<Named[]>([]);
  const [topics, setTopics] = useState<Named[]>([]);
  const [ideas, setIdeas] = useState<Named[]>([]);

  return (
    <section className="rounded-xl border border-admin-border bg-admin-surface p-5">
      <h2 className="text-body font-semibold">{translate("admin.whereItGoes")}</h2>
      <p className="mt-1 mb-4 text-caption text-admin-soft">{translate("admin.whereItGoesHelp")}</p>
      <div className="flex flex-wrap gap-3">
        <ChoiceField
          label={translate("admin.subject")}
          value={subjectId}
          onChange={(event) => {
            onSubject(event.target.value);
            onChapter("");
            onTopic("");
            onIdea("");
            setChapters([]);
            setTopics([]);
            setIdeas([]);
          }}
        >
          <option value="">{translate("admin.chooseSubject")}</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subjectLabel(subject, gradeName(subject.grade_level_id))}
            </option>
          ))}
        </ChoiceField>
        <LevelSelect
          label={translate("admin.chapter")}
          value={chapterId}
          items={chapters}
          empty={translate("admin.addChapterFirst")}
          onChange={(id) => {
            onChapter(id);
            onTopic("");
            onIdea("");
            setTopics([]);
            setIdeas([]);
          }}
        />
        <LevelSelect
          label={translate("admin.topic")}
          value={topicId}
          items={topics}
          empty={translate("admin.addTopicFirst")}
          onChange={(id) => {
            onTopic(id);
            onIdea("");
            setIdeas([]);
          }}
        />
        <LevelSelect
          label={translate("admin.idea")}
          value={ideaId}
          items={ideas}
          empty={translate("admin.addIdeaFirst")}
          onChange={onIdea}
        />
      </div>
      <div className="mt-4">
        <ApiNote what={translate("admin.levelsNote")} />
      </div>
      {subjectId !== "" && chapters.length === 0 ? (
        <ChapterForm
          subjectId={subjectId}
          signOff={signOff}
          onCreated={(item) => {
            setChapters([item]);
            onChapter(item.id);
          }}
        />
      ) : null}
      {chapterId !== "" && topics.length === 0 ? (
        <TopicForm
          chapterId={chapterId}
          signOff={signOff}
          onCreated={(item) => {
            setTopics([item]);
            onTopic(item.id);
          }}
        />
      ) : null}
      {topicId !== "" && ideas.length === 0 ? (
        <IdeaForm
          topicId={topicId}
          signOff={signOff}
          onCreated={(item) => {
            setIdeas([item]);
            onIdea(item.id);
          }}
        />
      ) : null}
    </section>
  );
}

export function subjectLabel(
  subject: components["schemas"]["SubjectRead"],
  gradeName: string | undefined,
): string {
  return gradeName ? `${subject.name} · ${gradeName}` : subject.name;
}

function LevelSelect({
  label,
  value,
  items,
  empty,
  onChange,
}: {
  label: string;
  value: string;
  items: Named[];
  empty: string;
  onChange: (id: string) => void;
}) {
  return (
    <ChoiceField label={label} value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">{items.length === 0 ? empty : label}</option>
      {items.map((item) => (
        <option key={item.id} value={item.id}>
          {item.label}
        </option>
      ))}
    </ChoiceField>
  );
}
