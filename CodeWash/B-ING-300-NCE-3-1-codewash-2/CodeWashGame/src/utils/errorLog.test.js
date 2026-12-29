import { describe, it, expect, vi } from "vitest";
import {
  appErrorLog,
  createErrorLog,
  formatLogValue,
  installErrorLog,
} from "./errorLog";

const at = (iso) => () => new Date(iso);
const event = (type, fields) => Object.assign(new Event(type), fields);

describe("formatLogValue", () => {
  it("keeps the stack of an error, or its name and message when it has none", () => {
    const withStack = new Error("boom");
    expect(formatLogValue(withStack)).toContain("boom");
    expect(formatLogValue(withStack)).toBe(withStack.stack);

    const withoutStack = new TypeError("bad type");
    withoutStack.stack = "";
    expect(formatLogValue(withoutStack)).toBe("TypeError: bad type");
  });

  it("writes strings as they are and other values as JSON", () => {
    expect(formatLogValue("plain text")).toBe("plain text");
    expect(formatLogValue({ level: 3 })).toBe('{"level":3}');
    expect(formatLogValue(42)).toBe("42");
    expect(formatLogValue(undefined)).toBe("undefined");
  });

  it("does not throw on a circular object", () => {
    const loop = {};
    loop.self = loop;
    expect(formatLogValue(loop)).toBe("[object Object]");
  });
});

describe("createErrorLog", () => {
  it("records the time, the level and the values of each entry", () => {
    const log = createErrorLog({ now: at("2026-12-03T10:00:00.000Z") });
    log.add("error", ["[storage] unavailable:", "quota exceeded"]);
    expect(log.entries()).toEqual([
      {
        time: "2026-12-03T10:00:00.000Z",
        level: "error",
        message: "[storage] unavailable: quota exceeded",
      },
    ]);
  });

  it("keeps only the most recent entries", () => {
    const log = createErrorLog({
      limit: 2,
      now: at("2026-12-03T10:00:00.000Z"),
    });
    ["first", "second", "third"].forEach((text) => log.add("warn", [text]));
    expect(log.entries().map((entry) => entry.message)).toEqual([
      "second",
      "third",
    ]);
  });

  it("gives a copy: changing it does not change the log", () => {
    const log = createErrorLog({ now: at("2026-12-03T10:00:00.000Z") });
    log.add("warn", ["kept"]);
    log.entries()[0].message = "changed";
    expect(log.entries()[0].message).toBe("kept");
  });
});

describe("installErrorLog", () => {
  const setUp = () => {
    const log = createErrorLog({ now: at("2026-12-03T10:00:00.000Z") });
    const logger = { error: vi.fn(), warn: vi.fn(), log: vi.fn() };
    const original = { ...logger };
    const target = new EventTarget();
    const uninstall = installErrorLog(log, { target, logger });
    return { log, logger, original, target, uninstall };
  };

  it("records console.error and console.warn, and still prints them", () => {
    const { log, logger, original } = setUp();
    logger.error("game crashed", new Error("boom"));
    logger.warn("slow");
    logger.log("not recorded");

    expect(original.error).toHaveBeenCalledWith(
      "game crashed",
      expect.any(Error),
    );
    expect(original.warn).toHaveBeenCalledWith("slow");
    expect(log.entries().map((entry) => entry.level)).toEqual([
      "error",
      "warn",
    ]);
    expect(log.entries()[0].message).toContain("game crashed");
    expect(log.entries()[0].message).toContain("boom");
  });

  it("records uncaught errors and unhandled promise rejections", () => {
    const { log, target } = setUp();
    target.dispatchEvent(
      event("error", { error: new Error("undefined is not a function") }),
    );
    target.dispatchEvent(
      event("error", { error: null, message: "Script error." }),
    );
    target.dispatchEvent(
      event("unhandledrejection", { reason: "network down" }),
    );

    expect(log.entries()).toMatchObject([
      {
        level: "uncaught",
        message: expect.stringContaining("undefined is not a function"),
      },
      { level: "uncaught", message: "Script error." },
      { level: "unhandled rejection", message: "network down" },
    ]);
  });

  it("stops recording and gives the console back when uninstalled", () => {
    const { log, logger, original, target, uninstall } = setUp();
    uninstall();
    logger.error("after");
    target.dispatchEvent(event("error", { error: new Error("after") }));

    expect(logger.error).toBe(original.error);
    expect(logger.warn).toBe(original.warn);
    expect(log.entries()).toEqual([]);
  });

  it("the game has one log, ready to be installed", () => {
    expect(appErrorLog.entries()).toEqual(expect.any(Array));
  });
});
