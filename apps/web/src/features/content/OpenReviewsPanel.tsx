"use client";

import { NetworkError } from "@keoshaa/core";
import { useId, useState } from "react";

import { StatusPill } from "@/components/ui/StatusPill";
import { TablePager, type RowChoice } from "@/components/ui/data-table";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { AdminButton } from "@/components/admin/AdminButton";
import { ApiNote } from "@/components/admin/ApiNote";
import { ADMIN_PERM, useAdminCapabilities } from "@/features/admin";
import { changeKindName } from "./content-change-labels";
import { useApproveReview, useOpenReviews, type Review } from "./content-reviews-api";

const OPEN_REVIEWS_ID = "open-reviews";

export function OpenReviewsPanel() {
  const { translate } = useMessages();
  const [pageSize, setPageSize] = useState<RowChoice>(20);
  const [offset, setOffset] = useState(0);
  const reviews = useOpenReviews(pageSize, offset);
  const items = reviews.data?.items ?? [];
  const total = reviews.data?.total ?? 0;

  if (reviews.isPending) return null;
  if (!reviews.error && total === 0) return null;

  const end = offset + items.length;
  const pageCount = Math.ceil(total / pageSize);

  return (
    <section
      id={OPEN_REVIEWS_ID}
      aria-labelledby={`${OPEN_REVIEWS_ID}-title`}
      className="overflow-hidden rounded-xl border border-reward bg-admin-surface"
    >
      <div className="flex flex-col gap-1.5 bg-reward-tint px-5 py-4">
        <h2 id={`${OPEN_REVIEWS_ID}-title`} className="text-body font-semibold">
          {translate("admin.openReviewsTitle")}
          {total > 0 ? (
            <span className="ml-2 rounded-full bg-admin-surface px-2 text-tag font-semibold text-on-reward-tint tabular-nums">
              {total}
            </span>
          ) : null}
        </h2>
        <p className="text-caption text-on-reward-tint">{translate("admin.openReviewsBody")}</p>
      </div>
      {reviews.error ? (
        <div className="flex flex-wrap items-center gap-3 px-5 py-4">
          <p className="text-caption text-admin-danger">
            {reviews.error instanceof NetworkError
              ? translate("state.offlineMessage")
              : translate("admin.openReviewsError")}
          </p>
          <AdminButton tone="quiet" size="sm" onClick={() => void reviews.refetch()}>
            {translate("ui.retry")}
          </AdminButton>
        </div>
      ) : (
        <>
          <ul className="flex flex-col divide-y divide-admin-rule">
            {items.map((review) => (
              <OpenReviewRow key={review.id} review={review} />
            ))}
          </ul>
          {total > pageSize ? (
            <TablePager
              shown={items.length}
              pageSize={pageSize}
              pending={reviews.isFetching}
              hasPrevious={offset > 0}
              hasNext={end < total}
              pageIndex={Math.floor(offset / pageSize)}
              pageCount={pageCount}
              onPage={(page) => setOffset(page * pageSize)}
              onPageSize={(next) => {
                setPageSize(next);
                setOffset(0);
              }}
              onPrevious={() => setOffset((current) => Math.max(0, current - pageSize))}
              onNext={() => setOffset((current) => current + pageSize)}
            />
          ) : null}
        </>
      )}
      <div className="border-t border-admin-rule px-5 py-4">
        <ApiNote what={translate("admin.openReviewsNote")} />
      </div>
    </section>
  );
}

function OpenReviewRow({ review }: { review: Review }) {
  const { locale, translate } = useMessages();
  const capabilities = useAdminCapabilities();
  const canReviewContent = capabilities.hasPermission(ADMIN_PERM.contentReview);
  const close = useApproveReview();
  const titleId = useId();
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const title = translate("admin.openReviewItem", {
    kind: changeKindName(review.entity_type, translate),
    id: review.entity_id.slice(-8),
  });

  async function closeIt() {
    setError("");
    setOffline(false);
    try {
      await close.mutateAsync(review.id);
    } catch (failure) {
      setOffline(failure instanceof NetworkError);
      setError(errorMessage(failure, translate, (seconds) => formatRetryTime(seconds, locale)));
    }
  }

  return (
    <li className="flex flex-wrap items-center gap-3 px-5 py-3.5">
      <span className="min-w-0 grow">
        <span id={titleId} className="block font-semibold">
          {title}
        </span>
        <span className="mt-0.75 block text-caption text-admin-soft">
          {translate("admin.openReviewRelease", { id: review.content_release_id.slice(-8) })}
        </span>
      </span>
      <StatusPill tone="reward">{translate("admin.reviewOpen")}</StatusPill>
      {canReviewContent ? (
        <AdminButton
          size="sm"
          pending={close.isPending}
          aria-describedby={titleId}
          onClick={() => void closeIt()}
        >
          {translate(offline ? "common.noConnection" : "admin.approveReview")}
        </AdminButton>
      ) : null}
      {error ? (
        <p role="alert" className="w-full text-caption text-admin-danger">
          {error}
        </p>
      ) : null}
    </li>
  );
}
