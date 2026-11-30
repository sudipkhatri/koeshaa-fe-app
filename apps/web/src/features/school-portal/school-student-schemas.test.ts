import { describe, expect, it } from "vitest";

import { studentCreateBody, studentPatchBody } from "./school-student-schemas";

describe("studentPatchBody", () => {
  const base = {
    name: "Asha",
    gradeId: "01J9Z8Y7X6W5V4T3S2R1Q0P9G9",
    streamId: "",
    section: "A",
    parentPhone: "",
  };

  it("omits stream_id when leave-as-is so an existing stream is not cleared", () => {
    expect(studentPatchBody(base, { clearStream: false })).toEqual({
      name: "Asha",
      grade_level_id: base.gradeId,
      section: "A",
      parent_phone: null,
    });
  });

  it("sends stream_id null when the grade has no streams", () => {
    expect(studentPatchBody(base, { clearStream: true }).stream_id).toBeNull();
  });

  it("sends stream_id when the user picks one", () => {
    const streamId = "01J9Z8Y7X6W5V4T3S2R1Q0P9T1";
    expect(studentPatchBody({ ...base, streamId }, { clearStream: false }).stream_id).toBe(
      streamId,
    );
  });
});

describe("studentCreateBody", () => {
  it("includes date_of_birth and normalises a parent phone", () => {
    expect(
      studentCreateBody({
        name: "Mina",
        gradeId: "01J9Z8Y7X6W5V4T3S2R1Q0P9G9",
        streamId: "",
        dateOfBirth: "2012-05-01",
        section: "",
        parentPhone: "9800000044",
      }),
    ).toMatchObject({
      name: "Mina",
      date_of_birth: "2012-05-01",
      parent_phone: "+9779800000044",
      stream_id: null,
    });
  });
});
