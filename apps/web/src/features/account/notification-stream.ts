"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { apiBaseUrl } from "@/lib/env";
import { getAccessToken, refreshAccessToken } from "@/lib/session";

import { refreshNotifications } from "./notifications-api";

export interface StreamEvent {
  event: string;
  data: string;
}

export type StreamStatus = "idle" | "live" | "dropped";

const MAX_BACKOFF_MS = 30_000;

function parseBlock(block: string): StreamEvent | null {
  let event = "message";
  const data: string[] = [];
  for (const line of block.split("\n")) {
    if (line === "" || line.startsWith(":")) continue;
    const colon = line.indexOf(":");
    const field = colon === -1 ? line : line.slice(0, colon);
    const value = colon === -1 ? "" : line.slice(colon + 1).replace(/^ /, "");
    if (field === "event") event = value;
    if (field === "data") data.push(value);
  }
  return data.length > 0 ? { event, data: data.join("\n") } : null;
}

/** Reads a server-sent event body until it ends, calling `onEvent` for each event with data. */
export async function readEventStream(
  body: ReadableStream<Uint8Array>,
  onEvent: (event: StreamEvent) => void,
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n?/g, "\n");
    let boundary = buffer.indexOf("\n\n");
    while (boundary !== -1) {
      const parsed = parseBlock(buffer.slice(0, boundary));
      buffer = buffer.slice(boundary + 2);
      if (parsed) onEvent(parsed);
      boundary = buffer.indexOf("\n\n");
    }
  }
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      window.clearTimeout(timer);
      resolve();
    });
  });
}

type Attempt = "opened" | "failed" | "signedOut";

/** EventSource cannot send the bearer token, so the stream is read with fetch. */
async function connectOnce(
  signal: AbortSignal,
  onOpen: () => void,
  onEvent: () => void,
): Promise<Attempt> {
  const token = getAccessToken();
  if (!token) return "signedOut";
  try {
    const response = await fetch(`${apiBaseUrl}/api/v1/notifications/stream`, {
      headers: {
        Accept: "text/event-stream",
        Authorization: `Bearer ${token}`,
        "X-Auth-Mode": "cookie",
      },
      credentials: "include",
      cache: "no-store",
      signal,
    });
    if (response.status === 401) {
      await refreshAccessToken();
      return "failed";
    }
    if (!response.ok || !response.body) return "failed";
    onOpen();
    await readEventStream(response.body, onEvent);
    return "opened";
  } catch {
    return "failed";
  }
}

/** Keeps the notification lists fresh: live while the stream is open, on window focus otherwise. */
export function useNotificationStream(): StreamStatus {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<StreamStatus>("idle");

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const refresh = () => void refreshNotifications(queryClient);
    window.addEventListener("focus", refresh);

    void (async () => {
      let attempt = 0;
      while (!signal.aborted) {
        const result = await connectOnce(
          signal,
          () => {
            setStatus("live");
            refresh();
          },
          refresh,
        );
        if (signal.aborted) return;
        if (result !== "signedOut") setStatus("dropped");
        attempt = result === "opened" ? 0 : attempt + 1;
        await wait(Math.min(1000 * 2 ** attempt, MAX_BACKOFF_MS), signal);
      }
    })();

    return () => {
      controller.abort();
      window.removeEventListener("focus", refresh);
    };
  }, [queryClient]);

  return status;
}
