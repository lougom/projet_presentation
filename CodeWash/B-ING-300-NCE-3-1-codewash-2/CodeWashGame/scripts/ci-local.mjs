// Local run of the CI, for when GitHub does not start the jobs (see section 6 of
// docs_justif/CONTINUOUS_QUALITY.md).
//
// Usage (from the project folder, CodeWashGame/):
//   npm run ci:local -- <branch> <base branch>
//   e.g. npm run ci:local -- origin/fix/split-regressions origin/docs/debt-register-links
//
// It checks out <branch> in a temporary folder (git worktree), so the working copy is not
// touched, runs the checks the CI of that branch would run, then prints a Markdown comment
// to paste on the pull request. With ci.yml: lint, format, build, tests and coverage,
// quality ratchet and audit. With only the older tests.yml: tests and coverage.
// It reuses the node_modules of this folder. Exit code 1 if a check fails.

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const [branch, base] = process.argv.slice(2);
if (!branch || !base) {
  console.error("usage: npm run ci:local -- <branch> <base branch>");
  process.exit(2);
}

const run = (command, args, cwd) => {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    shell: process.platform === "win32",
    maxBuffer: 64 * 1024 * 1024,
  });
  return { ok: result.status === 0, out: `${result.stdout}${result.stderr}` };
};
const git = (...args) => run("git", args, process.cwd());
const npm = (cwd, ...args) => run("npm", args, cwd);
const npx = (cwd, ...args) => run("npx", args, cwd);

const nodeModules = resolve("node_modules");
const tmp = mkdtempSync(join(tmpdir(), "ci-local-"));
const checkout = (ref, name) => {
  const folder = join(tmp, name);
  const added = git("worktree", "add", "--detach", folder, ref);
  if (!added.ok) throw new Error(`cannot check out ${ref}:\n${added.out}`);
  symlinkSync(
    nodeModules,
    join(folder, "CodeWashGame", "node_modules"),
    "junction",
  );
  return join(folder, "CodeWashGame");
};

const rows = [];
const check = (job, command, ok, detail) =>
  rows.push({ job, command, ok, detail });

let sha;
try {
  sha = git("rev-parse", "--short", branch).out.trim();
  const head = checkout(branch, "head");
  const fullCi = existsSync(join(head, "..", ".github", "workflows", "ci.yml"));

  if (fullCi) {
    const lint = npx(head, "eslint", ".", "--max-warnings", "0");
    check(
      "Lint and format",
      "`npm run lint -- --max-warnings 0`",
      lint.ok,
      lint.ok ? "0 errors, 0 warnings" : "see the ESLint output",
    );

    const changed = git(
      "diff",
      "--name-only",
      "--relative=CodeWashGame",
      "--diff-filter=ACMR",
      `${base}...${branch}`,
    )
      .out.split("\n")
      .filter((f) => /\.(js|jsx|cjs|mjs)$/.test(f));
    if (changed.length === 0) {
      check(
        "",
        "`prettier --check` on the changed JS files",
        true,
        "no JavaScript file changed",
      );
    } else {
      const format = npx(
        head,
        "prettier",
        "--check",
        "--ignore-unknown",
        ...changed,
      );
      check(
        "",
        "`prettier --check` on the changed JS files",
        format.ok,
        `${changed.length} file(s): ${changed.join(", ")}`,
      );
    }

    const build = npm(head, "run", "build");
    const time = /built in ([\d.]+\s*m?s)/.exec(build.out);
    check(
      "Build",
      "`npm run build`",
      build.ok,
      build.ok ? `built in ${time ? time[1] : "?"}` : "the build fails",
    );
  }

  const tests = npm(head, "run", "test:coverage");
  const count = /Tests\s+(\d+) passed(?: \((\d+)\))?/.exec(tests.out);
  const pct = (name) =>
    (new RegExp(`${name}\\s*:\\s*([\\d.]+)%`).exec(tests.out) || [])[1];
  const noLogicChanged = /Lines\s*:\s*Unknown%\s*\(\s*0\/0\s*\)/.test(
    tests.out,
  );
  const coverage = pct("Lines")
    ? `; changed code: lines ${pct("Lines")} %, statements ${pct("Statements")} %, functions ${pct("Functions")} %, branches ${pct("Branches")} %`
    : noLogicChanged
      ? "; no game logic file changed since main, so no coverage to measure"
      : "";
  check(
    "Tests and coverage",
    "`npm run test:coverage`",
    tests.ok,
    tests.ok
      ? `${count ? count[1] : "?"} tests pass${coverage}`
      : "a test fails or the coverage is under the thresholds",
  );

  if (fullCi) {
    const baseFolder = checkout(base, "base");
    const ratchet = run(
      "node",
      ["scripts/quality-ratchet.mjs", baseFolder],
      head,
    );
    const metrics = ratchet.out
      .split("\n")
      .filter((line) => /^\| (Highest|Functions|Duplication)/.test(line))
      .map((line) => line.split("|").map((cell) => cell.trim()))
      .map(([, name, before, after]) => `${name} ${before} → ${after}`);
    check(
      "Static analysis",
      `\`npm run quality:ratchet\` against \`${base}\``,
      ratchet.ok,
      metrics.join(", "),
    );

    const audit = npm(head, "audit", "--omit=dev", "--audit-level=high");
    const found = /found (\d+) vulnerabilit/.exec(audit.out);
    check(
      "",
      "`npm audit --omit=dev --audit-level=high`",
      audit.ok,
      found ? `${found[1]} vulnerabilities` : "see npm audit",
    );
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  git("worktree", "remove", "--force", join(tmp, "head"));
  git("worktree", "remove", "--force", join(tmp, "base"));
  git("worktree", "prune");
  rmSync(tmp, { recursive: true, force: true });
}

if (rows.length > 0) {
  const allOk = rows.every((r) => r.ok);
  console.log(`## CI result: run locally (GitHub Actions did not start the jobs)

GitHub stops every job before the checkout: *"The job was not started because recent account payments have failed or your spending limit needs to be increased"*. The Actions minutes of the organisation are used up; this is not a failure of the code or of the workflow. Same commands as the workflow of this branch, run locally on \`${sha}\` with \`npm run ci:local\` (Node ${process.version.slice(1)}):

| Job | Command | Result |
| --- | --- | --- |
${rows.map((r) => `| ${r.job} | ${r.command} | ${r.ok ? "✅" : "❌"} ${r.detail} |`).join("\n")}

${allOk ? "All checks pass." : "Some checks fail: see the table."}`);
  if (!allOk) process.exitCode = 1;
}
