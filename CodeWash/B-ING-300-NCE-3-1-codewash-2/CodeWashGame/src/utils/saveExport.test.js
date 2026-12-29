import { describe, it, expect } from "vitest";
import { exportSave, saveKeys } from "./saveExport";
import { createMemoryStorage } from "../test/helpers";

describe("saveKeys", () => {
  it("lists the shared keys, the oldest save and the keys of each of the 3 profiles", () => {
    expect(saveKeys()).toEqual([
      "currentProfile_v1",
      "heroProfileNames_v1",
      "heroParentStatus_v1",
      "phantomEvent_lastSpawn_v1",
      "language_v1",
      "heroSkills_v23",
      "heroSkills_v23_p1",
      "borderEffect_p1",
      "borderColor_p1",
      "heroSkills_v23_p2",
      "borderEffect_p2",
      "borderColor_p2",
      "heroSkills_v23_p3",
      "borderEffect_p3",
      "borderColor_p3",
    ]);
  });
});

describe("exportSave", () => {
  it("copies the saved keys as stored text, and only the keys of the game", () => {
    const storage = createMemoryStorage({
      currentProfile_v1: "2",
      heroSkills_v23_p2: '{"skills":[],"theme":"minecraft"}',
      borderColor_p2: "#FFD700",
      someOtherSite: "not ours",
    });
    expect(exportSave(storage)).toEqual({
      currentProfile_v1: "2",
      heroSkills_v23_p2: '{"skills":[],"theme":"minecraft"}',
      borderColor_p2: "#FFD700",
    });
  });

  it("gives an empty object when nothing is saved", () => {
    expect(exportSave(createMemoryStorage())).toEqual({});
  });
});
