import { describe, expect, it } from "vitest";

import { readEventStream, type StreamEvent } from "./notification-stream";

function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

async function collect(chunks: string[]): Promise<StreamEvent[]> {
  const events: StreamEvent[] = [];
  await readEventStream(streamOf(chunks), (event) => events.push(event));
  return events;
}

describe("readEventStream", () => {
  it("joins an event split across chunks", async () => {
    expect(await collect(["event: notifica", 'tion\ndata: {"id":1}', "\n\n"])).toEqual([
      { event: "notification", data: '{"id":1}' },
    ]);
  });

  it("ignores heartbeats and comments, and defaults the event name", async () => {
    expect(await collect([": ping\n\n", "data: hello\n\n"])).toEqual([
      { event: "message", data: "hello" },
    ]);
  });

  it("joins multi-line data and accepts CRLF line endings", async () => {
    expect(await collect(["data: one\r\ndata: two\r\n\r\n"])).toEqual([
      { event: "message", data: "one\ntwo" },
    ]);
  });

  it("keeps Nepali text whole when a character is split between chunks", async () => {
    const bytes = new TextEncoder().encode("data: नमस्ते\n\n");
    const events: StreamEvent[] = [];
    await readEventStream(
      new ReadableStream({
        start(controller) {
          controller.enqueue(bytes.slice(0, 8));
          controller.enqueue(bytes.slice(8));
          controller.close();
        },
      }),
      (event) => events.push(event),
    );
    expect(events).toEqual([{ event: "message", data: "नमस्ते" }]);
  });
});
