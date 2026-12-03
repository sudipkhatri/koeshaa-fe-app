"use client";

import { RouteError } from "@/components/ui/RouteError";

export default function AdminError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return <RouteError onRetry={retry} />;
}
