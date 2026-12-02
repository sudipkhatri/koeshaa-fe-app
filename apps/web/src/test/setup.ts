import { cleanup, configure } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";

import { resetPageViews } from "@/lib/page-views";

import { server } from "./server";

configure({ asyncUtilTimeout: 4000 });

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  cleanup();
  resetPageViews();
  server.resetHandlers();
});
afterAll(() => server.close());
