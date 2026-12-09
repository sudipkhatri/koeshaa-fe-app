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
import { useMembersPage } from "./school-api";
import { useSchoolStudent } from "./school-students-api";

function schoolRequestCard(organisationId: string) {
  const scope: RequestScope = { organisationId };
  return function SchoolChangeRequestCard(props: QueueCardProps) {
    const { student_id: studentId, decided_by: deciderId } = props.request;
    const student = useSchoolStudent(organisationId, studentId, true);
    const members = useMembersPage(organisationId, null, Boolean(deciderId));
    const decider = members.data?.items.find((member) => member.user_id === deciderId);
    return (
      <ChangeRequestCard
        {...props}
        scope={scope}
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
  const scope = useMemo<RequestScope>(() => ({ organisationId }), [organisationId]);
  const Card = useMemo(() => schoolRequestCard(organisationId), [organisationId]);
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
