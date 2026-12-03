import { screen } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";

import { API, errorBody } from "@/test/api";
import { renderSignedIn } from "@/test/render";
import { server } from "@/test/server";
import { setupSignedInServer } from "@/test/signed-in-server";

import { SparksScreen } from "./SparksScreen";

jest.mock("expo-router", () => ({
  router: jest.requireActual("@/test/router-mock").routerMock,
}));

setupSignedInServer();

function sparksBody(entries: unknown[]) {
  return HttpResponse.json({
    success: true,
    data: { balance: { earned: 42, spent: 5, waiting: 12 }, entries, next_cursor: null },
    meta: {},
  });
}

describe("Sparks", () => {
  it("shows the balance and the ledger", async () => {
    server.use(
      http.get(`${API}/api/v1/me/sparks`, () =>
        sparksBody([
          {
            id: "01J9Z8Y7X6W5V4T3S2R1Q0P9A1",
            day: "2026-12-02",
            reason: "idea_learnt",
            amount: 5,
            paid_on: "2026-12-02",
          },
          {
            id: "01J9Z8Y7X6W5V4T3S2R1Q0P9A2",
            day: "2026-12-03",
            reason: "mistake_fixed",
            amount: 5,
            paid_on: null,
          },
        ]),
      ),
    );
    await renderSignedIn(<SparksScreen />);
    expect(await screen.findByText("42")).toBeTruthy();
    expect(screen.getByText("+12")).toBeTruthy();
    expect(screen.getByText("Idea learnt")).toBeTruthy();
    expect(screen.getByText("Mistake fixed")).toBeTruthy();
    expect(screen.getByText(/waiting$/)).toBeTruthy();
  });

  it("shows the empty ledger", async () => {
    server.use(http.get(`${API}/api/v1/me/sparks`, () => sparksBody([])));
    await renderSignedIn(<SparksScreen />);
    expect(await screen.findByText("No Sparks yet")).toBeTruthy();
  });

  it("shows an error when the ledger cannot load", async () => {
    server.use(
      http.get(`${API}/api/v1/me/sparks`, () =>
        HttpResponse.json(errorBody("HTTP_500"), { status: 500 }),
      ),
    );
    await renderSignedIn(<SparksScreen />);
    expect(await screen.findByText("Oops, that was on us")).toBeTruthy();
  });

  it("shows no connection", async () => {
    server.use(http.get(`${API}/api/v1/me/sparks`, () => HttpResponse.error()));
    await renderSignedIn(<SparksScreen />);
    expect(await screen.findByText("No connection")).toBeTruthy();
  });
});
