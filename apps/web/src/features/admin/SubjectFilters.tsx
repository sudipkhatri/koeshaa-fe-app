"use client";

import type { components } from "@keoshaa/api-client";

import { ChoiceField } from "@/components/ui/ChoiceField";
import { useMessages } from "@/lib/locale";

type Grade = components["schemas"]["GradeLevelRead"];
type Stream = components["schemas"]["StreamRead"];

export function SubjectFilters({
  grades,
  streams,
  gradeId,
  streamId,
  showStream,
  showRetired,
  onGrade,
  onStream,
  onShowRetired,
}: {
  grades: Grade[];
  streams: Stream[];
  gradeId: string;
  streamId: string;
  showStream: boolean;
  showRetired: boolean;
  onGrade: (gradeId: string) => void;
  onStream: (streamId: string) => void;
  onShowRetired: (next: boolean) => void;
}) {
  const { translate } = useMessages();
  const ordered = [...grades].sort((left, right) => left.sort_order - right.sort_order);
  return (
    <div className="flex flex-wrap items-end gap-3.5 rounded-xl border border-admin-border bg-admin-surface px-4.5 py-3.5">
      <ChoiceField
        label={translate("admin.grade")}
        value={gradeId}
        onChange={(event) => onGrade(event.target.value)}
      >
        <option value="all">{translate("admin.allGrades")}</option>
        {ordered.map((grade) => (
          <option key={grade.id} value={grade.id}>
            {grade.name}
          </option>
        ))}
      </ChoiceField>
      {showStream ? (
        <ChoiceField
          label={translate("admin.stream")}
          value={streamId}
          onChange={(event) => onStream(event.target.value)}
        >
          <option value="all">{translate("admin.allStreams")}</option>
          {streams.map((stream) => (
            <option key={stream.id} value={stream.id}>
              {stream.name}
            </option>
          ))}
        </ChoiceField>
      ) : null}
      <label className="mb-2 inline-flex min-h-12 cursor-pointer items-center gap-2 md:min-h-0">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={showRetired}
          onChange={(event) => onShowRetired(event.target.checked)}
        />
        <span className="text-caption">{translate("admin.showRetired")}</span>
      </label>
      <p className="mb-2 min-w-0 grow basis-70 text-caption text-admin-soft">
        {translate("admin.subjectFiltersNote")}
      </p>
    </div>
  );
}
