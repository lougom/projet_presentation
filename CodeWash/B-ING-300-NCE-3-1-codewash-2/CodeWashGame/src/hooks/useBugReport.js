/**
 * State of the bug report form: description, pictures, options, and the result of the sending.
 * Every dependency on the outside world is a service with a real default; tests replace them.
 *
 * error: the message to show, as { key, params } of its text in the dictionaries (src/i18n), or null.
 * phase: "editing" -> "capturing" (the dialog hides while the screen is captured) -> "editing"
 *        "editing" -> "sending" -> "done" (result: see submitBugReport in utils/bugReportSender.js)
 */
import { useState } from "react";
import {
  buildBugReport,
  collectSystemInfo,
  MAX_SCREENSHOTS,
  validateDescription,
} from "../utils/bugReport";
import { readBugReportConfig, submitBugReport } from "../utils/bugReportSender";
import { systemClock } from "../utils/clock";
import { appErrorLog } from "../utils/errorLog";
import { exportSave } from "../utils/saveExport";
import {
  canCaptureScreen,
  captureScreen,
  readImageFile,
  waitForRepaint,
} from "../utils/screenCapture";
import { getStartupMetrics } from "../utils/startupMetrics";
import { systemStorage } from "../utils/storage";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const defaultServices = () => ({
  config: readBugReportConfig(),
  storage: systemStorage,
  errorLog: appErrorLog,
  systemInfo: () => collectSystemInfo({ startup: getStartupMetrics() }),
  now: systemClock,
  submit: submitBugReport,
  canCapture: canCaptureScreen(),
  captureScreen,
  waitForRepaint,
  readImageFile,
});

export const useBugReport = (overrides = {}) => {
  const services = { ...defaultServices(), ...overrides };
  const [description, setDescription] = useState("");
  const [screenshots, setScreenshots] = useState([]);
  const [includeSave, setIncludeSave] = useState(true);
  const [phase, setPhase] = useState("editing");
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const addScreenshot = (name, dataUrl) =>
    setScreenshots((list) =>
      list.length >= MAX_SCREENSHOTS ? list : [...list, { name, dataUrl }],
    );

  const removeScreenshot = (index) =>
    setScreenshots((list) => list.filter((_, i) => i !== index));

  const addImageFiles = async (files) => {
    setError(null);
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/") || file.size > MAX_IMAGE_BYTES) {
        setError({
          key: "bugReport.errors.badFile",
          params: { name: file.name, max: MAX_IMAGE_BYTES / 1024 / 1024 },
        });
        continue;
      }
      addScreenshot(file.name, await services.readImageFile(file));
    }
  };

  const capture = async () => {
    setError(null);
    setPhase("capturing");
    try {
      await services.waitForRepaint();
      const dataUrl = await services.captureScreen();
      if (dataUrl)
        addScreenshot(`screen-${screenshots.length + 1}.jpg`, dataUrl);
    } catch (captureError) {
      setError({
        key: "bugReport.errors.capture",
        params: { reason: captureError.message },
      });
    } finally {
      setPhase("editing");
    }
  };

  const send = async () => {
    const problem = validateDescription(description);
    setError(problem);
    if (problem) return;

    setPhase("sending");
    const report = buildBugReport({
      description,
      screenshots,
      gameFiles: includeSave ? exportSave(services.storage) : null,
      logs: services.errorLog.entries(),
      system: services.systemInfo(),
      createdAt: services.now().toISOString(),
    });
    try {
      setResult(await services.submit(report, { config: services.config }));
    } catch (sendError) {
      setResult({ status: "failed", reason: sendError.message });
    }
    setPhase("done");
  };

  return {
    config: services.config,
    canCapture: services.canCapture,
    canAddScreenshot: screenshots.length < MAX_SCREENSHOTS,
    description,
    setDescription,
    screenshots,
    addImageFiles,
    removeScreenshot,
    capture,
    includeSave,
    setIncludeSave,
    phase,
    error,
    result,
    send,
  };
};
