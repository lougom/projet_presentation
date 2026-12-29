// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { useState } from "react";
import { renderHook, act, cleanup } from "@testing-library/react";
import { useBattle } from "./useBattle";
import { createInitialSkills } from "../utils/skillStorage";
import { calculateMobHealth, calculateXPReward } from "../utils/gameUtils";
import { generateChallenge } from "../utils/challengeFactory";
import * as sounds from "../utils/soundManager";
import {
  BASE_ASSETS,
  HOSTILE_MOBS,
  FRIENDLY_MOBS,
} from "../constants/gameData";
import { seededRandom } from "../test/helpers";

// Characterization tests: they pin how a fight behaves today (useBattle.js, extracted from App.jsx),
// so the hook can be refactored without changing the game.
// Sounds are replaced by spies, randomness by a seeded generator, timers by fake ones.

vi.mock("../utils/soundManager", () => ({
  playClick: vi.fn(),
  playDeath: vi.fn(),
  playFail: vi.fn(),
  playLevelUp: vi.fn(),
  playNotification: vi.fn(),
  playSuccessfulHit: vi.fn(),
  playMobHurt: vi.fn(),
  playMobDeath: vi.fn(),
}));
// The real challenge factory, wrapped in a spy to see which difficulty it receives.
vi.mock("../utils/challengeFactory", async (importOriginal) => {
  const actual = await importOriginal();
  return { generateChallenge: vi.fn(actual.generateChallenge) };
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockImplementation(seededRandom(42));
  vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/**
 * Mounts useBattle the way App.jsx does: skills and stats live in React state next to it.
 * `skillPatches` changes some skills of a fresh save, e.g. { math: { level: 10 } }.
 */
const setup = (skillPatches = {}, { stats = {} } = {}) => {
  const initialSkills = createInitialSkills(seededRandom(7));
  for (const [id, patch] of Object.entries(skillPatches))
    Object.assign(initialSkills[id], patch);
  const deps = {
    checkAchievements: vi.fn(),
    setLootBox: vi.fn(),
    setSpokenText: vi.fn(),
    startBGM: vi.fn(),
    startVoiceListener: vi.fn(),
    stopVoiceRecognition: vi.fn(),
    challengeDataRef: { current: null },
  };
  const { result } = renderHook(() => {
    const [skills, setSkills] = useState(initialSkills);
    const [currentStats, setStats] = useState(stats);
    const battle = useBattle({ skills, setSkills, setStats, ...deps });
    return { skills, stats: currentStats, ...battle };
  });
  const game = {
    ...deps,
    get state() {
      return result.current;
    },
    start: (id) => act(() => result.current.startBattle(id)),
    end: () => act(() => result.current.endBattle()),
    hit: (id, times = 1) => {
      for (let i = 0; i < times; i++)
        act(() => result.current.handleSuccessHit(id));
    },
    miss: (id, times = 1) => {
      for (let i = 0; i < times; i++)
        act(() => result.current.handleSuccessHit(id, "WRONG"));
    },
    wait: (ms) =>
      act(() => {
        vi.advanceTimersByTime(ms);
      }),
  };
  return game;
};

describe("useBattle: starting and leaving a fight", () => {
  it("starts the fight with a challenge at the skill difficulty, and starts the music", () => {
    const game = setup({ math: { difficulty: 3 } });
    game.start("math");

    expect(game.state.battlingSkillId).toBe("math");
    expect(generateChallenge).toHaveBeenLastCalledWith("math", 3);
    expect(game.state.challengeData).toMatchObject({ type: "math" });
    expect(game.state.challengeData.answer).toBeTruthy();
    expect(game.challengeDataRef.current).toBe(game.state.challengeData);
    expect(game.startBGM).toHaveBeenCalledTimes(1);
    expect(sounds.playClick).toHaveBeenCalledTimes(1);
    expect(game.state.playerHealth).toBe(10);
  });

  it.each([
    [1, 2],
    [6, 7],
    [7, 7],
  ])(
    "against a miniboss (level 10) at difficulty %i, the challenge is at difficulty %i (one harder, max 7)",
    (difficulty, expected) => {
      const game = setup({ math: { level: 10, difficulty } });
      game.start("math");
      expect(generateChallenge).toHaveBeenLastCalledWith("math", expected);
    },
  );

  it("listens to the microphone for reading only when the browser has speech recognition", () => {
    const game = setup();
    game.start("reading");
    expect(game.startVoiceListener).not.toHaveBeenCalled();

    vi.stubGlobal("webkitSpeechRecognition", function FakeRecognition() {});
    game.start("reading");
    expect(game.startVoiceListener).toHaveBeenCalledWith("reading");

    game.start("math");
    expect(game.startVoiceListener).toHaveBeenCalledTimes(1);
  });

  it("leaving the fight clears the challenge and stops the microphone", () => {
    const game = setup();
    game.start("reading");
    game.end();

    expect(game.state.battlingSkillId).toBeNull();
    expect(game.state.challengeData).toBeNull();
    expect(game.challengeDataRef.current).toBeNull();
    expect(game.stopVoiceRecognition).toHaveBeenCalledTimes(1);
    expect(sounds.playClick).toHaveBeenCalledTimes(2);
  });
});

describe("useBattle: wrong answers", () => {
  it("against a regular mob, the player loses one heart and the mob does not change", () => {
    const game = setup();
    game.start("reading");
    const before = game.state.skills.reading;

    game.miss("reading");

    expect(game.state.playerHealth).toBe(9);
    expect(sounds.playFail).toHaveBeenCalledTimes(1);
    expect(game.state.skills.reading).toEqual(before);
  });

  it("against a boss (level 20), the boss heals completely and the player keeps every heart", () => {
    const game = setup({
      math: { level: 20, mobHealth: 12, mobMaxHealth: 60 },
    });
    game.start("math");

    game.miss("math");

    expect(game.state.skills.math.mobHealth).toBe(60);
    expect(game.state.playerHealth).toBe(10);
    expect(game.state.bossHealing).toBe("math");
    expect(sounds.playFail).toHaveBeenCalledTimes(1);

    game.wait(600); // BOSS_HEALING_ANIMATION_DURATION
    expect(game.state.bossHealing).toBeNull();
  });

  it("the 10th wrong answer kills the player: one level lost, a death counted, the fight ends after 2 s", () => {
    const game = setup(
      { writing: { level: 5, difficulty: 2 } },
      { stats: { totalDeaths: 1 } },
    );
    game.start("writing");

    game.miss("writing", 9);
    expect(game.state.playerHealth).toBe(1);
    expect(sounds.playDeath).not.toHaveBeenCalled();

    game.miss("writing");
    expect(sounds.playDeath).toHaveBeenCalledTimes(1);
    expect(game.state.showDeathOverlay).toBe(true);
    expect(game.state.playerHealth).toBe(10); // full health again for the next fight
    expect(game.state.stats.totalDeaths).toBe(2);
    expect(game.state.skills.writing).toMatchObject({
      level: 4,
      lostLevel: true,
      recoveryDifficulty: 1,
    });
    expect(game.state.battlingSkillId).toBe("writing");

    game.wait(100);
    expect(game.checkAchievements).toHaveBeenCalledTimes(1);
    expect(game.checkAchievements.mock.calls[0].slice(0, 2)).toEqual([
      { totalDeaths: 1 },
      { totalDeaths: 2 },
    ]);

    game.wait(1900);
    expect(game.state.battlingSkillId).toBeNull();
    expect(game.state.showDeathOverlay).toBe(false);
  });

  it("dying at level 1 keeps level 1 and does not mark a lost level", () => {
    const game = setup();
    game.start("reading");
    game.miss("reading", 10);
    expect(game.state.skills.reading).toMatchObject({
      level: 1,
      lostLevel: false,
      recoveryDifficulty: 1,
    });
  });
});

describe("useBattle: right answers", () => {
  it("a hit that does not kill: 12 damage, 20 XP, a damage number for 0.8 s, a hurt sound, the next challenge", () => {
    const game = setup();
    game.start("math");
    const mob = game.state.skills.math.currentMob;

    game.hit("math");

    expect(game.state.skills.math).toMatchObject({
      mobHealth: 48,
      xp: 20,
      level: 1,
      currentMob: mob,
    });
    expect(game.state.damageNumbers).toHaveLength(1);
    expect(game.state.damageNumbers[0]).toMatchObject({
      skillId: "math",
      val: 12,
    });
    expect(sounds.playMobHurt).toHaveBeenCalledWith(mob);
    expect(sounds.playSuccessfulHit).toHaveBeenCalledTimes(1);
    expect(generateChallenge).toHaveBeenCalledTimes(2); // start + next question
    expect(generateChallenge).toHaveBeenLastCalledWith("math", 1);

    game.wait(800);
    expect(game.state.damageNumbers).toEqual([]);
  });

  it("a hit without a skill does nothing", () => {
    const game = setup();
    const before = game.state.skills;
    game.hit(null);
    expect(game.state.skills).toBe(before);
    expect(sounds.playSuccessfulHit).not.toHaveBeenCalled();
  });

  it("the 5th hit kills a regular mob: level up, a new mob at full health, stats and achievements", () => {
    const game = setup();
    game.start("reading");
    const { currentMob: oldMob, readingMob: oldReadingMob } =
      game.state.skills.reading;

    game.hit("reading", 4);
    expect(game.state.skills.reading).toMatchObject({
      mobHealth: 12,
      xp: 80,
      level: 1,
    });

    game.hit("reading");
    const reading = game.state.skills.reading;
    expect(reading).toMatchObject({
      level: 2,
      xp: 0,
      mobHealth: 60,
      mobMaxHealth: 60,
      difficulty: 1,
    });
    expect(Object.keys(HOSTILE_MOBS)).toContain(reading.currentMob);
    expect(reading.currentMob).not.toBe(oldMob);
    expect(reading.readingMob).not.toBe(oldReadingMob);
    expect(game.state.stats).toEqual({
      battlesThisSession: 1,
      totalMobsDefeated: 1,
      uniqueMobsDefeated: [oldMob],
    });
    expect(sounds.playMobDeath).toHaveBeenCalledWith(oldMob);
    expect(sounds.playLevelUp).toHaveBeenCalledTimes(1);
    expect(game.setSpokenText).toHaveBeenCalledTimes(5); // reading clears the last spoken text after each hit
    expect(game.state.battlingSkillId).toBe("reading"); // the fight goes on with the next mob

    game.wait(100);
    expect(game.checkAchievements).toHaveBeenCalledTimes(1);
  });

  it("a miniboss (level 10) falls in one hit and counts as a miniboss", () => {
    const game = setup({ math: { level: 10 } });
    game.start("math");
    const miniboss = game.state.skills.math.currentMiniboss;

    game.hit("math");

    expect(game.state.damageNumbers[0].val).toBe(60);
    expect(game.state.skills.math).toMatchObject({
      level: 11,
      xp: 0,
      mobHealth: 60,
    });
    expect(game.state.stats).toEqual({
      battlesThisSession: 1,
      totalMinibossesDefeated: 1,
      uniqueMinibossesDefeated: [miniboss],
    });
  });

  it("beating the level-20 boss raises the difficulty, gives the first badge and shows the loot", () => {
    const game = setup({ math: { level: 20 } });
    game.start("math");
    const boss = game.state.skills.math.currentBoss;

    game.hit("math", 5);

    expect(game.state.skills.math).toMatchObject({
      level: 21,
      xp: 0,
      difficulty: 2,
      earnedBadges: [1],
      mobHealth: calculateMobHealth(2),
      mobMaxHealth: calculateMobHealth(2),
    });
    expect(game.setLootBox).toHaveBeenCalledWith({
      level: 20,
      skillId: "math",
      reward: "newRank",
      img: BASE_ASSETS.badges.Wood,
    });
    expect(sounds.playNotification).toHaveBeenCalledTimes(1);
    expect(game.state.stats).toEqual({
      battlesThisSession: 1,
      totalBossesDefeated: 1,
      uniqueBossesDefeated: [boss],
    });
  });

  it("Cleaning is exempt: its level-20 boss falls in one hit, without badge or harder difficulty", () => {
    const game = setup({ cleaning: { level: 20 } });
    game.start("cleaning");

    game.hit("cleaning");

    expect(game.state.skills.cleaning).toMatchObject({
      level: 21,
      difficulty: 1,
      earnedBadges: [],
    });
    expect(game.setLootBox).not.toHaveBeenCalled();
    expect(game.state.stats.totalBossesDefeated).toBe(1);
  });

  it("Memory: one win levels up, shows no damage number and ends the fight", () => {
    const game = setup();
    game.start("memory");

    game.hit("memory");

    expect(game.state.skills.memory).toMatchObject({ level: 2, xp: 0 });
    expect(Object.keys(FRIENDLY_MOBS)).toContain(
      game.state.skills.memory.memoryMob,
    );
    expect(game.state.damageNumbers).toEqual([]);
    expect(sounds.playSuccessfulHit).not.toHaveBeenCalled();
    expect(game.state.battlingSkillId).toBeNull();
  });

  it("after a death, the next win gives the lost level back (and the XP of the win is kept)", () => {
    const game = setup({
      reading: { level: 4, lostLevel: true, recoveryDifficulty: 1 },
    });
    game.start("reading");

    game.hit("reading", 5);

    // The level comes back, but the XP of the win (earned at level 4) is not enough for level 6.
    expect(game.state.skills.reading).toMatchObject({
      level: 5,
      xp: calculateXPReward(1, 4),
      lostLevel: false,
      recoveryDifficulty: null,
    });
    expect(game.state.showLevelRestored).toBe(true);
    expect(sounds.playNotification).toHaveBeenCalledTimes(1);
    expect(sounds.playLevelUp).not.toHaveBeenCalled();

    game.wait(2000);
    expect(game.state.showLevelRestored).toBe(false);
  });
});
