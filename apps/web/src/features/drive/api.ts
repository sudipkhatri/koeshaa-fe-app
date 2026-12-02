"use client";

import type { components } from "@keoshaa/api-client";
import {
  useInfiniteQuery,
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";

import { cursorPage, requireData } from "@/features/admin/api";
import { api } from "@/lib/api";

export type DriveNode = components["schemas"]["NodeRead"];
export type DriveVersion = components["schemas"]["VersionRead"];

const LIST_STALE_MS = 15_000;
const CHECKING_POLL_MS = 5_000;

export const driveKeys = {
  all: ["drive"] as const,
  quota: ["drive", "quota"] as const,
  folder: (folderId: string | null, limit: number, cursor: string | null) =>
    ["drive", "folder", folderId, limit, cursor] as const,
  trash: (limit: number, cursor: string | null) => ["drive", "trash", limit, cursor] as const,
  versions: (nodeId: string) => ["drive", "versions", nodeId] as const,
};

export function refreshDrive(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: driveKeys.all });
}

export function useDrive() {
  return useQuery({
    queryKey: driveKeys.quota,
    staleTime: LIST_STALE_MS,
    queryFn: async () => {
      const { data } = await api.GET("/api/v1/drive");
      return requireData(data);
    },
  });
}

async function listFolder(folderId: string | null, limit: number, cursor: string | null) {
  const query = { limit, ...(cursor ? { cursor } : {}) };
  if (folderId) {
    const { data } = await api.GET("/api/v1/drive/nodes/{node_id}/children", {
      params: { path: { node_id: folderId }, query },
    });
    return cursorPage<DriveNode>(data);
  }
  const { data } = await api.GET("/api/v1/drive/children", { params: { query } });
  return cursorPage<DriveNode>(data);
}

/** Lists a folder (root when null), polling while any file is still being checked. */
export function useFolder(folderId: string | null, limit: number, cursor: string | null) {
  return useQuery({
    queryKey: driveKeys.folder(folderId, limit, cursor),
    staleTime: LIST_STALE_MS,
    placeholderData: keepPreviousData,
    queryFn: () => listFolder(folderId, limit, cursor),
    refetchInterval: (query) =>
      query.state.data?.items.some((node) => node.scan_status === "pending")
        ? CHECKING_POLL_MS
        : false,
  });
}

export function useTrash(limit: number, cursor: string | null) {
  return useQuery({
    queryKey: driveKeys.trash(limit, cursor),
    staleTime: LIST_STALE_MS,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data } = await api.GET("/api/v1/drive/trash", {
        params: { query: { limit, ...(cursor ? { cursor } : {}) } },
      });
      return cursorPage<DriveNode>(data);
    },
  });
}

export function useVersions(nodeId: string) {
  return useInfiniteQuery({
    queryKey: driveKeys.versions(nodeId),
    staleTime: LIST_STALE_MS,
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }) => {
      const { data } = await api.GET("/api/v1/drive/nodes/{node_id}/versions", {
        params: {
          path: { node_id: nodeId },
          query: { limit: 100, ...(pageParam ? { cursor: pageParam } : {}) },
        },
      });
      return cursorPage<DriveVersion>(data);
    },
    getNextPageParam: (page) => page.nextCursor,
  });
}

export function useCreateFolder(parentId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      const { data } = await api.POST("/api/v1/drive/folders", {
        body: { name: name.trim(), parent_id: parentId },
      });
      return requireData(data);
    },
    onSuccess: () => refreshDrive(queryClient),
  });
}

export function useRename() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { id: string; name: string }) => {
      const { data } = await api.PATCH("/api/v1/drive/nodes/{node_id}", {
        params: { path: { node_id: vars.id } },
        body: { name: vars.name.trim() },
      });
      return requireData(data);
    },
    onSuccess: () => refreshDrive(queryClient),
  });
}

export function useTrashNode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (nodeId: string) => {
      const { data } = await api.DELETE("/api/v1/drive/nodes/{node_id}", {
        params: { path: { node_id: nodeId } },
      });
      return requireData(data);
    },
    onSuccess: () => refreshDrive(queryClient),
  });
}

export function useRestore() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (nodeId: string) => {
      const { data } = await api.POST("/api/v1/drive/nodes/{node_id}/restore", {
        params: { path: { node_id: nodeId } },
      });
      return requireData(data);
    },
    onSuccess: () => refreshDrive(queryClient),
  });
}

/** Asks for a short-lived signed URL, then hands it to the browser. */
export function useDownload() {
  return useMutation({
    mutationFn: async (nodeId: string) => {
      const { data } = await api.GET("/api/v1/drive/nodes/{node_id}/download", {
        params: { path: { node_id: nodeId } },
      });
      const download = requireData(data);
      window.open(download.url, "_blank", "noopener,noreferrer");
      return download;
    },
  });
}
