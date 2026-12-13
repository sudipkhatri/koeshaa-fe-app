"use client";

import { useMemo } from "react";

import {
  ChangeRequestCard,
  ChangeRequestQueue,
  useSubmittedRequestCount,
  type QueueCardProps,
  type RequestScope,
} from "@/features/change-requests";
import { useMessages } from "@/lib/locale";

import { SchoolPage } from "./SchoolPage";
import { SCHOOL_PERM } from "./school-capabilities";
import { useMembers } from "./school-api";
import { useSchoolStudent } from "./school-students-api";
import { useSchoolCapabilities } from "./use-school-capabilities";

function schoolRequestCard(organisationId: string, canDecide: boolean) {
  const scope: RequestScope = { organisationId };
  return function SchoolChangeRequestCard(props: QueueCardProps) {
    const { student_id: studentId, decided_by: deciderId } = props.request;
    const student = useSchoolStudent(organisationId, studentId, true);
    const members = useMembers(organisationId, Boolean(deciderId));
    const decider = members.data?.pages
      .flatMap((page) => page.items)
      .find((member) => member.user_id === deciderId);
    return (
      <ChangeRequestCard
        {...props}
        scope={scope}
        canDecide={canDecide}
        people={{
          studentName: student.data?.name,
          studentHref: `/school/${organisationId}/students/${studentId}`,
          deciderName: decider?.name,
        }}
      />
    );
  };
}

export function SchoolChangeRequestsScreen({ organisationId }: { organisationId: string }) {
  const { translate } = useMessages();
  const capabilities = useSchoolCapabilities(organisationId);
  const canDecideChanges = capabilities.hasPermission(SCHOOL_PERM.studentsManage);
  const scope = useMemo<RequestScope>(() => ({ organisationId }), [organisationId]);
  const Card = useMemo(
    () => schoolRequestCard(organisationId, canDecideChanges),
    [organisationId, canDecideChanges],
  );
  const waitingTotal = useSubmittedRequestCount(scope).data;

  return (
    <SchoolPage
      title={translate("school.changeRequests")}
      description={
        waitingTotal === undefined
          ? undefined
          : translate("admin.waitingCount", { count: String(waitingTotal) })
      }
    >
      <ChangeRequestQueue
        scope={scope}
        Card={Card}
        intro="school.requestsIntro"
        filterNote="school.requestsFilterNote"
      />
    </SchoolPage>
  );
}
