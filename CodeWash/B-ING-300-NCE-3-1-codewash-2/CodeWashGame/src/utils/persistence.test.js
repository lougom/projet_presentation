import { describe, it, expect, vi, afterEach } from "vitest";
import {
  KEYS,
  loadCurrentProfile,
  loadProfileNames,
  loadParentStatus,
  saveGameState,
  resetProfile,
  loadCosmetics,
  saveCosmetics,
  loadPhantomLastSpawn,
  savePhantomLastSpawn,
  loadLanguage,
  saveLanguage,
  defaultProfileNames,
  defaultParentStatus,
} from "./persistence";
import {
  getStorageKey,
  loadSkills,
  loadTheme,
  loadStats,
} from "./skillStorage";
import { createMemoryStorage, seededRandom } from "../test/helpers";

afterEach(() => vi.restoreAllMocks());

describe("profile data", () => {
  it("uses the defaults when nothing is saved", () => {
    const storage = createMemoryStorage();
    expect(loadCurrentProfile(storage)).toBe(1);
    expect(loadProfileNames(storage)).toEqual({
      1: "Player 1",
      2: "Player 2",
      3: "Player 3",
    });
    expect(loadParentStatus(storage)).toEqual({ 1: false, 2: false, 3: false });
  });

  it("reads what was saved, with the same keys and formats as before the refactoring", () => {
    const storage = createMemoryStorage({
      currentProfile_v1: "3",
      heroProfileNames_v1: '{"1":"Ana","2":"Bo","3":"Cy"}',
      heroParentStatus_v1: '{"1":true,"2":false,"3":false}',
    });
    expect(loadCurrentProfile(storage)).toBe(3);
    expect(loadProfileNames(storage)[3]).toBe("Cy");
    expect(loadParentStatus(storage)[1]).toBe(true);
  });

  it("an unreadable value gives the default instead of crashing the app at start-up", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const storage = createMemoryStorage({
      currentProfile_v1: "abc",
      heroProfileNames_v1: "{bad",
      heroParentStatus_v1: "[",
    });
    expect(loadCurrentProfile(storage)).toBe(1);
    expect(loadProfileNames(storage)).toEqual(defaultProfileNames());
    expect(loadParentStatus(storage)).toEqual(defaultParentStatus());
  });
});

describe("saveGameState", () => {
  const state = (storage) => ({
    profileId: 2,
    skills: { reading: { level: 4 } },
    theme: "spy",
    stats: { totalMobsDefeated: 3 },
    profileNames: { 1: "A", 2: "B", 3: "C" },
    parentStatus: { 1: false, 2: true, 3: false },
    storage,
  });

  it("writes the profile under its own key, plus the shared data", () => {
    const storage = createMemoryStorage();
    saveGameState(storage, state());
    expect(Object.keys(storage.dump()).sort()).toEqual(
      [
        getStorageKey(2),
        KEYS.currentProfile,
        KEYS.profileNames,
        KEYS.parentStatus,
      ].sort(),
    );
    expect(storage.getItem(KEYS.currentProfile)).toBe("2");
    expect(JSON.parse(storage.getItem(getStorageKey(2)))).toEqual({
      skills: { reading: { level: 4 } },
      theme: "spy",
      stats: { totalMobsDefeated: 3 },
    });
  });

  it("what is saved can be loaded back (round trip)", () => {
    const storage = createMemoryStorage();
    const skills = loadSkills(2, { storage, random: seededRandom(1) });
    skills.reading.level = 12;
    saveGameState(storage, { ...state(), skills });
    expect(
      loadSkills(2, { storage, random: seededRandom(99) }).reading.level,
    ).toBe(12);
    expect(loadTheme(2, { storage })).toBe("spy");
    expect(loadStats(2, { storage }).totalMobsDefeated).toBe(3);
    expect(loadCurrentProfile(storage)).toBe(2);
    expect(loadParentStatus(storage)[2]).toBe(true);
  });
});

describe("resetProfile", () => {
  it("forgets the progress of that profile only, resets its name and parent status", () => {
    const storage = createMemoryStorage({
      [getStorageKey(1)]: '{"skills":{}}',
      [getStorageKey(2)]: '{"skills":{}}',
      heroSkills_v23: "{}",
      heroProfileNames_v1: '{"1":"Ana","2":"Bo","3":"Cy"}',
      heroParentStatus_v1: '{"1":true,"2":true,"3":true}',
    });
    resetProfile(storage, 1);
    expect(storage.getItem(getStorageKey(1))).toBeNull();
    expect(storage.getItem("heroSkills_v23")).toBeNull();
    expect(storage.getItem(getStorageKey(2))).not.toBeNull();
    expect(loadProfileNames(storage)).toEqual({
      1: "Player 1",
      2: "Bo",
      3: "Cy",
    });
    expect(loadParentStatus(storage)).toEqual({ 1: false, 2: true, 3: true });
  });

  it("keeps the legacy key when another profile is reset", () => {
    const storage = createMemoryStorage({ heroSkills_v23: "{}" });
    resetProfile(storage, 2);
    expect(storage.getItem("heroSkills_v23")).toBe("{}");
    expect(loadProfileNames(storage)[2]).toBe("Player 2");
  });
});

describe("cosmetics", () => {
  it("defaults to a solid gold border", () => {
    expect(loadCosmetics(createMemoryStorage(), 1)).toEqual({
      border: "solid",
      color: "#FFD700",
    });
  });

  it("is saved per profile", () => {
    const storage = createMemoryStorage();
    saveCosmetics(storage, 2, { border: "rainbow", color: "#00FF00" });
    expect(storage.dump()).toEqual({
      borderEffect_p2: "rainbow",
      borderColor_p2: "#00FF00",
    });
    expect(loadCosmetics(storage, 2)).toEqual({
      border: "rainbow",
      color: "#00FF00",
    });
    expect(loadCosmetics(storage, 1)).toEqual({
      border: "solid",
      color: "#FFD700",
    });
  });
});

describe("phantom cooldown", () => {
  it("is 0 when no phantom ever appeared, or when the value is unreadable", () => {
    expect(loadPhantomLastSpawn(createMemoryStorage())).toBe(0);
    expect(
      loadPhantomLastSpawn(
        createMemoryStorage({ [KEYS.phantomLastSpawn]: "x" }),
      ),
    ).toBe(0);
  });

  it("stores the time of the last spawn", () => {
    const storage = createMemoryStorage();
    savePhantomLastSpawn(storage, 1_800_000_000_000);
    expect(storage.getItem("phantomEvent_lastSpawn_v1")).toBe("1800000000000");
    expect(loadPhantomLastSpawn(storage)).toBe(1_800_000_000_000);
  });
});

describe("language", () => {
  it("is null until a language is chosen in the menu", () => {
    expect(loadLanguage(createMemoryStorage())).toBeNull();
  });

  it("stores the code of the chosen language, shared by the 3 profiles", () => {
    const storage = createMemoryStorage();
    saveLanguage(storage, "fr");
    expect(storage.dump()).toEqual({ language_v1: "fr" });
    expect(loadLanguage(storage)).toBe("fr");
  });
});
