"use client";

import { useRef, useState } from "react";

import { uploadFile } from "@/features/drive";
import { QueryGate } from "@/components/admin/QueryGate";
import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

import { ImportRowsPanel } from "./ImportRowsPanel";
import { SchoolPage } from "./SchoolPage";
import {
  useConfirmStudentImport,
  useCreateStudentImport,
  useDownloadImportPasswords,
  useDownloadImportTemplate,
  useStudentImport,
} from "./school-import-api";
import { Panel, SchoolButton } from "./school-ui";

export function SchoolImportScreen({ organisationId }: { organisationId: string }) {
  const { locale, translate } = useMessages();
  const fileInput = useRef<HTMLInputElement>(null);
  const template = useDownloadImportTemplate(organisationId);
  const create = useCreateStudentImport(organisationId);
  const confirm = useConfirmStudentImport(organisationId);
  const passwords = useDownloadImportPasswords(organisationId);
  const [importId, setImportId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const detail = useStudentImport(organisationId, importId, Boolean(importId));

  const status = detail.data?.status;
  const report = detail.data?.report;
  const canConfirm = status === "validated" || status === "uploaded";
  const confirmed = status === "confirmed";

  async function onPickFile(file: File | undefined) {
    if (!file) return;
    setActionError(null);
    setUploading(true);
    try {
      const node = await uploadFile({
        file,
        parentId: null,
        onProgress: () => undefined,
      });
      const created = await create.mutateAsync(node.id);
      setImportId(created.id);
    } catch (error) {
      setActionError(errorMessage(error, translate, (seconds) => formatRetryTime(seconds, locale)));
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  return (
    <SchoolPage
      icon="accounts"
      title={translate("school.import")}
      description={translate("school.importIntro")}
    >
      <Panel className="flex flex-col gap-3.5 p-4.5">
        <p className="text-caption text-admin-soft">{translate("school.importSteps")}</p>
        <div className="flex flex-wrap gap-2.5">
          <SchoolButton
            tone="quiet"
            pending={template.isPending}
            onClick={() => {
              setActionError(null);
              void template
                .mutateAsync("xlsx")
                .catch((error: unknown) =>
                  setActionError(
                    errorMessage(error, translate, (seconds) => formatRetryTime(seconds, locale)),
                  ),
                );
            }}
          >
            {translate("school.importDownloadXlsx")}
          </SchoolButton>
          <SchoolButton
            tone="quiet"
            pending={template.isPending}
            onClick={() => {
              setActionError(null);
              void template
                .mutateAsync("csv")
                .catch((error: unknown) =>
                  setActionError(
                    errorMessage(error, translate, (seconds) => formatRetryTime(seconds, locale)),
                  ),
                );
            }}
          >
            {translate("school.importDownloadCsv")}
          </SchoolButton>
          <SchoolButton
            pending={uploading || create.isPending}
            onClick={() => fileInput.current?.click()}
          >
            {translate(
              uploading || create.isPending ? "school.importUploading" : "school.importUpload",
            )}
          </SchoolButton>
          <input
            ref={fileInput}
            type="file"
            accept=".csv,.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
            className="sr-only"
            onChange={(event) => void onPickFile(event.target.files?.[0])}
          />
        </div>
        {actionError ? (
          <p role="alert" className="text-caption text-admin-danger">
            {actionError}
          </p>
        ) : null}
      </Panel>

      {importId ? (
        <QueryGate
          query={detail}
          isEmpty={false}
          emptyTitle="school.import"
          emptyMessage="school.importIntro"
        >
          {detail.data ? (
            <div className="flex flex-col gap-3.5">
              <Panel className="flex flex-col gap-2 p-4.5">
                <p className="font-semibold">
                  {translate("school.importStatus", {
                    status: translate(
                      confirmed
                        ? "school.importStatusConfirmed"
                        : canConfirm
                          ? "school.importStatusValidated"
                          : "school.importStatusOther",
                    ),
                  })}
                </p>
                {report ? (
                  <p className="text-caption text-admin-soft">
                    {translate("school.importReport", {
                      total: String(report.total),
                      free: String(report.free_seats),
                    })}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2.5 pt-1">
                  {canConfirm ? (
                    <SchoolButton
                      pending={confirm.isPending}
                      onClick={() => {
                        setActionError(null);
                        void confirm
                          .mutateAsync(importId)
                          .catch((error: unknown) =>
                            setActionError(
                              errorMessage(error, translate, (seconds) =>
                                formatRetryTime(seconds, locale),
                              ),
                            ),
                          );
                      }}
                    >
                      {translate("school.importConfirm")}
                    </SchoolButton>
                  ) : null}
                  {confirmed ? (
                    <SchoolButton
                      pending={passwords.isPending}
                      onClick={() => {
                        setActionError(null);
                        void passwords
                          .mutateAsync(importId)
                          .catch((error: unknown) =>
                            setActionError(
                              errorMessage(error, translate, (seconds) =>
                                formatRetryTime(seconds, locale),
                              ),
                            ),
                          );
                      }}
                    >
                      {translate("school.importPasswords")}
                    </SchoolButton>
                  ) : null}
                  <SchoolButton
                    tone="quiet"
                    onClick={() => {
                      setImportId(null);
                      setActionError(null);
                    }}
                  >
                    {translate("school.importStartOver")}
                  </SchoolButton>
                </div>
              </Panel>
              <ImportRowsPanel
                organisationId={organisationId}
                importId={importId}
                rows={detail.data.rows}
                editable={canConfirm}
              />
            </div>
          ) : null}
        </QueryGate>
      ) : null}
    </SchoolPage>
  );
}
