"use client";

import type { MessageKey } from "@keoshaa/i18n";
import { useState, type ComponentType } from "react";

import { ChoiceField } from "@/components/ui/ChoiceField";
import { TablePager, type RowChoice } from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import { AdminIcon } from "@/components/admin/AdminIcon";
import { QueryGate } from "@/components/admin/QueryGate";

import type { QueueCardProps } from "./change-request-card";
import {
  useChangeRequests,
  type RequestScope,
  type RequestStatusFilter,
} from "./change-requests-api";

const statusLabel: Record<RequestStatusFilter, MessageKey> = {
  submitted: "admin.changeWaiting",
  approved: "admin.changeApproved",
  refused: "admin.requestRefused",
  any: "admin.anyStatus",
};

export function ChangeRequestQueue({
  scope,
  Card,
  intro,
  filterNote,
}: {
  scope: RequestScope;
  Card: ComponentType<QueueCardProps>;
  intro: MessageKey;
  filterNote: MessageKey;
}) {
  const { translate } = useMessages();
  const [status, setStatus] = useState<RequestStatusFilter>("submitted");
  const [pageSize, setPageSize] = useState<RowChoice>(20);
  const [offset, setOffset] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const list = useChangeRequests(scope, status, pageSize, offset);
  const items = list.data?.items ?? [];
  const total = list.data?.total ?? 0;
  const start = items.length === 0 ? 0 : offset + 1;
  const end = offset + items.length;
  const pageCount = total === 0 ? 0 : Math.ceil(total / pageSize);
  const firstSubmitted = items.find((item) => item.status === "submitted")?.id ?? null;
  const expandedId = openId && items.some((item) => item.id === openId) ? openId : firstSubmitted;

  function goTo(nextOffset: number) {
    setOffset(nextOffset);
    setOpenId(null);
  }

  return (
    <>
      <div className="flex gap-3 rounded-xl bg-primary-tint px-4 py-3.5 text-on-primary-tint">
        <AdminIcon name="info" className="mt-0.5 size-5 shrink-0" />
        <p>{translate(intro)}</p>
      </div>

      <div className="flex flex-wrap items-end gap-3.5 rounded-xl border border-admin-border bg-admin-surface px-4.5 py-3.5">
        <ChoiceField
          label={translate("admin.status")}
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as RequestStatusFilter);
            goTo(0);
          }}
        >
          {(Object.keys(statusLabel) as RequestStatusFilter[]).map((value) => (
            <option key={value} value={value}>
              {translate(statusLabel[value])}
            </option>
          ))}
        </ChoiceField>
        <p className="mb-2 min-w-0 grow basis-70 text-caption text-admin-soft">
          {translate(filterNote)}
        </p>
      </div>

      <QueryGate
        query={list}
        isEmpty={list.isSuccess && items.length === 0}
        emptyTitle="admin.emptyRequests"
        emptyMessage="admin.emptyRequestsBody"
      >
        <div className="flex flex-col gap-5">
          {items.map((request) => (
            <Card
              key={request.id}
              request={request}
              expanded={request.id === expandedId}
              onOpen={() => setOpenId(request.id)}
            />
          ))}
          <div className="overflow-hidden rounded-xl border border-admin-border bg-admin-surface">
            <TablePager
              shown={items.length}
              pageSize={pageSize}
              pending={list.isFetching}
              hasPrevious={offset > 0}
              hasNext={end < total}
              pageIndex={Math.floor(offset / pageSize)}
              pageCount={pageCount}
              onPage={(page) => goTo(page * pageSize)}
              onPageSize={(next) => {
                setPageSize(next);
                goTo(0);
              }}
              onPrevious={() => goTo(Math.max(0, offset - pageSize))}
              onNext={() => goTo(offset + pageSize)}
              summary={
                <p className="text-caption text-admin-soft tabular-nums">
                  {translate("admin.showingRange", {
                    start: String(start),
                    end: String(end),
                    total: String(total),
                  })}
                </p>
              }
            />
          </div>
        </div>
      </QueryGate>
    </>
  );
}
