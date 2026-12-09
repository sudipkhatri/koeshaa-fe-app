"use client";

import type { components } from "@keoshaa/api-client";
import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { requireData } from "@/lib/pagination";

type Schemas = components["schemas"];

const ACCOUNT_STALE_MS = 60_000;

export function useAccount() {
  return useQuery({
    queryKey: ["me"],
    staleTime: ACCOUNT_STALE_MS,
    queryFn: fetchAccount,
  });
}

async function fetchAccount(): Promise<Schemas["MeRead"]> {
  const { data } = await api.GET("/api/v1/me");
  return requireData(data);
}
