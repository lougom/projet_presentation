/**
 * Pictures for the bug report: a capture of the game screen, or an image file chosen by the player.
 * Results are data URLs, so they travel inside the JSON report.
 *
 * Screen capture:
 *  - desktop app: electron/preload.cjs exposes `window.codewashDesktop.captureScreen()`,
 *    which captures the game window without asking anything;
 *  - browser: the Screen Capture API. The browser asks which tab or screen to share, one frame is kept.
 */
export const JPEG_QUALITY = 0.85;

export const canCaptureScreen = (win = globalThis.window) =>
  Boolean(
    win?.codewashDesktop?.captureScreen ||
    win?.navigator?.mediaDevices?.getDisplayMedia,
  );

const grabFrame = async (stream, doc) => {
  const video = doc.createElement("video");
  video.muted = true;
  video.srcObject = stream;
  await video.play();
  const canvas = doc.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0);
  return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
};

/** A capture of the screen as a JPEG data URL, or null when the player closed the browser's dialog. */
export const captureScreen = async (win = globalThis.window) => {
  if (win.codewashDesktop?.captureScreen)
    return win.codewashDesktop.captureScreen();

  let stream;
  try {
    stream = await win.navigator.mediaDevices.getDisplayMedia({
      video: true,
      preferCurrentTab: true,
    });
  } catch {
    return null; // the player refused or closed the dialog
  }
  try {
    return await grabFrame(stream, win.document);
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
};

/** Resolves after the browser has painted twice, so a hidden dialog is really gone from the screen. */
export const waitForRepaint = (
  raf = (callback) => globalThis.requestAnimationFrame(callback),
) => new Promise((resolve) => raf(() => raf(resolve)));

/** An image file chosen by the player, as a data URL. */
export const readImageFile = (file, Reader = globalThis.FileReader) =>
  new Promise((resolve, reject) => {
    const reader = new Reader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
