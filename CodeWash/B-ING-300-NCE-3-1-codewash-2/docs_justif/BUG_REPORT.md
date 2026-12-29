# Bug report

Mission "Bug Reporting" of the subject, debt item **TD-23** of [DEBT.md](DEBT.md): the bug button opened a modal that only said *"Whoa... That sucks..."*.

This page answers the questions of the subject: how a player uses it, how the contact is configured, what a report contains, how it is sent, and how we test that it was received.

---

## 1. For the player

1. The **bug button** (red bug, bottom right of the main screen) opens *"Discovered a bug?"*.
2. The player writes **what happened** (5 to 2,000 characters).
3. Optional: **Capture the screen** (the dialog hides itself, so the picture shows the game) or **Add a picture** from the computer. 3 pictures at most, 5 MB each.
4. **Include my game save** is ticked by default; a parent can untick it (the save contains the profile names).
5. **Send**. The dialog then says what happened:
   - *"Thanks! Report #2026-12-03T10-15-00-000Z-1a2b3c4d was received."*: the number comes from the server, it is the proof of receipt;
   - or *"The report could not be sent (reason). It was saved as bug-report-....json."* (*"No report server is set up. The report was saved as ..."* when no server is configured), plus an e-mail to the contact, ready to send with the file attached;
   - or, when nobody is configured, *"Give this file to your teacher or a parent."*

Before sending, the dialog says where the report will go ("goes to the game team", "saved as a file and an e-mail to ... is prepared", "saved as a file").

The dialog is in the language of the game (see [TRANSLATION.md](TRANSLATION.md)); the report itself and the e-mail body stay in English, for the developers.

---

## 2. What a report contains

One JSON document (`format: 1`, built by `src/utils/bugReport.js`):

| Field | Content | Source |
| --- | --- | --- |
| `createdAt` | Date of the report (ISO) | clock port (`utils/clock.js`) |
| `description` | What the player wrote | the form |
| `screenshots` | `[{ name, dataUrl }]`, JPEG or the picture as chosen | `utils/screenCapture.js` |
| `gameFiles` | The save: every `localStorage` key of the game, as stored (or `null` when unticked) | `utils/saveExport.js`, keys from `persistence.js` and `skillStorage.js` |
| `logs` | The last 200 errors of the session: `console.error`, `console.warn`, uncaught errors, unhandled promise rejections, with their time and stack | `utils/errorLog.js`, installed by `main.jsx` before React starts |
| `system.appVersion` | Version of the build: `package.json` version + commit, e.g. `0.0.0+96f3e4b` | written by `vite.config.js` at build time |
| `system.userAgent`, `language`, `screen`, `window` | Browser or desktop app, language, screen and window size | `navigator`, `window` |
| `system.startup` | The start-up timings (`scriptStart`, `loadingShown`, `assetsLoaded`, `appMounted`) | `utils/startupMetrics.js` |

The version answers the first question of the [runbook](RUNBOOK.md): *which build?*. The save lets us reproduce the bug with the player's exact progress (restore it as in section 3.2 of the runbook).

---

## 3. How it is sent

```
BugReportModal ── useBugReport ── submitBugReport (utils/bugReportSender.js)
                                     │
             endpoint configured? ── yes ── POST JSON ──> receiver ──> 201 {"id"} ──> "Report #id was received"
                                     │                       (failure, offline, refused)
                                     └──────── no ───────────┴──> report saved as a .json file
                                                                  + e-mail to the contact (mailto:), if one is configured
```

**Why an HTTP endpoint, with a file as fallback** (the choices we rejected, and why):

| Option | Why not (alone) |
| --- | --- |
| `mailto:` link only | An e-mail link cannot carry attachments: no screenshot, no save, no log. We keep it as a fallback, with the report saved as a file to attach. |
| Send the e-mail from the game (SMTP), or call a ticket API (GitHub issues, Discord webhook) directly | It needs a password or a token inside the game. Anything shipped in a web page or an `.exe` can be read by anyone (F12, unzipping the `.exe`), so the secret would leak. |
| A third-party form service | Children's data sent to a third party (same concern as TD-09), and one more account to manage. |
| **Our own small endpoint** (chosen) | The game only knows a URL, no secret. The server can store the report, forward it, or open a ticket, without changing the game. Its answer (a report number) is the proof of receipt. |

If the endpoint is not configured, unreachable (no internet in the classroom) or refuses the report, nothing is lost: the report is saved on the machine and an e-mail to the contact is prepared.

The network is only reached from `utils/bugReportSender.js` (and the asset preloader), the screen only from `utils/screenCapture.js`: `src/architecture.test.js` fails otherwise.

---

## 4. Configure the contact

For the person who builds and deploys the game. The contact is written into the game **when it is built**, from two variables:

| Variable | Meaning | Empty |
| --- | --- | --- |
| `VITE_BUG_REPORT_ENDPOINT` | URL of the receiver, e.g. `https://reports.my-school.example/reports` | Reports are saved as files |
| `VITE_BUG_REPORT_EMAIL` | Who to write to when a report cannot be sent | No e-mail is prepared |

An invalid value (not `http(s)://...`, not an e-mail address) counts as empty.

