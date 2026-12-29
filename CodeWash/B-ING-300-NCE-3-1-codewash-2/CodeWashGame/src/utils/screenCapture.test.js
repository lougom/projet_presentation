import { describe, it, expect, vi, afterEach } from "vitest";
import {
  canCaptureScreen,
  captureScreen,
  JPEG_QUALITY,
  readImageFile,
  waitForRepaint,
} from "./screenCapture";

afterEach(() => vi.unstubAllGlobals());

/** A browser that shares a 1920x1080 screen; `stop` tells whether the sharing was stopped. */
const fakeBrowser = ({ refuse = false, drawFails = false } = {}) => {
  const track = { stop: vi.fn() };
  const context = {
    drawImage: vi.fn(() => {
      if (drawFails) throw new Error("canvas lost");
    }),
  };
  const canvas = {
    getContext: () => context,
    toDataURL: vi.fn(() => "data:image/jpeg;base64,FRAME"),
  };
  const video = {
    play: vi.fn(async () => {}),
    videoWidth: 1920,
    videoHeight: 1080,
  };
  const getDisplayMedia = vi.fn(async () => {
    if (refuse) throw new DOMException("Permission denied", "NotAllowedError");
    return { getTracks: () => [track] };
  });
  const win = {
    navigator: { mediaDevices: { getDisplayMedia } },
    document: { createElement: (tag) => (tag === "video" ? video : canvas) },
  };
  return { win, track, canvas, video, context, getDisplayMedia };
};

describe("canCaptureScreen", () => {
  it("yes in the desktop app and in a browser with the Screen Capture API", () => {
    expect(
      canCaptureScreen({ codewashDesktop: { captureScreen: () => {} } }),
    ).toBe(true);
    expect(canCaptureScreen(fakeBrowser().win)).toBe(true);
  });

  it("no elsewhere (old browser, tests)", () => {
    expect(canCaptureScreen({ navigator: {} })).toBe(false);
    expect(canCaptureScreen(undefined)).toBe(false);
    expect(canCaptureScreen()).toBe(false);
  });
});

describe("captureScreen", () => {
  it("desktop app: asks Electron for a capture of the window", async () => {
    const win = {
      codewashDesktop: {
        captureScreen: vi.fn(async () => "data:image/jpeg;base64,WINDOW"),
      },
    };
    await expect(captureScreen(win)).resolves.toBe(
      "data:image/jpeg;base64,WINDOW",
    );
  });

  it("browser: keeps one frame of the shared screen as a JPEG, then stops sharing", async () => {
    const b = fakeBrowser();
    await expect(captureScreen(b.win)).resolves.toBe(
      "data:image/jpeg;base64,FRAME",
    );

    expect(b.getDisplayMedia).toHaveBeenCalledWith({
      video: true,
      preferCurrentTab: true,
    });
    expect(b.video.srcObject).toBeDefined();
    expect(b.canvas).toMatchObject({ width: 1920, height: 1080 });
    expect(b.context.drawImage).toHaveBeenCalledWith(b.video, 0, 0);
    expect(b.canvas.toDataURL).toHaveBeenCalledWith("image/jpeg", JPEG_QUALITY);
    expect(b.track.stop).toHaveBeenCalledOnce();
  });

  it("browser: null when the player closes the dialog of the browser", async () => {
    await expect(
      captureScreen(fakeBrowser({ refuse: true }).win),
    ).resolves.toBeNull();
  });

  it("browser: stops sharing the screen even when the capture fails", async () => {
    const b = fakeBrowser({ drawFails: true });
    await expect(captureScreen(b.win)).rejects.toThrow("canvas lost");
    expect(b.track.stop).toHaveBeenCalledOnce();
  });

  it("reads the real window by default", async () => {
    const win = {
      codewashDesktop: {
        captureScreen: async () => "data:image/jpeg;base64,DEFAULT",
      },
    };
    vi.stubGlobal("window", win);
    await expect(captureScreen()).resolves.toBe(
      "data:image/jpeg;base64,DEFAULT",
    );
  });
});

describe("waitForRepaint", () => {
  it("waits for two frames", async () => {
    const raf = vi.fn((callback) => callback());
    await waitForRepaint(raf);
    expect(raf).toHaveBeenCalledTimes(2);
  });

  it("uses requestAnimationFrame by default", async () => {
    const raf = vi.fn((callback) => callback());
    vi.stubGlobal("requestAnimationFrame", raf);
    await waitForRepaint();
    expect(raf).toHaveBeenCalledTimes(2);
  });
});

describe("readImageFile", () => {
  const fakeReader = (outcome) =>
    class {
      readAsDataURL(file) {
        if (outcome === "fails") {
          this.error = new Error(`cannot read ${file.name}`);
          this.onerror();
        } else {
          this.result = `data:${file.type};base64,IMG`;
          this.onload();
        }
      }
    };

  it("gives the picture as a data URL", async () => {
    const file = { name: "bug.png", type: "image/png" };
    await expect(readImageFile(file, fakeReader("works"))).resolves.toBe(
      "data:image/png;base64,IMG",
    );
  });

  it("fails when the file cannot be read", async () => {
    const file = { name: "bug.png", type: "image/png" };
    await expect(readImageFile(file, fakeReader("fails"))).rejects.toThrow(
      "cannot read bug.png",
    );
  });
});
