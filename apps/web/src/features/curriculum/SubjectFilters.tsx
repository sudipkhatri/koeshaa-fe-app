"use client";

import type { components } from "@keoshaa/api-client";

import { FilterPills } from "@/components/ui/FilterPills";
import { useMessages } from "@/lib/locale";

import type { PoolChoice } from "./subjects-table-store";

type Grade = components["schemas"]["GradeLevelRead"];
type Stream = components["schemas"]["StreamRead"];

const selectClass =
  "min-h-12 cursor-pointer rounded-lg border border-admin-border bg-admin-page px-2.5 text-caption font-semibold text-admin-ink md:h-9 md:min-h-0";

/** Grade, stream and pool filters, shown in the subjects table toolbar. */
export function SubjectFilters({
  grades,
  streams,
  gradeId,
  streamId,
  showStream,
  pool,
  onGrade,
  onStream,
  onPool,
}: {
  grades: Grade[];
  streams: Stream[];
  gradeId: string;
  streamId: string;
  showStream: boolean;
  pool: PoolChoice;
  onGrade: (gradeId: string) => void;
  onStream: (streamId: string) => void;
  onPool: (pool: PoolChoice) => void;
}) {
  const { translate } = useMessages();
  const ordered = [...grades].sort((left, right) => left.sort_order - right.sort_order);
  return (
    <>
      <select
        aria-label={translate("admin.grade")}
        className={selectClass}
        value={gradeId}
        onChange={(event) => onGrade(event.target.value)}
      >
        <option value="all">{translate("admin.allGrades")}</option>
        {ordered.map((grade) => (
          <option key={grade.id} value={grade.id}>
            {grade.name}
          </option>
        ))}
      </select>
      {showStream ? (
        <select
          aria-label={translate("admin.stream")}
          className={selectClass}
          value={streamId}
          onChange={(event) => onStream(event.target.value)}
        >
          <option value="all">{translate("admin.allStreams")}</option>
          {streams.map((stream) => (
            <option key={stream.id} value={stream.id}>
              {stream.name}
            </option>
          ))}
        </select>
      ) : null}
      <FilterPills
        label={translate("admin.inThePool")}
        value={pool}
        onChange={onPool}
        options={[
          { value: "all", label: translate("admin.poolFilterAll") },
          { value: "in", label: translate("admin.inThePool") },
          { value: "out", label: translate("admin.notInPool") },
        ]}
      />
    </>
  );
}
