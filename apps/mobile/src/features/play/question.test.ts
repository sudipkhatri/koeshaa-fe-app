import { playableQuestions } from "./question";

const base = { marks: "1", language: "en", revision: 1 };

describe("playableQuestions", () => {
  it("keeps choice questions and marks multi as multiple", () => {
    expect(
      playableQuestions([
        { ...base, id: "a", kind: "single", stem: "One", options: { choices: ["x", "y"] } },
        { ...base, id: "b", kind: "multi", stem: "Many", options: { choices: ["x", "y", "z"] } },
      ]),
    ).toEqual([
      { id: "a", stem: "One", choices: ["x", "y"], multiple: false },
      { id: "b", stem: "Many", choices: ["x", "y", "z"], multiple: true },
    ]);
  });

  it("leaves out questions without at least two choices", () => {
    expect(
      playableQuestions([
        { ...base, id: "a", kind: "written", stem: "Explain", options: null },
        { ...base, id: "b", kind: "single", stem: "One", options: { choices: ["x"] } },
        { ...base, id: "c", kind: "single", stem: "Odd", options: { choices: "x,y" } },
      ]),
    ).toEqual([]);
  });
});
