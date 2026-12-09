"use client";

import { useMessages } from "@/lib/locale";

import { AdminPage } from "@/components/admin/AdminPage";
import { useAdminUser } from "@/features/accounts";

import { ChangeRequestCard, type QueueCardProps } from "./change-request-card";
import { ChangeRequestQueue } from "./change-request-queue";
import { ADMIN_SCOPE, useSubmittedRequestCount } from "./change-requests-api";

function AdminChangeRequestCard(props: QueueCardProps) {
  const { student_id: studentId, decided_by: deciderId } = props.request;
  const student = useAdminUser(studentId);
  const decider = useAdminUser(deciderId ?? "", Boolean(deciderId));
  return (
    <ChangeRequestCard
      {...props}
      scope={ADMIN_SCOPE}
      people={{
        studentName: student.data?.name,
        studentHref: `/admin/accounts/${studentId}`,
        deciderName: decider.data?.name,
      }}
    />
  );
}

export function ChangeRequestsScreen() {
  const { translate } = useMessages();
  const waitingTotal = useSubmittedRequestCount(ADMIN_SCOPE).data;

  return (
    <AdminPage
      icon="requests"
      title={translate("admin.changeRequests")}
      description={translate("admin.requestsSubtitle")}
      badge={
        waitingTotal === undefined ? null : (
          <span className="rounded-full bg-reward-tint px-2.5 py-0.75 text-tag font-semibold text-on-reward-tint">
            {translate("admin.waitingCount", { count: String(waitingTotal) })}
          </span>
        )
      }
    >
      <ChangeRequestQueue
        scope={ADMIN_SCOPE}
        Card={AdminChangeRequestCard}
        intro="admin.requestsIntro"
        filterNote="admin.requestsFilterNote"
      />

      <section className="flex flex-col gap-2 rounded-xl border border-admin-border bg-admin-surface px-5 py-4">
        <h2 className="text-micro font-semibold tracking-widest text-admin-soft uppercase">
          {translate("admin.requestsMissingTitle")}
        </h2>
        <ul className="flex list-disc flex-col gap-1.5 pl-4.5 text-caption text-on-reward-tint">
          <li>{translate("admin.requestsMissingNow")}</li>
          <li>{translate("admin.requestsMissingNames")}</li>
          <li>{translate("admin.requestsMissingPool")}</li>
          <li>{translate("admin.requestsMissingDecider")}</li>
        </ul>
      </section>
    </AdminPage>
  );
}
