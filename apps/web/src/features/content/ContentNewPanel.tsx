"use client";

import { useState } from "react";

import { useMessages } from "@/lib/locale";

import { OffCanvas } from "@/components/admin/OffCanvas";
import { useSubjectReleases } from "./content-api";
import { useCreateQuestion, type SignOff } from "./content-new-api";
import { useGradeLevels, useSubjectDirectory } from "@/features/curriculum";
import { PlacePicker } from "./PlacePicker";
import { useMySchools } from "@/features/organisations";
import { QueryGate } from "@/components/admin/QueryGate";
import { ReviewBox, WhatSavingDoes } from "./QuestionAside";
import { QuestionForm } from "./QuestionForm";

/** Add a question, in the wide side panel over Content. */
export function ContentNewPanel({ onClose }: { onClose: () => void }) {
  const { translate } = useMessages();
  const subjects = useSubjectDirectory();
  const grades = useGradeLevels();
  const schools = useMySchools();
  const create = useCreateQuestion();
  const [offline, setOffline] = useState(false);
  const [subjectId, setSubjectId] = useState("");
  const [chapterId, setChapterId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [ideaId, setIdeaId] = useState("");
  const [schoolId, setSchoolId] = useState<string | null>(null);
  const [checkedBy, setCheckedBy] = useState("");
  const [reference, setReference] = useState("");
  const [checkedByMissing, setCheckedByMissing] = useState(false);
  const releases = useSubjectReleases(subjectId);
  const open = [...(releases.data ?? [])]
    .filter((release) => release.published_at === null)
    .sort((left, right) => right.version - left.version)[0];
  const school =
    schools.data?.find((item) => item.organisation_id === schoolId) ?? schools.data?.[0];

  /** Every create on this page is signed off; without a name nothing is sent. */
  const signOff = (): SignOff | null => {
    const by = checkedBy.trim();
    setCheckedByMissing(by === "");
    if (by === "") return null;
    return { signed_off_by: by, sign_off_reference: reference.trim() || null };
  };

  return (
    <OffCanvas
      title={translate("admin.addQuestion")}
      subtitle={
        <span className="text-caption text-admin-soft">
          {translate("admin.pageInfo.contentNew")}
        </span>
      }
      onClose={onClose}
      readOnly
      saveLabel={translate("admin.addQuestion")}
      defaultWidth={1240}
    >
      <QueryGate
        query={subjects}
        isEmpty={false}
        emptyTitle="admin.emptySubjects"
        emptyMessage="admin.emptySubjectsBody"
      >
        <div className="flex flex-wrap items-start gap-5">
          <div className="flex min-w-0 grow basis-110 flex-col gap-5">
            <PlacePicker
              subjects={subjects.data ?? []}
              gradeName={(gradeId) => grades.data?.find((grade) => grade.id === gradeId)?.name}
              subjectId={subjectId}
              chapterId={chapterId}
              topicId={topicId}
              ideaId={ideaId}
              onSubject={setSubjectId}
              onChapter={setChapterId}
              onTopic={setTopicId}
              onIdea={setIdeaId}
              signOff={signOff}
            />
            <QuestionForm
              ideaId={ideaId}
              organisationId={school?.organisation_id ?? ""}
              create={create}
              signOff={signOff}
              onOffline={setOffline}
            />
          </div>
          <aside className="flex w-full min-w-0 flex-col gap-4 sm:w-75">
            <ReviewBox
              schools={schools.data ?? []}
              schoolId={school?.organisation_id ?? ""}
              onSchool={setSchoolId}
              checkedBy={checkedBy}
              onCheckedBy={(value) => {
                setCheckedBy(value);
                if (value.trim() !== "") setCheckedByMissing(false);
              }}
              reference={reference}
              onReference={setReference}
              checkedByMissing={checkedByMissing}
            />
            <WhatSavingDoes version={open?.version} pending={create.isPending} offline={offline} />
          </aside>
        </div>
      </QueryGate>
    </OffCanvas>
  );
}
