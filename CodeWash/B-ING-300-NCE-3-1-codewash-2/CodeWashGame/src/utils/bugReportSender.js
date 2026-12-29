/**
 * Sending a bug report. The network, the downloads and the e-mail program are only reached from here.
 *
 * Where reports go is set when the game is built, in CodeWashGame/.env.local
 * (see .env.example and docs_justif/BUG_REPORT.md):
 *   VITE_BUG_REPORT_ENDPOINT  URL that receives the report (scripts/bug-report-server.mjs,
 *                             or any server with the same contract)
 *   VITE_BUG_REPORT_EMAIL     who to write to when the report cannot be sent
 *
 * Contract of the endpoint: POST, JSON body (see bugReport.js), answers 2xx with {"id": "..."}.
 * The id is shown to the player: it is the proof that the report was received.
 */
import { mailtoLink, reportFileName } from "./bugReport";

const isHttpUrl = (value) => /^https?:\/\/\S+$/.test(value);
const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

/** The contact, from the build-time variables. An empty or invalid value counts as not configured. */
export const readBugReportConfig = (env = import.meta.env) => {
  const endpoint = (env.VITE_BUG_REPORT_ENDPOINT ?? "").trim();
  const email = (env.VITE_BUG_REPORT_EMAIL ?? "").trim();
  return {
    endpoint: isHttpUrl(endpoint) ? endpoint : null,
    email: isEmail(email) ? email : null,
  };
};

/** POSTs the report. Resolves to the report number given by the server, rejects when it was not received. */
export const postBugReport = async (
  report,
  endpoint,
  fetchFn = (...args) => globalThis.fetch(...args),
) => {
  const response = await fetchFn(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(report),
  });
  if (!response.ok) throw new Error(`the server answered ${response.status}`);
  const answer = await response.json();
  if (!answer?.id) throw new Error("the server did not give a report number");
  return String(answer.id);
};

/** Saves the report as a JSON file (a download in the browser, a save dialog in the desktop app). */
export const downloadReport = (
  report,
  { doc = globalThis.document, urls = globalThis.URL } = {},
) => {
  const fileName = reportFileName(report);
  const url = urls.createObjectURL(
    new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }),
  );
  const link = Object.assign(doc.createElement("a"), {
    href: url,
    download: fileName,
  });
  doc.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => urls.revokeObjectURL(url), 1000);
  return fileName;
};

/** Opens the player's e-mail program (the desktop app hands mailto: links to the system, see electron/main.cjs). */
export const openEmail = (
  email,
  report,
  open = (url) => globalThis.open(url, "_blank"),
) => {
  open(mailtoLink(email, report));
};

/**
 * Sends the report to the configured contact.
 *  - received by the server:  { status: "sent", ticketId }
 *  - otherwise the report is saved as a file and, when an e-mail is configured, an e-mail is prepared:
 *    { status: "saved", fileName, email, reason } (reason: why it was not sent; null when no server is configured)
 */
export const submitBugReport = async (
  report,
  {
    config,
    post = postBugReport,
    download = downloadReport,
    openMail = openEmail,
  },
) => {
  let reason = null;
  if (config.endpoint) {
    try {
      return { status: "sent", ticketId: await post(report, config.endpoint) };
    } catch (error) {
      reason = error.message;
      console.warn("[bug report] not sent:", reason);
    }
  }
  const fileName = download(report);
  if (config.email) openMail(config.email, report);
  return { status: "saved", fileName, email: config.email, reason };
};
