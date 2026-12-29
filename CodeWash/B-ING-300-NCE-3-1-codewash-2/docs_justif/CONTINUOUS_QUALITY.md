# Continuous Quality: CI, Static Analysis and Blocking Gates

Mission: *Continuous quality (CI, analysis)*. Before this work, the only workflow (`build-exe.yml`) sat in `CodeWashGame/.github/`, where GitHub never looks, and it ran neither tests nor lint nor any analysis. This document describes the pipeline that now checks every pull request.

## What was missing

| Gap | What we did |
| --- | --- |
| The only workflow was ignored by GitHub (TD-04) | `.github/workflows/ci.yml` at the root of the repository, run on every pull request and every push to `main`; `build-exe.yml` moved to the root too |
| No lint in CI, and lint failed (10 errors, TD-14) | Lint brought to **0 errors, 0 warnings**; the CI rejects any error **or warning** |
| No formatter | Prettier, checked on the files each pull request changes |
| No test, no coverage | Vitest, 194 tests, coverage of the changed code with thresholds (see [TESTING_STRATEGY.md](TESTING_STRATEGY.md)) |
| No static analysis | ESLint (with the React hooks and React compiler rules), architecture tests, a complexity and duplication ratchet, `npm audit` |
| Nothing blocked a merge | Every job fails the pull request when its check fails; the jobs are to be marked as required on `main` (section 3) |

## 1. The pipeline

`.github/workflows/ci.yml` runs four jobs in parallel on each pull request (about 1 to 2 minutes each):

| Job | What it runs | It fails when |
| --- | --- | --- |
| **Lint and format** | `npm run lint -- --max-warnings 0`, then `prettier --check` on the `.js`/`.jsx`/`.mjs`/`.cjs` files changed by the pull request | ESLint reports any error or warning; a changed file is not formatted |
| **Build** | `npm run build` (Vite) | the game does not build |
| **Tests and coverage** | `npm run test:coverage`: all the tests, then the coverage of the files changed since `main`; the HTML report is attached to the run | a test fails; the changed code is under 80 % of lines, statements, functions, or 70 % of branches |
| **Static analysis** | the quality ratchet (below), then `npm audit` | complexity or duplication got worse than the base branch; a runtime dependency has a known high or critical vulnerability |

On a push to `main`, the same jobs run, except the two checks that compare with a base branch (Prettier on changed files and the ratchet).

## 2. Static analysis

| Check | Tool | What it catches |
| --- | --- | --- |
| Lint | ESLint 9: `js.configs.recommended`, `react-hooks` (rules of hooks, dependencies, React compiler checks such as `preserve-manual-memoization`), `react-refresh` | undefined variables (the 5 `no-undef` errors of TD-03 were a real crash), unused code, wrong hook dependencies |
| Architecture contract | `src/architecture.test.js` (runs with the tests) | `Math.random`, `Date`, `localStorage` or `new Audio` used outside their adapter (TD-20); a source file that nothing imports (TD-15) |
| Quality ratchet | `scripts/quality-ratchet.mjs`, built on the register metrics (`docs_justif/metrics/`) | a pull request that raises the highest cyclomatic complexity, the number of functions above 20, or the duplication (8-line window), compared with the branch it goes into. The result table is shown in the summary of the run |
| Dependencies | `npm audit --omit=dev --audit-level=high` (blocking); full `npm audit` (report only) | known vulnerabilities in `react`, `react-dom`, `lucide-react` (0 today); the build tools have known ones, tracked as TD-22 |

Why not CodeQL or SonarCloud: the repository is private. GitHub code scanning (CodeQL) on a private repository needs GitHub Advanced Security, and the free SonarCloud plan only covers public projects. Everything above runs on the free GitHub runners with the tools already in the project.

## 3. Making the gates blocking

A failed job already marks the pull request in red. To make GitHub **refuse** the merge, an administrator of the repository sets once:

1. *Settings > Rules > Rulesets > New ruleset > New branch ruleset*, target: the default branch (`main`).
2. Tick **Require a pull request before merging**.
3. Tick **Require status checks to pass**, and add the four checks: `Lint and format`, `Build`, `Tests and coverage`, `Static analysis`.
4. Save with *Enforcement status: Active*.

