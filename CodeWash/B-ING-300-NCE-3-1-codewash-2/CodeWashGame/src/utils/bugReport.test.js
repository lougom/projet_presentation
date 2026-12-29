import { describe, it, expect } from "vitest";
import {
  buildBugReport,
  collectSystemInfo,
  mailtoLink,
  MAX_DESCRIPTION_LENGTH,
  REPORT_FORMAT,
  reportFileName,
  validateDescription,
} from "./bugReport";

const report = (fields = {}) =>
  buildBugReport({
    description: "The memory cards do not flip",
    createdAt: "2026-12-03T10:15:00.000Z",
    system: { appVersion: "0.0.0+96f3e4b" },
    ...fields,
  });

describe("validateDescription", () => {
  it("asks for more when the description is empty or too short", () => {
    const tooShort = { key: "bugReport.errors.tooShort" };
    expect(validateDescription("")).toEqual(tooShort);
    expect(validateDescription("   bug   ")).toEqual(tooShort);
  });

  it("accepts a real description", () => {
    expect(validateDescription("The game froze")).toBeNull();
    expect(validateDescription("x".repeat(MAX_DESCRIPTION_LENGTH))).toBeNull();
  });

  it("refuses a description that is too long", () => {
    expect(validateDescription("x".repeat(MAX_DESCRIPTION_LENGTH + 1))).toEqual(
      { key: "bugReport.errors.tooLong", params: { max: 2000 } },
    );
  });
});

describe("collectSystemInfo", () => {
  it("reads the device from the browser objects it is given", () => {
    const nav = { userAgent: "Chrome/142", language: "fr-FR" };
    const win = {
      screen: { width: 1920, height: 1080 },
      innerWidth: 1280,
      innerHeight: 720,
    };
    expect(
      collectSystemInfo({
        appVersion: "1.0.0+abc",
        nav,
        win,
        startup: { appMounted: 900 },
      }),
    ).toEqual({
      appVersion: "1.0.0+abc",
      userAgent: "Chrome/142",
      language: "fr-FR",
      screen: "1920x1080",
      window: "1280x720",
      startup: { appMounted: 900 },
    });
  });

  it("says unknown instead of failing when something is missing", () => {
    expect(
      collectSystemInfo({ appVersion: null, nav: null, win: null }),
    ).toEqual({
      appVersion: "unknown",
      userAgent: "unknown",
      language: "unknown",
      screen: "unknown",
      window: "unknown",
      startup: {},
    });
    expect(
      collectSystemInfo({ win: { innerWidth: 800, innerHeight: 600 } }).screen,
    ).toBe("unknown");
  });

  it("knows the version of the build by default", () => {
    expect(collectSystemInfo().appVersion).toMatch(/^\d+\.\d+\.\d+\+\w+$/);
  });
});

describe("buildBugReport", () => {
  it("puts together what the player wrote and what the game knows", () => {
    const logs = [{ time: "t", level: "error", message: "boom" }];
    const screenshots = [
      { name: "screen-1.jpg", dataUrl: "data:image/jpeg;base64,AAA" },
    ];
    const built = buildBugReport({
      description: "  Cards do not flip  ",
      screenshots,
      gameFiles: { currentProfile_v1: "1" },
      logs,
      system: { appVersion: "1.0.0" },
      createdAt: "2026-12-03T10:15:00.000Z",
    });
    expect(built).toEqual({
      format: REPORT_FORMAT,
      createdAt: "2026-12-03T10:15:00.000Z",
      description: "Cards do not flip",
      system: { appVersion: "1.0.0" },
      logs,
      gameFiles: { currentProfile_v1: "1" },
      screenshots,
    });
  });

  it("has empty parts by default (no picture, no save, no log)", () => {
    expect(report()).toMatchObject({
      screenshots: [],
      gameFiles: null,
      logs: [],
    });
  });
});

describe("reportFileName", () => {
  it("is safe on every system (no colon)", () => {
    expect(reportFileName(report())).toBe(
      "bug-report-2026-12-03T10-15-00-000Z.json",
    );
  });
});

describe("mailtoLink", () => {
  const decode = (link) => {
    const [address, query] = link.split("?");
    const params = new URLSearchParams(query);
    return {
      address,
      subject: params.get("subject"),
      body: params.get("body"),
    };
  };

  it("writes to the contact, with the description, the version and the file to attach", () => {
    const { address, subject, body } = decode(
      mailtoLink("dev@school.test", report()),
    );
    expect(address).toBe("mailto:dev@school.test");
    expect(subject).toBe("Bug report 2026-12-03T10:15:00.000Z");
    expect(body).toContain("The memory cards do not flip");
    expect(body).toContain("Game version: 0.0.0+96f3e4b");
    expect(body).toContain("bug-report-2026-12-03T10-15-00-000Z.json");
  });

  it("shortens a long description, mail programs refuse very long links", () => {
    const { body } = decode(
      mailtoLink(
        "dev@school.test",
        report({ description: "y".repeat(1500), system: {} }),
      ),
    );
    expect(body).toContain(`${"y".repeat(1000)}...`);
    expect(body).not.toContain("y".repeat(1001));
    expect(body).toContain("Game version: unknown");
  });
});
