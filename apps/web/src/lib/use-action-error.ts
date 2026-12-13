"use client";

import { useState } from "react";

import { errorMessage, formatRetryTime } from "@/lib/errors";
import { useMessages } from "@/lib/locale";

/** Shared try/catch for admin tool panels that show one failure string. */
export function useActionError() {
  const { locale, translate } = useMessages();
  const [failure, setFailure] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>, success?: string) {
    setFailure(null);
    setNote(null);
    try {
      await action();
      if (success) setNote(success);
    } catch (error) {
      setFailure(errorMessage(error, translate, (seconds) => formatRetryTime(seconds, locale)));
    }
  }

  return { failure, note, run, setFailure, setNote };
}
