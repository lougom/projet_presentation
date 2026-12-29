/**
 * Bug report: what a report contains, and the texts made from it (file name, e-mail).
 * Everything that comes from the outside world (date, save, logs, device) is a parameter.
 * The format is described in docs_justif/BUG_REPORT.md; change REPORT_FORMAT with it.
 */

export const REPORT_FORMAT = 1;
export const MIN_DESCRIPTION_LENGTH = 5;
export const MAX_DESCRIPTION_LENGTH = 2000;
export const MAX_SCREENSHOTS = 3;
const MAILTO_DESCRIPTION_LENGTH = 1000;

/**
 * What is wrong with the description, as a message for the player: { key, params } of the text in
 * the dictionaries (src/i18n), so it is shown in the player's language. null when it can be sent.
 */
export const validateDescription = (description) => {
  const length = description.trim().length;
  if (length < MIN_DESCRIPTION_LENGTH)
    return { key: "bugReport.errors.tooShort" };
  if (length > MAX_DESCRIPTION_LENGTH)
    return {
      key: "bugReport.errors.tooLong",
      params: { max: MAX_DESCRIPTION_LENGTH },
    };
  return null;
};

/** Facts about the device and the build, read from the browser (or from the fakes given by a test). */
export const collectSystemInfo = ({
  appVersion = import.meta.env.VITE_APP_VERSION,
  nav = globalThis.navigator,
  win = globalThis.window,
  startup = {},
} = {}) => ({
  appVersion: appVersion ?? "unknown",
  userAgent: nav?.userAgent ?? "unknown",
  language: nav?.language ?? "unknown",
  screen: win?.screen ? `${win.screen.width}x${win.screen.height}` : "unknown",
  window: win ? `${win.innerWidth}x${win.innerHeight}` : "unknown",
  startup,
});

/**
 * The report sent to the contact.
 * `screenshots`: [{ name, dataUrl }]; `gameFiles`: the save (key -> text) or null when the player
 * left it out; `logs`: entries of errorLog.js; `createdAt`: ISO date.
 */
export const buildBugReport = ({
  description,
  screenshots = [],
  gameFiles = null,
  logs = [],
  system = {},
  createdAt,
}) => ({
  format: REPORT_FORMAT,
  createdAt,
  description: description.trim(),
  system,
  logs,
  gameFiles,
  screenshots,
});

/** Name of the file when the report is saved on the machine, e.g. bug-report-2026-12-03T10-15-00-000Z.json */
export const reportFileName = (report) =>
  `bug-report-${report.createdAt.replace(/[:.]/g, "-")}.json`;

/** A mailto: link to the contact. An e-mail link cannot carry files, so it asks to attach the saved report. */
export const mailtoLink = (email, report) => {
  const description =
    report.description.length > MAILTO_DESCRIPTION_LENGTH
      ? `${report.description.slice(0, MAILTO_DESCRIPTION_LENGTH)}...`
      : report.description;
  const body = [
    description,
    "",
    `Date: ${report.createdAt}`,
    `Game version: ${report.system.appVersion ?? "unknown"}`,
    "",
    `The full report (screenshots, save, error log) is in the file ${reportFileName(report)}. Please attach it to this e-mail.`,
  ].join("\n");
  const subject = `Bug report ${report.createdAt}`;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};
