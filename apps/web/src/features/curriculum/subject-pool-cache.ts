import type { QueryClient } from "@tanstack/react-query";

/** Pools list their subjects and subjects show their pools, so both refresh together. */
export function refreshSubjectsAndPools(queryClient: QueryClient) {
  return () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "subjects"] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "pools"] });
  };
}
