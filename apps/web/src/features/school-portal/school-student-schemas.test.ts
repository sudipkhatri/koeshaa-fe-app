import { describe, expect, it } from "vitest";

import { studentCreateBody, studentPatchBody } from "./school-student-schemas";

describe("studentPatchBody", () => {
  const saved = {
    name: "Asha",
    gradeId: "01J9Z8Y7X6W5V4T3S2R1Q0P9G9",
    streamId: "",
    section: "A",
    parentPhone: "",
  };
  const otherGrade = "01J9Z8Y7X6W5V4T3S2R1Q0P9G8";

  it("sends only the name when only the name changed, so no class move is attempted", () => {
    expect(studentPatchBody({ ...saved, name: "Asha Rai " }, saved, { clearStream: true })).toEqual(
      { name: "Asha Rai" },
    );
  });

  it("sends nothing when nothing changed", () => {
    expect(studentPatchBody(saved, saved, { clearStream: false })).toEqual({});
  });

  it("sends the grade with a null stream when the new grade has no streams", () => {
    expect(
      studentPatchBody({ ...saved, gradeId: otherGrade }, saved, { clearStream: true }),
    ).toEqual({ grade_level_id: otherGrade, stream_id: null });
  });

  it("sends the grade with the picked stream", () => {
    const streamId = "01J9Z8Y7X6W5V4T3S2R1Q0P9T1";
    expect(studentPatchBody({ ...saved, streamId }, saved, { clearStream: false })).toEqual({
      grade_level_id: saved.gradeId,
      stream_id: streamId,
    });
  });

  it("omits the stream when it is unknown so an existing stream is not cleared", () => {
    expect(
      studentPatchBody({ ...saved, gradeId: otherGrade }, saved, { clearStream: false }),
    ).toEqual({ grade_level_id: otherGrade });
  });

  it("normalises the parent phone and clears the section", () => {
    expect(
      studentPatchBody({ ...saved, parentPhone: "9800000044", section: " " }, saved, {
        clearStream: false,
      }),
    ).toEqual({ parent_phone: "+9779800000044", section: null });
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
