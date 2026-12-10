import { fireEvent, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { apiError } from "@/test/account-test-utils";
import { renderAdmin } from "@/test/admin-test-utils";
import { ORG, OTHER } from "@/test/school-portal-ids";
import { mockMeAndSchools, ok, renderSchool, school } from "@/test/school-portal-test-utils";
import { API, server } from "@/test/server";

import { InvalidSchool } from "./InvalidSchool";
import { SchoolMembershipGate } from "./SchoolApp";
import { SchoolPickerScreen } from "./SchoolPickerScreen";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => `/school/${ORG}`,
  useParams: () => ({ organisationId: ORG }),
}));

/** `/me/schools` fails once with `failure`, then lists two schools. */
function failSchoolsOnce(failure: () => Response) {
  mockMeAndSchools();
  let calls = 0;
  server.use(
    http.get(`${API}/api/v1/me/schools`, () => {
      calls += 1;
      return calls === 1 ? failure() : ok([school(ORG, "Everest"), school(OTHER, "Janata")]);
    }),
  );
}

describe("school picker failures", () => {
  it("shows No connection and lists the schools on Try again", async () => {
    failSchoolsOnce(() => HttpResponse.error());
    renderAdmin(<SchoolPickerScreen />);
    expect(await screen.findByRole("heading", { level: 1, name: "No connection" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("link", { name: /Everest/ })).toBeTruthy();
  });

  it("announces a server error and lists the schools on Try again", async () => {
    failSchoolsOnce(() => apiError("INTERNAL_ERROR", 500));
    renderAdmin(<SchoolPickerScreen />);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Oops, that was on us");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("link", { name: /Janata/ })).toBeTruthy();
  });
});

describe("school membership gate", () => {
  const gate = () => (
    <SchoolMembershipGate organisationId={ORG}>
      <p>School content</p>
    </SchoolMembershipGate>
  );

  it("opens the school for a member", async () => {
    mockMeAndSchools([school(ORG)]);
    renderSchool(gate());
    expect(await screen.findByText("School content")).toBeTruthy();
  });

  it("announces a failed school list and opens the school on Try again", async () => {
    failSchoolsOnce(() => apiError("INTERNAL_ERROR", 500));
    renderSchool(gate());
    expect((await screen.findByRole("alert")).textContent).toContain("Oops, that was on us");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("School content")).toBeTruthy();
  });

  it("refuses a school the user does not belong to", async () => {
    mockMeAndSchools([school(OTHER)]);
    renderSchool(gate());
    expect(
      await screen.findByRole("heading", { level: 1, name: "You cannot open this school." }),
    ).toBeTruthy();
    expect(screen.queryByText("School content")).toBeNull();
  });
});

describe("invalid school", () => {
  it("says the school was not found", () => {
    renderAdmin(<InvalidSchool />);
    expect(screen.getByRole("heading", { level: 1, name: "School not found" })).toBeTruthy();
  });
});
