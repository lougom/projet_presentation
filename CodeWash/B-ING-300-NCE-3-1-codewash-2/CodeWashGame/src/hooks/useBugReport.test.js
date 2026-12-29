// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { renderHook, act, cleanup } from "@testing-library/react";
import { MAX_IMAGE_BYTES, useBugReport } from "./useBugReport";
import { createMemoryStorage } from "../test/helpers";

afterEach(cleanup);

const fakeServices = (overrides = {}) => ({
  config: { endpoint: "http://reports.test/reports", email: "dev@school.test" },
  storage: createMemoryStorage({
    currentProfile_v1: "2",
    heroProfileNames_v1: '{"1":"Ana"}',
  }),
  errorLog: { entries: () => [{ time: "t", level: "error", message: "boom" }] },
  systemInfo: () => ({ appVersion: "1.0.0+abc" }),
  now: () => new Date("2026-12-03T10:15:00.000Z"),
  submit: vi.fn(async () => ({ status: "sent", ticketId: "42" })),
  canCapture: true,
  captureScreen: vi.fn(async () => "data:image/jpeg;base64,SCREEN"),
  waitForRepaint: vi.fn(async () => {}),
  readImageFile: async (file) => `data:${file.type};base64,FILE`,
  ...overrides,
});

const mount = (overrides) => {
  const services = fakeServices(overrides);
  const hook = renderHook(() => useBugReport(services));
  return {
    services,
    get state() {
      return hook.result.current;
    },
  };
};

const image = (name, size = 1000, type = "image/png") => ({ name, size, type });

describe("useBugReport", () => {
  it("starts with an empty form, the save included", () => {
    const r = mount();
    expect(r.state).toMatchObject({
      description: "",
      screenshots: [],
      includeSave: true,
      phase: "editing",
      error: null,
      result: null,
      canCapture: true,
      canAddScreenshot: true,
      config: {
        endpoint: "http://reports.test/reports",
        email: "dev@school.test",
      },
    });
  });

  it("does not send an empty description, and says why", async () => {
    const r = mount();
    await act(() => r.state.send());
    expect(r.state.error).toEqual({ key: "bugReport.errors.tooShort" });
    expect(r.state.phase).toBe("editing");
    expect(r.services.submit).not.toHaveBeenCalled();
  });

  it("sends the description, the pictures, the save, the error log and the device", async () => {
    const r = mount();
    act(() => r.state.setDescription("  The game froze in a fight  "));
    await act(() => r.state.capture());
    await act(() => r.state.send());

    const [report, options] = r.services.submit.mock.calls[0];
    expect(options).toEqual({ config: r.services.config });
    expect(report).toEqual({
      format: 1,
      createdAt: "2026-12-03T10:15:00.000Z",
      description: "The game froze in a fight",
      system: { appVersion: "1.0.0+abc" },
      logs: [{ time: "t", level: "error", message: "boom" }],
      gameFiles: { currentProfile_v1: "2", heroProfileNames_v1: '{"1":"Ana"}' },
      screenshots: [
        { name: "screen-1.jpg", dataUrl: "data:image/jpeg;base64,SCREEN" },
      ],
    });
    expect(r.state.phase).toBe("done");
    expect(r.state.result).toEqual({ status: "sent", ticketId: "42" });
  });

  it("leaves the save out when the player unticks it", async () => {
    const r = mount();
    act(() => {
      r.state.setDescription("Cards do not flip");
      r.state.setIncludeSave(false);
    });
    await act(() => r.state.send());
    expect(r.services.submit.mock.calls[0][0].gameFiles).toBeNull();
  });

  it("shows a failure instead of crashing when the sending throws", async () => {
    const r = mount({
      submit: async () => Promise.reject(new Error("disk full")),
    });
    act(() => r.state.setDescription("Cards do not flip"));
    await act(() => r.state.send());
    expect(r.state.result).toEqual({ status: "failed", reason: "disk full" });
    expect(r.state.phase).toBe("done");
  });

  describe("screen capture", () => {
    it("hides the dialog while capturing, then shows it again", async () => {
      let repainted;
      const r = mount({
        waitForRepaint: () => new Promise((resolve) => (repainted = resolve)),
      });
      let capturing;
      act(() => {
        capturing = r.state.capture();
      });
      expect(r.state.phase).toBe("capturing");

      await act(async () => {
        repainted();
        await capturing;
      });
      expect(r.state.phase).toBe("editing");
      expect(r.state.screenshots).toHaveLength(1);
    });

    it("adds nothing when the player closes the browser's dialog", async () => {
      const r = mount({ captureScreen: async () => null });
      await act(() => r.state.capture());
      expect(r.state.screenshots).toEqual([]);
      expect(r.state.error).toBeNull();
    });

    it("says so when the capture fails", async () => {
      const r = mount({
        captureScreen: async () => Promise.reject(new Error("no window")),
      });
      await act(() => r.state.capture());
      expect(r.state.error).toEqual({
        key: "bugReport.errors.capture",
        params: { reason: "no window" },
      });
      expect(r.state.phase).toBe("editing");
    });
  });

  describe("pictures from a file", () => {
    it("adds the pictures chosen by the player", async () => {
      const r = mount();
      await act(() =>
        r.state.addImageFiles([
          image("a.png"),
          image("b.jpg", 2000, "image/jpeg"),
        ]),
      );
      expect(r.state.screenshots).toEqual([
        { name: "a.png", dataUrl: "data:image/png;base64,FILE" },
        { name: "b.jpg", dataUrl: "data:image/jpeg;base64,FILE" },
      ]);
    });

    it("refuses what is not a picture, or a picture too heavy, and keeps the others", async () => {
      const r = mount();
      await act(() =>
        r.state.addImageFiles([
          image("notes.txt", 10, "text/plain"),
          image("ok.png"),
          image("huge.png", MAX_IMAGE_BYTES + 1),
        ]),
      );
      expect(r.state.screenshots.map((shot) => shot.name)).toEqual(["ok.png"]);
      expect(r.state.error).toEqual({
        key: "bugReport.errors.badFile",
        params: { name: "huge.png", max: 5 },
      });
    });

    it("keeps 3 pictures at most, and one can be removed", async () => {
      const r = mount();
      await act(() =>
        r.state.addImageFiles(
          ["1", "2", "3", "4"].map((n) => image(`${n}.png`)),
        ),
      );
      expect(r.state.screenshots.map((shot) => shot.name)).toEqual([
        "1.png",
        "2.png",
        "3.png",
      ]);
      expect(r.state.canAddScreenshot).toBe(false);

      act(() => r.state.removeScreenshot(1));
      expect(r.state.screenshots.map((shot) => shot.name)).toEqual([
        "1.png",
        "3.png",
      ]);
      expect(r.state.canAddScreenshot).toBe(true);
    });
  });

  it("uses the real game by default: no contact configured in the tests, no capture in jsdom", () => {
    const hook = renderHook(() => useBugReport());
    expect(hook.result.current.config).toEqual({ endpoint: null, email: null });
    expect(hook.result.current.canCapture).toBe(false);
  });
});
