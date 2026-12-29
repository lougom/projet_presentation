// Receives the bug reports sent by the game and stores them on disk, one folder per report (TD-23).
//
// Usage (from CodeWashGame/):
//   npm run bug-report:server                      listens on port 8787, stores in ./bug-reports
//   node scripts/bug-report-server.mjs 9000 /srv/reports
// then build the game with VITE_BUG_REPORT_ENDPOINT=http://<this machine>:<port>/reports
// (see .env.example and docs_justif/BUG_REPORT.md).
//
// Contract: POST /reports with the JSON report of src/utils/bugReport.js -> 201 {"id": "<folder>"}.
// The folder holds report.json (description, device, log, names of the pictures), errors.log,
// save.json (when the player included the save) and the pictures.

import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const MAX_BODY_BYTES = 30 * 1024 * 1024;
const DATA_URL = /^data:image\/(png|jpeg|webp|gif);base64,(.+)$/;

// The game runs from file:// (desktop app) or another origin (web): the browser needs these headers.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const reply = (res, status, body) => {
  res.writeHead(status, { ...CORS, "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
};

const httpError = (status, message) =>
  Object.assign(new Error(message), { status });

const readJsonBody = (req, maxBytes) =>
  new Promise((resolveBody, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size <= maxBytes) chunks.push(chunk);
    });
    req.on("end", () => {
      if (size > maxBytes)
        return reject(httpError(413, "the report is too large"));
      try {
        resolveBody(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(httpError(400, "the report is not valid JSON"));
      }
    });
    req.on("error", reject);
  });

const newReportId = () =>
  `${new Date().toISOString().replace(/[:.]/g, "-")}-${randomUUID().slice(0, 8)}`;

const pictureFile = (shot, index) => {
  const match = DATA_URL.exec(shot?.dataUrl ?? "");
  if (!match) return null;
  const extension = match[1] === "jpeg" ? "jpg" : match[1];
  return {
    name: `picture-${index + 1}.${extension}`,
    bytes: Buffer.from(match[2], "base64"),
  };
};

/** Writes the report in its own folder of `dir` and returns the folder name. */
export const storeReport = async (dir, report, id = newReportId()) => {
  const folder = join(dir, id);
  await mkdir(folder, { recursive: true });
  const pictures = (report.screenshots ?? []).map(pictureFile).filter(Boolean);
  await Promise.all(
    pictures.map((picture) =>
      writeFile(join(folder, picture.name), picture.bytes),
    ),
  );
  if (report.gameFiles)
    await writeFile(
      join(folder, "save.json"),
      JSON.stringify(report.gameFiles, null, 2),
    );
  const log = (report.logs ?? []).map(
    (entry) => `${entry.time} [${entry.level}] ${entry.message}`,
  );
  await writeFile(join(folder, "errors.log"), log.join("\n"));
  const summary = {
    ...report,
    gameFiles: undefined,
    screenshots: pictures.map((picture) => picture.name),
  };
  await writeFile(
    join(folder, "report.json"),
    JSON.stringify(summary, null, 2),
  );
  return id;
};

const receive = async (req, dir, maxBytes) => {
  const report = await readJsonBody(req, maxBytes);
  if (typeof report?.description !== "string" || !report.description.trim()) {
    throw httpError(400, "a report needs a description");
  }
  return storeReport(dir, report);
};

/** The HTTP server. `log` is told about every report received; bigger reports than `maxBytes` are refused. */
export const createBugReportServer = ({
  dir,
  log = console.log,
  maxBytes = MAX_BODY_BYTES,
}) =>
  createServer(async (req, res) => {
    if (req.method === "OPTIONS") {
      res.writeHead(204, CORS);
      res.end();
      return;
    }
    if (req.method !== "POST" || req.url !== "/reports") {
      reply(res, 404, { error: "send the report with POST /reports" });
      return;
    }
    try {
      const id = await receive(req, dir, maxBytes);
      log(`report ${id} received`);
      reply(res, 201, { id });
    } catch (error) {
      reply(res, error.status ?? 500, { error: error.message });
    }
  });

// Started from the command line (not imported by a test).
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const port = Number(process.argv[2] ?? 8787);
  const dir = resolve(process.argv[3] ?? "bug-reports");
  createBugReportServer({ dir }).listen(port, () => {
    console.log(
      `Waiting for bug reports on http://localhost:${port}/reports, stored in ${dir}`,
    );
  });
}
