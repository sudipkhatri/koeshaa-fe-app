"use client";

import Link from "next/link";
import { useState } from "react";

import { useMessages } from "@/lib/locale";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

import { AdminTextInput } from "@/components/admin/AdminTextInput";
import { ApiNote, ApiTag } from "@/components/admin/ApiNote";
import { formatDay } from "@/lib/format";
import { flattenStudents, useOrganisationStudents } from "./organisation-seats-api";
import { LoadMore, QueryGate } from "@/components/admin/QueryGate";

const SEARCH_DELAY_MS = 300;

export function OrganisationStudents({ organisationId }: { organisationId: string }) {
  const { locale, translate } = useMessages();
  const [draft, setDraft] = useState("");
  const search = useDebouncedValue(draft.trim(), SEARCH_DELAY_MS);
  const students = useOrganisationStudents(organisationId, search, true);
  const rows = flattenStudents(students.data);
  const seats = students.data?.pages[0]?.seats;
  const listed = seats?.used ?? 0;

  return (
    <section
      id="students"
      className="flex flex-col gap-3 rounded-xl border border-admin-border bg-admin-surface p-5"
    >
      <h2 className="text-body font-semibold">{translate("admin.students")}</h2>
      <p className="text-caption text-admin-soft">{translate("admin.studentsBody")}</p>
      <dl className="flex flex-col gap-2.5">
        <div className="flex justify-between gap-3">
          <dt className="text-caption text-admin-soft">{translate("admin.listed")}</dt>
          <dd className="font-medium tabular-nums">{students.isPending ? "—" : listed}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-caption text-admin-soft">{translate("admin.signedInOnce")}</dt>
          <dd className="flex items-center gap-2 font-medium tabular-nums">
            — <ApiTag />
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-caption text-admin-soft">{translate("admin.lastImport")}</dt>
          <dd className="flex items-center gap-2 font-medium tabular-nums">
            — <ApiTag />
          </dd>
        </div>
      </dl>
      <Link
        href={`/school/${organisationId}`}
        className="text-caption font-semibold text-primary underline hover:text-primary-pressed"
      >
        {translate("admin.openSchoolView")}
      </Link>
      <AdminTextInput
        type="search"
        maxLength={80}
        label={translate("admin.searchStudents")}
        placeholder={translate("admin.searchStudentsExample")}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <QueryGate
        query={students}
        isEmpty={!students.isPlaceholderData && rows.length === 0}
        emptyTitle={search ? "admin.noStudentsMatch" : "admin.emptyStudents"}
        emptyMessage={search ? "admin.noStudentsMatchBody" : "admin.emptyStudentsBody"}
        inset
      >
        <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
          {rows.map((student) => (
            <li
              key={student.user_id}
              className="flex flex-col gap-0.5 rounded-lg border border-admin-rule px-3 py-2"
            >
              <span className="font-medium">{student.name}</span>
              <span className="text-caption text-admin-soft">
                {student.grade_level}
                {student.section ? ` · ${student.section}` : ""}
                {" · "}
                {formatDay(student.added_at, locale)}
              </span>
            </li>
          ))}
        </ul>
        <LoadMore
          hasNextPage={Boolean(students.hasNextPage)}
          pending={students.isFetchingNextPage}
          onLoad={() => void students.fetchNextPage()}
        />
      </QueryGate>
      <ApiNote what={translate("admin.studentsCountsWhat")} />
    </section>
  );
}
