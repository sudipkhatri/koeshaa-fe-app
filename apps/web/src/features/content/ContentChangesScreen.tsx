"use client";

import { useState } from "react";

import { ChoiceField } from "@/components/ui/ChoiceField";
import { TablePager, type RowChoice } from "@/components/ui/data-table";
import { useMessages } from "@/lib/locale";

import { AdminIcon } from "@/components/admin/AdminIcon";
import { AdminPage } from "@/components/admin/AdminPage";
import { ChangeCard } from "./content-change-card";
import { changeKindLabel, changeStatusLabel } from "./content-change-labels";
import { useChanges, type ChangeKindFilter, type ChangeStatusFilter } from "./content-changes-api";
import { QueryGate } from "@/components/admin/QueryGate";

export function ContentChangesScreen() {
  const { translate } = useMessages();
  const [status, setStatus] = useState<ChangeStatusFilter>("in_review");
  const [kind, setKind] = useState<ChangeKindFilter>("any");
  const [pageSize, setPageSize] = useState<RowChoice>(20);
  const [offset, setOffset] = useState(0);
  const changes = useChanges(status, kind, pageSize, offset);
  const waiting = useChanges("in_review", "any", 1, 0);
  const items = changes.data?.items ?? [];
  const total = changes.data?.total ?? 0;
  const waitingTotal = waiting.data?.total;
  const start = items.length === 0 ? 0 : offset + 1;
  const end = offset + items.length;
  const pageCount = total === 0 ? 0 : Math.ceil(total / pageSize);
  const pageIndex = Math.floor(offset / pageSize);

  return (
    <AdminPage
      icon="content"
      description={translate("admin.pageInfo.contentChanges")}
      title={translate("admin.edits")}
      back={{ href: "/admin/content", label: translate("admin.content") }}
      badge={
        waitingTotal === undefined ? null : (
          <span className="rounded-full bg-reward-tint px-2.5 py-0.75 text-tag font-semibold text-on-reward-tint">
            {translate("admin.waitingCount", { count: String(waitingTotal) })}
          </span>
        )
      }
    >
      <div className="flex gap-3 rounded-xl bg-primary-tint px-4 py-3.5 text-on-primary-tint">
        <AdminIcon name="info" className="mt-0.5 size-5 shrink-0" />
        <p>
          {translate("admin.editsIntroBefore")}
          <strong className="font-semibold">{translate("admin.editsIntroApply")}</strong>
          {translate("admin.editsIntroMid")}
          <strong className="font-semibold">{translate("admin.editsIntroHold")}</strong>
          {translate("admin.editsIntroAfter")}
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3.5 rounded-xl border border-admin-border bg-admin-surface px-4.5 py-3.5">
        <ChoiceField
          label={translate("admin.status")}
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as ChangeStatusFilter);
            setOffset(0);
          }}
        >
          {(Object.keys(changeStatusLabel) as ChangeStatusFilter[]).map((value) => (
            <option key={value} value={value}>
              {translate(changeStatusLabel[value])}
            </option>
          ))}
        </ChoiceField>
        <ChoiceField
          label={translate("admin.kindOfItem")}
          value={kind}
          onChange={(event) => {
            setKind(event.target.value as ChangeKindFilter);
            setOffset(0);
          }}
        >
          {(Object.keys(changeKindLabel) as ChangeKindFilter[]).map((value) => (
            <option key={value} value={value}>
              {translate(changeKindLabel[value])}
            </option>
          ))}
        </ChoiceField>
        <p className="mb-2 min-w-0 grow basis-70 text-caption text-admin-soft">
          {translate("admin.editsFilterNote")}
        </p>
      </div>

      <QueryGate
        query={changes}
        isEmpty={changes.isSuccess && items.length === 0}
        emptyTitle="admin.emptyEdits"
        emptyMessage="admin.emptyEditsBody"
      >
        <div className="flex flex-col gap-5">
          {items.map((change) => (
            <ChangeCard key={change.id} change={change} />
          ))}
          <div className="overflow-hidden rounded-xl border border-admin-border bg-admin-surface">
            <TablePager
              shown={items.length}
              pageSize={pageSize}
              pending={changes.isFetching}
              hasPrevious={offset > 0}
              hasNext={end < total}
              pageIndex={pageIndex}
              pageCount={pageCount}
              onPage={(page) => setOffset(page * pageSize)}
              onPageSize={(next) => {
                setPageSize(next);
                setOffset(0);
              }}
              onPrevious={() => setOffset((current) => Math.max(0, current - pageSize))}
              onNext={() => setOffset((current) => current + pageSize)}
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

      <section className="flex flex-col gap-2 rounded-xl border border-admin-border bg-admin-surface px-5 py-4">
        <h2 className="text-micro font-semibold tracking-widest text-admin-soft uppercase">
          {translate("admin.editsMissingTitle")}
        </h2>
        <ul className="flex list-disc flex-col gap-1.5 pl-4.5 text-caption text-on-reward-tint">
          <li>{translate("admin.editsMissingNow")}</li>
          <li>{translate("admin.editsMissingNames")}</li>
          <li>{translate("admin.editsMissingReject")}</li>
        </ul>
      </section>
    </AdminPage>
  );
}