- **Local build**: copy `CodeWashGame/.env.example` to `CodeWashGame/.env.local` (ignored by Git), fill it in, then `npm run build` or `npm run electron:build`.
- **Release `.exe`** (workflow `build-exe.yml`): set the repository variables `BUG_REPORT_ENDPOINT` and `BUG_REPORT_EMAIL` (*Settings > Secrets and variables > Actions > Variables*), then push a version tag. They are variables, not secrets: they end up readable in the game anyway.
- **Development**: `CodeWashGame/.env.development` already points `npm run dev` to `http://localhost:8787/reports`.

To change the contact, change the variable and rebuild. The version written in each report tells which build a player has.

---

## 5. Receive the reports

`scripts/bug-report-server.mjs` is a receiver with no dependency (Node 22):

```bash
cd CodeWashGame
npm run bug-report:server                        # port 8787, reports in ./bug-reports
node scripts/bug-report-server.mjs 9000 /srv/bug-reports
```

Each report gets its own folder, whose name is the report number shown to the player:

```
bug-reports/2026-12-03T10-15-00-648Z-32f66be1/
  report.json      description, date, device, version, start-up timings, names of the pictures
  errors.log       one line per error: time [level] message
  save.json        the save (only if the player included it)
  picture-1.jpg    the pictures
```

Contract, for anyone who wants another server (one that opens a ticket, sends an e-mail, ...): `POST /reports` with the JSON of section 2, answer `2xx` with `{"id": "..."}`, and the CORS headers (the desktop app runs from `file://`). The receiver refuses a report without description (400), invalid JSON (400), more than 30 MB (413), and says 500 when it cannot write.

**Try it** in two terminals: `npm run bug-report:server`, then `npm run dev`, click the bug button, send. The dialog shows the number, the terminal prints `report <number> received`, and the folder appears in `CodeWashGame/bug-reports/`. Stop the server and send again: the report is saved as a file instead.

---

## 6. How it is tested

*"How do you test that it has been received?"*: by sending it for real and reading what arrived.

| Level | File | What it proves |
| --- | --- | --- |
| Integration | `src/utils/bugReportSender.integration.test.js` | The game's real sender POSTs over real HTTP to the real receiver (random port, temporary folder). The test reads the folder: description, device, picture (same bytes), save and error log all arrived. Also: report without description refused, invalid JSON, wrong route, CORS pre-flight, too large (413), disk error (500). |
| Unit | `utils/bugReport.test.js`, `bugReportSender.test.js`, `errorLog.test.js`, `saveExport.test.js`, `screenCapture.test.js` | Each piece with fakes (fake `fetch`, fake browser, fake file reader, fixed clock): validation, mailto text, fallback order (sent / saved + e-mail / saved), log limit, console still printing, save keys, capture stops the screen sharing even when it fails. |
| Hook | `hooks/useBugReport.test.js` | The form state: nothing sent without a description, the save left out when unticked, dialog hidden during a capture, 3 pictures at most, wrong files refused, a failure shown instead of a crash. |
| Screen | `components/modals/BugReportModal.test.jsx` | What the player sees and clicks: the old message is gone, the three possible results, the alert, pictures added and removed, the three ways to close. |
| Architecture | `src/architecture.test.js` | Network and screen capture only in their adapters; every new file reachable from `main.jsx`. |

The new code is at 100 % (lines and branches) except one line: the default `systemInfo` of `useBugReport`, which reads the real browser.

---

## 7. Privacy

The players are children.

- Nothing is sent without a click on *Send*, and the dialog says where the report goes before that.
- The save (which contains the profile names) can be left out.
- No name, e-mail or account is asked for. The device details are the browser's user agent and the screen size.
- The receiver keeps the reports on a machine we control; nothing goes to a third party.

---

## 8. Limits, and what is left to do

- **Not checked by hand in a real browser or in the packaged `.exe`** (no browser in our test environment): the capture of the browser (Screen Capture API) and of the desktop app (`capturePage` through `electron/preload.cjs`) are covered by tests with fakes only, and the `mailto:` hand-over to the system in the desktop app (`setWindowOpenHandler`) is untested. To check before the release, see the steps of section 5.
- The receiver has **no authentication and no rate limit**: anyone who knows its URL can post reports. A token in the game would not help (readable by anyone, section 3). In production, put it behind HTTPS and a reverse proxy that limits the request rate.
- The receiver stores the reports; it does not e-mail anyone. Forwarding (e-mail, ticket) is a change to the server only, not to the game.
- The contact is fixed at build time. Changing it at run time (in the settings, behind the parental check) would need TD-16 first: the parental check can be bypassed today.
- Electron needs `preload.cjs`: `electron-builder` already packs `electron/**/*`.

---

## 9. Before / after

| Metric | Before (`main`, `96f3e4b`) | After (`feat/bug-report`) |
| --- | --- | --- |
| Bug button | Modal with *"Whoa... That sucks..."* | Report with description, pictures, save, error log, device, version; sent, or saved as a file with an e-mail |
| Tests | 194 in 20 files | 274 in 28 files |
| Coverage of the changed code | | 99.4 % of lines, 100 % of branches |
| Lint (errors / warnings) | 0 / 0 | 0 / 0 |
| Complexity (max / functions > 20) | 107 / 5 | 107 / 5 |
| Duplication (8-line window) | 2.7 % | 2.5 % |
| Architecture rules | 4 | 6 (network, screen capture) |
