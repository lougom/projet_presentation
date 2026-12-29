// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  act,
} from "@testing-library/react";
import App from "./App";
import { SKILL_DATA } from "./constants/gameData";
import { createFakeAudio } from "./test/helpers";

// Non-regression tests through the real screen: they click what a player clicks.
// The expected behaviour is the one of App.jsx before the split into hooks (commit 359f0c8),
// see TD-03 and TD-21 in docs_justif/DEBT.md.

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("Audio", createFakeAudio().FakeAudio);
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Mounts the game in a #root element, like index.html (fights and modals are portals into #root). */
const renderGame = () => {
  const root = document.createElement("div");
  root.id = "root";
  document.body.appendChild(root);
  return render(<App />, { container: root });
};

const iconButton = (container, iconClass) =>
  container.querySelector(`button svg.${iconClass}`).closest("button");

/** A drawer is open when it slid in (`translate-x-0`). */
const isPanelOpen = (title) =>
  screen
    .getByRole("heading", { name: title })
    .closest('[class*="translate-x"]')
    .className.includes("translate-x-0");
const panels = () => ({
  settings: isPanelOpen("Settings"),
  cosmetics: isPanelOpen("Themes & Cosmetics"),
  menu: isPanelOpen("Achievements"),
});

/** The card at a horizontal position of the carousel: 0 is the middle, 320 the next card, -320 the previous one. */
const cardAt = (container, x) =>
  container.querySelector(`div[style*="translateX(${x}px)"]`);
const skillAt = (container, x) => {
  const text = cardAt(container, x).textContent;
  return SKILL_DATA.find((s) => text.includes(s.fantasyName))?.id;
};
const centerSkill = (container) => skillAt(container, 0);

describe("App: the buttons at the top open their panel (TD-03)", () => {
  it("everything is closed when the game starts", () => {
    renderGame();
    expect(panels()).toEqual({
      settings: false,
      cosmetics: false,
      menu: false,
    });
  });

  it("the gear opens the settings", () => {
    const { container } = renderGame();
    fireEvent.click(iconButton(container, "lucide-settings"));
    expect(panels()).toEqual({ settings: true, cosmetics: false, menu: false });
  });

  it("the sparkles open the themes and cosmetics", () => {
    const { container } = renderGame();
    fireEvent.click(iconButton(container, "lucide-sparkles"));
    expect(panels()).toEqual({ settings: false, cosmetics: true, menu: false });
  });

  it("the menu button opens the achievements", () => {
    const { container } = renderGame();
    fireEvent.click(iconButton(container, "lucide-menu"));
    expect(panels()).toEqual({ settings: false, cosmetics: false, menu: true });
  });

  it("opening a panel closes the one that was open", () => {
    const { container } = renderGame();
    fireEvent.click(iconButton(container, "lucide-settings"));
    fireEvent.click(iconButton(container, "lucide-sparkles"));
    expect(panels()).toEqual({ settings: false, cosmetics: true, menu: false });
  });
});

const LAST_SKILL = SKILL_DATA[SKILL_DATA.length - 1].id; // the card on the left of Reading

describe("App: the carousel (TD-21)", () => {
  const chevron = (container, side) =>
    container.querySelector(`svg.animate-chevron-${side}`).closest("button");

  it("starts on the first skill; the right chevron shows the next one, the left chevron the previous one", () => {
    const { container } = renderGame();
    expect(centerSkill(container)).toBe("reading");

    fireEvent.click(chevron(container, "right"));
    expect(centerSkill(container)).toBe("math");

    fireEvent.click(chevron(container, "left"));
    fireEvent.click(chevron(container, "left"));
    expect(centerSkill(container)).toBe(LAST_SKILL); // it wraps around to the last card
  });

  it("clicking a side card brings it to the middle", () => {
    const { container } = renderGame();
    fireEvent.click(cardAt(container, 320));
    expect(centerSkill(container)).toBe("math");
  });

  it("during a fight, the cards cannot be moved", () => {
    const { container } = renderGame();
    fireEvent.click(
      screen.getByRole("button", { name: SKILL_DATA[0].actionName }),
    ); // start the fight on Reading

    fireEvent.click(cardAt(container, 320));
    const carousel = cardAt(container, 0).parentElement;
    fireEvent.mouseDown(carousel, { clientX: 600 });
    fireEvent.mouseMove(carousel, { clientX: 300 });

    // The middle card shows the fight, so look at its neighbours: still Reading's.
    expect(skillAt(container, 320)).toBe("math");
    expect(skillAt(container, -320)).toBe(LAST_SKILL);
  });
});

describe("App: theme and border changes are counted for the achievements (TD-07)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const savedStats = () =>
    JSON.parse(localStorage.getItem("heroSkills_v23_p1")).stats;
  /** The name shown in the "ACHIEVEMENT UNLOCKED!" toast, or null when there is no toast. */
  const toast = () =>
    screen
      .queryByRole("heading", { name: "ACHIEVEMENT UNLOCKED!" })
      ?.nextElementSibling.textContent.trim() ?? null;
  const waitForAchievements = () =>
    act(() => {
      vi.advanceTimersByTime(150);
    });

  it('choosing another theme counts one change, saves it and unlocks "Fashion Forward"', () => {
    const { container } = renderGame();
    fireEvent.click(iconButton(container, "lucide-sparkles"));

    fireEvent.click(
      screen.getByRole("button", { name: /K-Pop Demon Hunters/ }),
    );
    waitForAchievements();

    expect(savedStats().themeChanges).toBe(1);
    expect(toast()).toBe("Fashion Forward");
  });

  it("choosing the theme already in use counts nothing", () => {
    const { container } = renderGame();
    fireEvent.click(iconButton(container, "lucide-sparkles"));

    fireEvent.click(screen.getByRole("button", { name: /Minecraft/ }));
    waitForAchievements();

    expect(savedStats().themeChanges).toBe(0);
    expect(toast()).toBeNull();
  });

  it('choosing another border counts one change, saves it and unlocks "Framed!"', () => {
    // A Wood badge (first boss beaten) unlocks the second border.
    localStorage.setItem(
      "heroSkills_v23_p1",
      JSON.stringify({
        skills: { reading: { level: 21, difficulty: 2, earnedBadges: [1] } },
      }),
    );
    const { container } = renderGame();
    fireEvent.click(iconButton(container, "lucide-sparkles"));

    fireEvent.click(
      screen.getByRole("button", { name: /Customizable eternal glow/ }),
    );
    waitForAchievements();

    expect(savedStats().borderChanges).toBe(1);
    expect(localStorage.getItem("borderEffect_p1")).toBe("solid-picker");
    expect(toast()).toBe("Framed!");
  });
});
