import { describe, it, expect, vi, afterEach } from "vitest";
import { buildBugReport } from "./bugReport";
import {
  downloadReport,
  openEmail,
  postBugReport,
  readBugReportConfig,
  submitBugReport,
} from "./bugReportSender";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const report = buildBugReport({
  description: "The game froze",
  createdAt: "2026-12-03T10:15:00.000Z",
  system: { appVersion: "1.0.0" },
});
const answer = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

describe("readBugReportConfig", () => {
  it("reads the server and the e-mail set at build time", () => {
    const env = {
      VITE_BUG_REPORT_ENDPOINT: " https://reports.school.test/reports ",
      VITE_BUG_REPORT_EMAIL: "dev@school.test",
    };
    expect(readBugReportConfig(env)).toEqual({
      endpoint: "https://reports.school.test/reports",
      email: "dev@school.test",
    });
  });

  it("treats an empty or invalid value as not configured", () => {
    expect(readBugReportConfig({})).toEqual({ endpoint: null, email: null });
    expect(
      readBugReportConfig({
        VITE_BUG_REPORT_ENDPOINT: "reports.test",
        VITE_BUG_REPORT_EMAIL: "not an email",
      }),
    ).toEqual({ endpoint: null, email: null });
  });

  it("nothing is configured for the tests (no .env.test)", () => {
    expect(readBugReportConfig()).toEqual({ endpoint: null, email: null });
  });
});

describe("postBugReport", () => {
  it("POSTs the report as JSON and gives back the report number of the server", async () => {
    const fetchFn = vi.fn(async () => answer(201, { id: 42 }));
    await expect(
      postBugReport(report, "http://reports.test/reports", fetchFn),
    ).resolves.toBe("42");

    const [url, request] = fetchFn.mock.calls[0];
    expect(url).toBe("http://reports.test/reports");
    expect(request.method).toBe("POST");
    expect(request.headers).toEqual({ "Content-Type": "application/json" });
    expect(JSON.parse(request.body)).toEqual(report);
  });

  it("fails when the server refuses the report", async () => {
    const fetchFn = async () => answer(500, { error: "disk full" });
    await expect(
      postBugReport(report, "http://reports.test/reports", fetchFn),
    ).rejects.toThrow("answered 500");
  });

  it("fails when the server does not give a report number (nothing proves it was received)", async () => {
    const fetchFn = async () => answer(200, {});
    await expect(
      postBugReport(report, "http://reports.test/reports", fetchFn),
    ).rejects.toThrow("report number");
  });

  it("uses the browser's fetch by default", async () => {
    const fetch = vi.fn(async () => answer(201, { id: "abc" }));
    vi.stubGlobal("fetch", fetch);
    await expect(
      postBugReport(report, "http://reports.test/reports"),
    ).resolves.toBe("abc");
    expect(fetch).toHaveBeenCalledOnce();
  });
});

describe("downloadReport", () => {
  it("saves the report as a JSON file through a temporary link, then frees the memory", () => {
    vi.useFakeTimers();
    const link = { click: vi.fn(), remove: vi.fn() };
    const doc = {
      createElement: vi.fn(() => link),
      body: { appendChild: vi.fn() },
    };
    const urls = {
      createObjectURL: vi.fn(() => "blob:report"),
      revokeObjectURL: vi.fn(),
    };

    expect(downloadReport(report, { doc, urls })).toBe(
      "bug-report-2026-12-03T10-15-00-000Z.json",
    );
    expect(doc.createElement).toHaveBeenCalledWith("a");
    expect(link).toMatchObject({
      href: "blob:report",
      download: "bug-report-2026-12-03T10-15-00-000Z.json",
    });
    expect(link.click).toHaveBeenCalledOnce();
    expect(link.remove).toHaveBeenCalledOnce();
    expect(urls.createObjectURL.mock.calls[0][0]).toBeInstanceOf(Blob);

    expect(urls.revokeObjectURL).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(urls.revokeObjectURL).toHaveBeenCalledWith("blob:report");
  });
});

describe("openEmail", () => {
  it("opens a mailto: link to the contact", () => {
    const open = vi.fn();
    openEmail("dev@school.test", report, open);
    expect(open.mock.calls[0][0]).toMatch(/^mailto:dev@school\.test\?subject=/);
  });

  it("uses window.open by default", () => {
    const open = vi.fn();
    vi.stubGlobal("open", open);
    openEmail("dev@school.test", report);
    expect(open).toHaveBeenCalledWith(
      expect.stringMatching(/^mailto:/),
      "_blank",
    );
  });
});

describe("submitBugReport", () => {
  const fakes = (post) => ({
    post: vi.fn(post),
    download: vi.fn(() => "bug-report.json"),
    openMail: vi.fn(),
  });

  it("sent: the server gave a report number, nothing is saved on the machine", async () => {
    const f = fakes(async () => "42");
    const config = {
      endpoint: "http://reports.test/reports",
      email: "dev@school.test",
    };
    await expect(submitBugReport(report, { config, ...f })).resolves.toEqual({
      status: "sent",
      ticketId: "42",
    });
    expect(f.post).toHaveBeenCalledWith(report, "http://reports.test/reports");
    expect(f.download).not.toHaveBeenCalled();
    expect(f.openMail).not.toHaveBeenCalled();
  });

  it("server unreachable: the report is saved as a file and an e-mail is prepared", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const f = fakes(async () => {
      throw new Error("Failed to fetch");
    });
    const config = {
      endpoint: "http://reports.test/reports",
      email: "dev@school.test",
    };
    await expect(submitBugReport(report, { config, ...f })).resolves.toEqual({
      status: "saved",
      fileName: "bug-report.json",
      email: "dev@school.test",
      reason: "Failed to fetch",
    });
    expect(f.download).toHaveBeenCalledWith(report);
    expect(f.openMail).toHaveBeenCalledWith("dev@school.test", report);
    expect(console.warn).toHaveBeenCalledWith(
      "[bug report] not sent:",
      "Failed to fetch",
    );
  });

  it("no server configured: saved as a file, without trying the network", async () => {
    const f = fakes(async () => "never");
    const result = await submitBugReport(report, {
      config: { endpoint: null, email: null },
      ...f,
    });
    expect(result).toEqual({
      status: "saved",
      fileName: "bug-report.json",
      email: null,
      reason: null,
    });
    expect(f.post).not.toHaveBeenCalled();
    expect(f.openMail).not.toHaveBeenCalled();
  });
});
