import { it, expect } from "vitest";
import { getBorderEffect } from "./borderEffect";

it("has no border effect when nothing is picked", () => {
  expect(getBorderEffect(null)).toEqual({
    appliedBorderEffect: "",
    borderStyle: {},
  });
});

it("solid is always gold, solid-picker takes the chosen colour", () => {
  expect(getBorderEffect("solid", "#123456").borderStyle.borderColor).toBe(
    "#FFD700",
  );
  expect(
    getBorderEffect("solid-picker", "#123456").borderStyle.borderColor,
  ).toBe("#123456");
  expect(getBorderEffect("solid-picker").borderStyle.borderColor).toBe(
    "#FFD700",
  );
});

it("gradient and sparkle get a colour, the other effects only a class", () => {
  expect(getBorderEffect("gradient", "#123456")).toEqual({
    appliedBorderEffect: "border-effect-gradient",
    borderStyle: { "--border-color": "#123456" },
  });
  expect(getBorderEffect("sparkle").borderStyle).toEqual({
    "--border-color": "#FFD700",
  });
  expect(getBorderEffect("fire")).toEqual({
    appliedBorderEffect: "border-effect-fire",
    borderStyle: {},
  });
});
