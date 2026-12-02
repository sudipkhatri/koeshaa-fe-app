import { ApiError, NetworkError } from "@keoshaa/core";
import { t, type MessageKey } from "@keoshaa/i18n";
import { describe, expect, it, vi } from "vitest";

import { errorMessage } from "./errors";
import { applyFieldErrors } from "./form-errors";

const translate = (key: MessageKey) => t("en", key);
const clock = () => "10:00";

describe("errorMessage", () => {
  it("translates domain codes in both languages", () => {
    const error = new ApiError(409, { code: "ORGANISATION_PAN_EXISTS", message: "server text" });
    expect(errorMessage(error, translate, clock)).toBe(
      "Another school already uses this PAN number.",
    );
    expect(errorMessage(error, (key) => t("ne", key), clock)).toBe(
      "अर्को विद्यालयले यो प्यान नम्बर प्रयोग गरिसकेको छ।",
    );
  });

  it("never shows the server's own text for an unknown code", () => {
    const error = new ApiError(400, { code: "SOMETHING_NEW", message: "server text" });
    expect(errorMessage(error, translate, clock)).toBe(t("en", "errors.unknown"));
    expect(errorMessage(new NetworkError(), translate, clock)).toBe(t("en", "errors.network"));
  });
});

describe("applyFieldErrors", () => {
  it("maps a field error that comes with a domain code, not only VALIDATION_ERROR", () => {
    const setError = vi.fn();
    const error = new ApiError(409, {
      code: "IDENTIFIER_TAKEN",
      message: "taken",
      details: [{ field: "value", code: "IDENTIFIER_TAKEN", message: "phone" }],
    });
    applyFieldErrors(error, setError, translate, { value: "contact" });
    expect(setError).toHaveBeenCalledWith("contact", {
      message: t("en", "errors.IDENTIFIER_TAKEN"),
    });
  });

  it("maps snake_case password fields to the camelCase form fields", () => {
    const setError = vi.fn();
    const error = new ApiError(422, {
      code: "VALIDATION_ERROR",
      message: "bad",
      details: [
        { field: "current_password", code: "missing", message: "required" },
        { field: "new_password", code: "string_too_short", message: "short" },
      ],
    });
    applyFieldErrors(error, setError, translate);
    expect(setError).toHaveBeenCalledWith("currentPassword", {
      message: t("en", "errors.VALIDATION_ERROR"),
    });
    expect(setError).toHaveBeenCalledWith("newPassword", {
      message: t("en", "errors.VALIDATION_ERROR"),
    });
  });

  it("ignores details without a field", () => {
    const setError = vi.fn();
    applyFieldErrors(
      new ApiError(409, { code: "LEAD_CLOSED", message: "closed", details: [] }),
      setError,
      translate,
    );
    expect(setError).not.toHaveBeenCalled();
  });
});
