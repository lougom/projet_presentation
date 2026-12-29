import { describe, it, expect } from "vitest";
import { getLevelStyle } from "./levelStyle";

// Pins the colours the card had when this was written inside SkillCard.jsx.
describe("getLevelStyle", () => {
  it.each([
    [1, "text-white", "border-stone-500"],
    [19, "text-white", "border-stone-500"],
    [20, "text-amber-700", "border-wood"],
    [39, "text-amber-700", "border-wood"],
    [40, "text-stone-400", "border-stone"],
    [60, "text-yellow-400", "border-gold"],
    [80, "text-gray-200", "border-iron"],
    [100, "text-emerald-400", "border-emerald"],
    [120, "text-cyan-300", "border-diamond"],
    [140, "text-gray-500", "border-netherite"],
    [160, "text-rainbow", "border-netherite"],
    [200, "text-rainbow", "border-netherite"],
  ])("level %i: %s, %s", (level, textColor, borderClass) => {
    expect(getLevelStyle(level)).toEqual({ textColor, borderClass });
  });
});
