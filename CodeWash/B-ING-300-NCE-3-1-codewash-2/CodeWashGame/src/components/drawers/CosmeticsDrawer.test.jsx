// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  within,
} from "@testing-library/react";
import CosmeticsDrawer from "./CosmeticsDrawer";

// Characterization tests: they pin what the cosmetics drawer does before its two grids of border
// effects are merged into one component (duplication, see TD-15) and before its texts are translated.

afterEach(cleanup);

const open = (props = {}) => {
  const handlers = {
    setActiveTheme: vi.fn(),
    setSelectedBorder: vi.fn(),
    setBorderColor: vi.fn(),
  };
  render(
    <CosmeticsDrawer
      isOpen
      activeTheme="minecraft"
      selectedBorder="solid"
      borderColor="#00FF00"
      unlockedBorders={[]}
      unlockedAchievements={[]}
      {...handlers}
      {...props}
    />,
  );
  return handlers;
};
/** The tile (button) of a border effect, found by its name. */
const tile = (name) => screen.getAllByText(name)[0].closest("button");

describe("CosmeticsDrawer", () => {
  it("lists the themes; the active one cannot be clicked, another one is selected", () => {
    const h = open();
    expect(screen.getByAltText("Minecraft").closest("button").disabled).toBe(
      true,
    );
    fireEvent.click(screen.getByAltText("Pokemon").closest("button"));
    expect(h.setActiveTheme).toHaveBeenCalledWith("pokemon");
  });

  it("shows the 15 border effects with their name and description", () => {
    open();
    expect(screen.getAllByText("Default")).toHaveLength(2);
    for (const name of [
      "Copper",
      "Cloudy",
      "Lightning Rod",
      "Lifestream",
      "Frost",
      "Lava",
      "Nether Portal",
      "Legendary!",
    ]) {
      expect(tile(name)).toBeTruthy();
    }
    for (const name of [
      "Live Wire",
      "Cosmic Void",
      "Toxin",
      "Hologram",
      "Crystalline",
    ]) {
      expect(tile(name)).toBeTruthy();
    }
    expect(screen.getByText("Eternal golden radiance")).toBeTruthy();
    expect(screen.getByText("Caustic acid drip")).toBeTruthy();
  });

  it("the default border is always unlocked and marked ACTIVE when selected", () => {
    open();
    const solid = screen.getByText("Eternal golden radiance").closest("button");
    expect(solid.disabled).toBe(false);
    expect(within(solid).getByText("ACTIVE")).toBeTruthy();
    expect(solid.querySelector(".w-24").style.borderColor).toBe(
      "rgb(255, 215, 0)",
    );
  });

  it("a badge effect is locked until its badge is earned, with a tooltip that says which badge", () => {
    open();
    expect(tile("Copper").disabled).toBe(true);
    expect(screen.getByText("Stone Badge Required")).toBeTruthy();
    expect(
      screen.getByText("Earn the Stone badge to unlock this effect"),
    ).toBeTruthy();
  });

  it("an unlocked badge effect is selected on click", () => {
    const h = open({ unlockedBorders: ["Stone"] });
    expect(tile("Copper").disabled).toBe(false);
    expect(screen.queryByText("Stone Badge Required")).toBeNull();
    fireEvent.click(tile("Copper"));
    expect(h.setSelectedBorder).toHaveBeenCalledWith("gradient");
  });

  it("a locked effect does nothing on click", () => {
    const h = open();
    fireEvent.click(tile("Copper"));
    fireEvent.click(tile("Live Wire"));
    expect(h.setSelectedBorder).not.toHaveBeenCalled();
  });

  it("the custom colour: a second click opens the colour picker, which changes the colour", () => {
    const h = open({
      unlockedBorders: ["Wood"],
      selectedBorder: "solid-picker",
    });
    const picker = screen
      .getByText("Customizable eternal glow")
      .closest("button");
    expect(picker.querySelector(".w-24").style.borderColor).toBe(
      "rgb(0, 255, 0)",
    );
    expect(screen.queryByText("Color")).toBeNull();

    fireEvent.click(picker);
    expect(screen.getByText("Color")).toBeTruthy();
    expect(screen.getByText("#00FF00")).toBeTruthy();
    fireEvent.change(picker.querySelector('input[type="color"]'), {
      target: { value: "#123456" },
    });
    expect(h.setBorderColor).toHaveBeenCalledWith("#123456");
    expect(h.setSelectedBorder).not.toHaveBeenCalled();
  });

  it("an achievement effect shows its achievement, locked until it is unlocked", () => {
    open();
    expect(tile("Live Wire").disabled).toBe(true);
    expect(screen.getByText("Speed Demon")).toBeTruthy();
    expect(screen.getAllByText("✗ Locked").length).toBeGreaterThan(0);
  });

  it("an unlocked achievement effect is selected on click and says Unlocked", () => {
    const h = open({ unlockedAchievements: ["speed_demon"] });
    fireEvent.click(tile("Live Wire"));
    expect(h.setSelectedBorder).toHaveBeenCalledWith("livewire");
    expect(screen.getByText("✓ Unlocked")).toBeTruthy();
  });
});
