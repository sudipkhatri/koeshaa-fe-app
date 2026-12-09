"use client";

import { RouteError } from "@/components/ui/RouteError";

export default function SchoolError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return <RouteError onRetry={retry} />;
}