On a private repository, rulesets and branch protection need a paid GitHub plan for the organisation (Team or Enterprise). If the option is not available, the checks still run on every pull request and the team rule is: no merge while a check is red.

## 4. Running the same checks locally

From `CodeWashGame/`:

| Command | What it does |
| --- | --- |
| `npm run check` | lint (no warning allowed), build, tests and coverage, like three of the CI jobs |
| `npm run format -- <files>` | formats the given files with Prettier (default settings, `.prettierrc.json`) |
| `npm run quality:ratchet -- <base folder>` | compares complexity and duplication with a checkout of the base branch (for example a `git worktree`) |

The format check only looks at the files a pull request changes: the codebase was written in several styles, and reformatting every file at once would create conflicts with the branches of the whole team. Each file gets formatted the first time someone changes it.

## 5. Results

On the branch `ci/quality-gates` (the last of the stack, see section 6.1 of [DEBT.md](DEBT.md)):

| Check | Before (`main`, `3cfc6b0`) | After |
| --- | --- | --- |
| Lint | 10 errors, 2 warnings | 0, 0 |
| Build | fails (TD-01) | passes |
| Tests | none | 194 in 20 files |
| Coverage of the changed code | not measured | 92.4 % of lines, 82.2 % of branches |
| Highest complexity / functions above 20 | 107 / 4 (1) | 107 / 5 |
| Duplication (8-line window) | 6.0 % | 2.7 % |
| Runtime dependency vulnerabilities | not checked | 0 |

(1) On `main`, `useBattle.js` cannot be parsed, so its most complex function (24) is not counted; the real number was already 5.

## 6. When GitHub does not start the jobs (Actions minutes)

Since 2026-11-28 the GitHub organisation of the school has no Actions minutes left for private repositories: every job stops after 3 seconds, before the checkout, with *"The job was not started because recent account payments have failed or your spending limit needs to be increased"*. The code and the workflow are not involved, and only an owner of the organisation can change it.

**Update, 2026-12-03:** the jobs run on GitHub again and are green on `main`. The two ways below remain useful if the minutes run out again:

1. **A self-hosted runner** (a machine of the team runs the jobs; it does not use the organisation minutes). A repository administrator registers it once in *Settings > Actions > Runners > New self-hosted runner* (Linux, x64) and follows the commands GitHub shows (`./config.sh`, then `./run.sh`). Then, in *Settings > Secrets and variables > Actions > Variables*, create the repository variable `CI_RUNNER` with the value `self-hosted`: the four jobs of `ci.yml` run on that machine, without any change to the workflow. Remove the variable to go back to GitHub's runners. The machine must be on while pull requests are checked; it runs the code of the pull requests, which is acceptable here because only the team can open them on this private repository.
2. **The same commands, run locally**, with the result posted on the pull request. `npm run ci:local -- <branch> <base branch>` (for example `npm run ci:local -- origin/fix/split-regressions origin/docs/debt-register-links`) checks the branch out in a temporary folder, runs what the workflow of that branch runs (the four jobs of `ci.yml`, or only the tests for the older `tests.yml`), and prints a Markdown comment to paste on the pull request. This is what was done for the pull requests opened while the minutes were blocked.

## 7. The release workflow

`build-exe.yml` (the Windows portable `.exe`) moved to `.github/workflows/` as well. Placed there unchanged, it would have created a GitHub release at every push to `main`. It now:

- builds the `.exe` and attaches it to the run when started by hand (*Actions > Build Windows EXE > Run workflow*);
- creates a release only when a version tag is pushed: `git tag v1.0.0 && git push origin v1.0.0`.

## 8. Limits

- The pull requests at the bottom of the stack (opened before this one) do not have these jobs; only the ones built on top of `ci/quality-gates` do.
- GitHub-hosted runs depend on the minutes of the organisation, which ran out from 2026-11-28 to early December (section 6).
- The ratchet compares whole-project numbers: it blocks a pull request that makes things worse, it does not force anyone to improve the old hotspots (`SkillCard.jsx`, complexity 107, TD-05).
- The complexity and duplication scripts are simple and home-made (see the notes in section 2 of [DEBT.md](DEBT.md)); `jscpd` would be more precise.
- The build tools (`electron`, `electron-builder` and their dependencies) have 1 critical and 20 high known vulnerabilities, all fixable by `npm audit fix` (TD-22). They are reported by the CI but do not block it yet.
