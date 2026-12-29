import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { Buffer } from "node:buffer";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createBugReportServer } from "../../scripts/bug-report-server.mjs";
import { buildBugReport } from "./bugReport";
import { postBugReport, submitBugReport } from "./bugReportSender";

// "How do you test that the report has been received?"
// The game's real sender talks over real HTTP to the real receiver (scripts/bug-report-server.mjs),
// then the test reads what landed on disk. Only the folder is temporary.

// The smallest valid PNG (1x1 pixel).
const PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

let dir;
let server;
let endpoint;
const serverLog = [];

const startServer = async (options = {}) => {
  const started = createBugReportServer({
    dir,
    log: (line) => serverLog.push(line),
    ...options,
  });
  await new Promise((resolve) => started.listen(0, "127.0.0.1", resolve));
  return {
    server: started,
    endpoint: `http://127.0.0.1:${started.address().port}/reports`,
  };
};
const stop = (running) => new Promise((resolve) => running.close(resolve));

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "bug-reports-"));
  ({ server, endpoint } = await startServer());
});
afterAll(async () => {
  await stop(server);
  await rm(dir, { recursive: true, force: true });
});

const report = buildBugReport({
  description: "The memory cards do not flip back",
  screenshots: [
    { name: "screen-1.png", dataUrl: `data:image/png;base64,${PNG_BASE64}` },
  ],
  gameFiles: {
    currentProfile_v1: "2",
    heroSkills_v23_p2: '{"theme":"minecraft"}',
  },
  logs: [
    {
      time: "2026-12-03T10:14:59.000Z",
      level: "error",
      message: "TypeError: card is undefined",
    },
  ],
  system: { appVersion: "0.0.0+96f3e4b", userAgent: "Chrome/142" },
  createdAt: "2026-12-03T10:15:00.000Z",
});

describe("bug report, from the game to the receiver", () => {
  it("the report arrives complete: description, device, picture, save and error log", async () => {
    const result = await submitBugReport(report, {
      config: { endpoint, email: null },
    });
    expect(result.status).toBe("sent");

    const folder = join(dir, result.ticketId);
    const stored = JSON.parse(
      await readFile(join(folder, "report.json"), "utf8"),
    );
    expect(stored).toMatchObject({
      format: 1,
      createdAt: "2026-12-03T10:15:00.000Z",
      description: "The memory cards do not flip back",
      system: { appVersion: "0.0.0+96f3e4b", userAgent: "Chrome/142" },
      screenshots: ["picture-1.png"],
    });
    expect(stored.gameFiles).toBeUndefined();
    expect(await readFile(join(folder, "picture-1.png"))).toEqual(
      Buffer.from(PNG_BASE64, "base64"),
    );
    expect(
      JSON.parse(await readFile(join(folder, "save.json"), "utf8")),
    ).toEqual(report.gameFiles);
    expect(await readFile(join(folder, "errors.log"), "utf8")).toBe(
      "2026-12-03T10:14:59.000Z [error] TypeError: card is undefined",
    );
    expect(serverLog).toContain(`report ${result.ticketId} received`);
  });

  it("a report without the save or pictures arrives too", async () => {
    const minimal = buildBugReport({
      description: "Music stops",
      createdAt: "2026-12-03T11:00:00.000Z",
    });
    const id = await postBugReport(minimal, endpoint);
    const stored = JSON.parse(
      await readFile(join(dir, id, "report.json"), "utf8"),
    );
    expect(stored).toMatchObject({
      description: "Music stops",
      screenshots: [],
    });
    await expect(readFile(join(dir, id, "save.json"))).rejects.toThrow();
  });

  it("a report without description is refused, so the game keeps it as a file", async () => {
    const empty = { ...report, description: "  " };
    await expect(postBugReport(empty, endpoint)).rejects.toThrow(
      "answered 400",
    );
  });

  it("refuses what is not a report", async () => {
    const notJson = await fetch(endpoint, {
      method: "POST",
      body: "{not json",
    });
    expect(notJson.status).toBe(400);
    const wrongRoute = await fetch(endpoint.replace("/reports", "/"), {
      method: "GET",
    });
    expect(wrongRoute.status).toBe(404);
  });

  it("lets the game call it from another origin (web) or from file:// (desktop app)", async () => {
    const preflight = await fetch(endpoint, { method: "OPTIONS" });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("access-control-allow-origin")).toBe("*");
    expect(preflight.headers.get("access-control-allow-headers")).toBe(
      "Content-Type",
    );
  });

  it("refuses a report that is too large", async () => {
    const small = await startServer({ maxBytes: 100 });
    await expect(postBugReport(report, small.endpoint)).rejects.toThrow(
      "answered 413",
    );
    await stop(small.server);
  });

  it("says so when it cannot store the report", async () => {
    const notAFolder = join(dir, "a-file");
    await writeFile(notAFolder, "");
    const broken = await startServer({ dir: notAFolder });
    await expect(postBugReport(report, broken.endpoint)).rejects.toThrow(
      "answered 500",
    );
    await stop(broken.server);
  });
});
