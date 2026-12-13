"use client";

import type { components } from "@keoshaa/api-client";
import { ApiError } from "@keoshaa/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { organisationKeys } from "@/features/organisations";
import { api } from "@/lib/api";
import { apiBaseUrl } from "@/lib/env";
import { LIST_STALE_MS, requireData } from "@/lib/pagination";
import { fetchWithSession, getAccessToken } from "@/lib/session";

import { schoolDataKeys } from "./school-students-api";

type ImportRead = components["schemas"]["ImportRead"];
type ImportDetail = components["schemas"]["ImportDetail"];
type ImportConfirmed = components["schemas"]["ImportConfirmed"];
type TemplateFormat = components["schemas"]["TemplateFormat"];

export const schoolImportKeys = {
  detail: (organisationId: string, importId: string) =>
    [...organisationKeys.one(organisationId), "student-import", importId] as const,
};

/** OpenAPI paths (binary responses use raw fetch, not openapi-fetch). */
const IMPORT_TEMPLATE_PATH =
  "/api/v1/organisations/{organisation_id}/student-imports/template" as const;
const IMPORT_PASSWORDS_PATH =
  "/api/v1/organisations/{organisation_id}/student-imports/{import_id}/passwords" as const;

async function downloadBinary(path: string, filename: string): Promise<void> {
  const token = getAccessToken();
  const headers = new Headers({ "X-Auth-Mode": "cookie" });
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetchWithSession(new Request(`${apiBaseUrl}${path}`, { headers }));
  if (!response.ok) {
    throw new ApiError(response.status, {
      code: `HTTP_${response.status}`,
      message: `HTTP_${response.status}`,
    });
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function useDownloadImportTemplate(organisationId: string) {
  return useMutation({
    mutationFn: async (format: TemplateFormat) => {
      const path = IMPORT_TEMPLATE_PATH.replace("{organisation_id}", organisationId);
      await downloadBinary(
        `${path}?format=${format}`,
        format === "xlsx" ? "students-template.xlsx" : "students-template.csv",
      );
    },
  });
}

export function useCreateStudentImport(organisationId: string) {
  return useMutation({
    mutationFn: async (fileId: string): Promise<ImportRead> => {
      const { data } = await api.POST("/api/v1/organisations/{organisation_id}/student-imports", {
        params: { path: { organisation_id: organisationId } },
        body: { file_id: fileId },
      });
      return requireData(data);
    },
  });
}

export function useStudentImport(
  organisationId: string,
  importId: string | null,
  enabled: boolean,
) {
  return useQuery({
    queryKey: schoolImportKeys.detail(organisationId, importId ?? ""),
    enabled: enabled && Boolean(importId),
    staleTime: LIST_STALE_MS,
    queryFn: async (): Promise<ImportDetail> => {
      const { data } = await api.GET(
        "/api/v1/organisations/{organisation_id}/student-imports/{import_id}",
        {
          params: {
            path: { organisation_id: organisationId, import_id: importId! },
            query: { limit: 100 },
          },
        },
      );
      return requireData(data);
    },
  });
}

export function usePatchImportRow(organisationId: string, importId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      rowId,
      data: rowData,
    }: {
      rowId: string;
      data: Record<string, string>;
    }): Promise<ImportDetail> => {
      const { data } = await api.PATCH(
        "/api/v1/organisations/{organisation_id}/student-imports/{import_id}/rows/{row_id}",
        {
          params: {
            path: {
              organisation_id: organisationId,
              import_id: importId,
              row_id: rowId,
            },
          },
          body: { data: rowData },
        },
      );
      return requireData(data);
    },
    onSuccess: (detail) => {
      queryClient.setQueryData(schoolImportKeys.detail(organisationId, importId), detail);
    },
  });
}

export function useConfirmStudentImport(organisationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (importId: string): Promise<ImportConfirmed> => {
      const { data } = await api.POST(
        "/api/v1/organisations/{organisation_id}/student-imports/{import_id}/confirm",
        {
          params: { path: { organisation_id: organisationId, import_id: importId } },
        },
      );
      return requireData(data);
    },
    onSuccess: (_result, importId) => {
      void queryClient.invalidateQueries({
        queryKey: schoolImportKeys.detail(organisationId, importId),
      });
      void queryClient.invalidateQueries({
        queryKey: [...organisationKeys.one(organisationId), "students"],
      });
      void queryClient.invalidateQueries({ queryKey: schoolDataKeys.seats(organisationId) });
      void queryClient.invalidateQueries({ queryKey: schoolDataKeys.progress(organisationId) });
    },
  });
}

export function useDownloadImportPasswords(organisationId: string) {
  return useMutation({
    mutationFn: async (importId: string) => {
      const path = IMPORT_PASSWORDS_PATH.replace("{organisation_id}", organisationId).replace(
        "{import_id}",
        importId,
      );
      await downloadBinary(path, "student-passwords.csv");
    },
  });
}
