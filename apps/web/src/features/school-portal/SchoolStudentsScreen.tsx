"use client";

import { Avatar } from "@/components/admin/Avatar";

import type { components } from "@keoshaa/api-client";
import Link from "next/link";
import { useState } from "react";

import { useGradeLevels } from "@/features/curriculum";
import { formatDay } from "@/lib/format";
import { LoadMore, QueryGate } from "@/components/admin/QueryGate";
import { ChoiceField } from "@/components/ui/ChoiceField";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { useMessages } from "@/lib/locale";

import { AddStudentForm } from "./AddStudentForm";
import { AttachStudentForm } from "./AttachStudentForm";
import { SchoolPage } from "./SchoolPage";
import { SCHOOL_PERM } from "./school-capabilities";
import { flattenSchoolStudents, useSchoolStudents } from "./school-students-api";
import { useSchoolCapabilities } from "./use-school-capabilities";
import { Panel, SchoolButton, SchoolTextInput } from "./school-ui";

type Grade = components["schemas"]["GradeLevelRead"];
type PanelMode = "none" | "add" | "attach";

export function SchoolStudentsScreen({ organisationId }: { organisationId: string }) {
  const { locale, translate } = useMessages();
  const capabilities = useSchoolCapabilities(organisationId);
  const canManageStudents = capabilities.hasPermission(SCHOOL_PERM.studentsManage);
  const grades = useGradeLevels();
  const [draft, setDraft] = useState("");
  const [gradeId, setGradeId] = useState("");
  const [section, setSection] = useState("");
  const [panel, setPanel] = useState<PanelMode>("none");
  const search = useDebouncedValue(draft.trim(), 300);
  const students = useSchoolStudents(organisationId, search, gradeId, section, true);
  const rows = flattenSchoolStudents(students.data);
  const seats = students.data?.pages[0]?.seats;
  const orderedGrades = [...(grades.data ?? [])].sort(
    (left, right) => left.sort_order - right.sort_order,
  );
  const noSeats = Boolean(seats && seats.free <= 0);

  return (
    <SchoolPage
      icon="accounts"
      title={translate("school.students")}
      description={
        seats
          ? translate("school.studentsSubtitle", {
              used: String(seats.used),
              seats: String(seats.seats),
              year: seats.academic_year?.label ?? "—",
            })
          : undefined
      }
      actions={
        canManageStudents ? (
          <div className="flex flex-wrap gap-2">
            <SchoolButton
              aria-expanded={panel === "add"}
              onClick={() => setPanel((mode) => (mode === "add" ? "none" : "add"))}
              disabled={noSeats}
            >
              {translate("school.addAStudent")}
            </SchoolButton>
            <SchoolButton
              tone="quiet"
              aria-expanded={panel === "attach"}
              onClick={() => setPanel((mode) => (mode === "attach" ? "none" : "attach"))}
              disabled={noSeats}
            >
              {translate("school.attachStudent")}
            </SchoolButton>
          </div>
        ) : undefined
      }
    >
      {noSeats ? (
        <p className="text-caption text-admin-danger">{translate("school.noSeatsLeft")}</p>
      ) : null}
      {canManageStudents && panel === "add" ? (
        <AddStudentForm
          organisationId={organisationId}
          grades={orderedGrades}
          onDone={() => setPanel("none")}
        />
      ) : null}
      {canManageStudents && panel === "attach" ? (
        <AttachStudentForm organisationId={organisationId} onDone={() => setPanel("none")} />
      ) : null}
      <Panel className="flex flex-col gap-3.5 p-4.5">
        <div className="flex flex-wrap items-end gap-3.5">
          <SchoolTextInput
            type="search"
            maxLength={80}
            label={translate("school.findStudent")}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            className="min-w-0 grow basis-55"
          />
          <ChoiceField
            label={translate("school.grade")}
            value={gradeId}
            onChange={(event) => setGradeId(event.target.value)}
          >
            <option value="">{translate("school.allGrades")}</option>
            {orderedGrades.map((grade: Grade) => (
              <option key={grade.id} value={grade.id}>
                {grade.name}
              </option>
            ))}
          </ChoiceField>
          <SchoolTextInput
            label={translate("school.section")}
            maxLength={16}
            value={section}
            onChange={(event) => setSection(event.target.value)}
            className="w-full sm:w-28"
          />
        </div>
      </Panel>
      <QueryGate
        query={students}
        isEmpty={!students.isPlaceholderData && rows.length === 0}
        emptyTitle={search ? "school.searchEmpty" : "school.emptyStudents"}
        emptyMessage={search ? "school.searchEmptyBody" : "school.emptyStudentsBody"}
      >
        <Panel>
          <ul className="divide-y divide-admin-rule">
            {rows.map((student) => (
              <li key={student.user_id}>
                <Link
                  href={`/school/${organisationId}/students/${student.user_id}`}
                  className="flex flex-wrap items-center gap-3 px-5 py-3 hover:bg-admin-subtle"
                >
                  <Avatar name={student.name} />
                  <span className="min-w-0 grow">
                    <span className="block font-semibold">{student.name}</span>
                    <span className="text-caption text-admin-soft">
                      {student.grade_level}
                      {student.section ? ` · ${student.section}` : ""}
                    </span>
                  </span>
                  <span className="text-caption text-admin-soft tabular-nums">
                    {formatDay(student.added_at, locale)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="border-t border-admin-rule px-5 py-3">
            <LoadMore
              hasNextPage={Boolean(students.hasNextPage)}
              pending={students.isFetchingNextPage}
              onLoad={() => void students.fetchNextPage()}
            />
          </div>
        </Panel>
      </QueryGate>
    </SchoolPage>
  );
}
