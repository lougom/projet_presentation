// Cyclomatic complexity metric for the technical debt register (docs_justif/DEBT.md).
//
// Usage (from the project folder, the one that contains `src/` and `package.json`):
//   node ../docs_justif/metrics/complexity.cjs
//
// Method: runs ESLint with the built-in `complexity` rule at threshold 1, so that
// it reports the cyclomatic complexity of every function, then summarises:
// number of functions, mean, how many are above 10 / 20 / 50, the 15 most
// complex functions and the most complex function of each file.
// Test files (*.test.*, src/test/) are left out: the metric is about the game code.
// ESLint must be installed (`npm install`).

const { execFileSync } = require('child_process');
const path = require('path');

// Run ESLint with the current Node instead of `npx`, which execFileSync cannot start on Windows.
const ESLINT = path.join(process.cwd(), 'node_modules', 'eslint', 'bin', 'eslint.js');

let output;
try {
  output = execFileSync(
    process.execPath,
    [ESLINT, 'src', '--ignore-pattern', '**/*.test.*', '--ignore-pattern', 'src/test/**', '--format', 'json', '--rule', '{"complexity":["warn",1]}'],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  );
} catch (error) {
  // ESLint exits with 1 when it finds errors; the JSON report is still on stdout.
  if (!error.stdout) throw error; // ESLint did not run at all
  output = error.stdout;
}

const functions = [];
for (const file of JSON.parse(output)) {
  for (const message of file.messages) {
    if (message.ruleId !== 'complexity') continue;
    const value = Number(/complexity of (\d+)/.exec(message.message)[1]);
    const name = /'([^']+)'/.exec(message.message);
    functions.push({
      value,
      file: file.filePath.split(path.sep).join('/').split('/src/')[1],
      line: message.line,
      name: name ? name[1] : '(anonymous)',
    });
  }
}
functions.sort((a, b) => b.value - a.value);

const mean = functions.reduce((sum, f) => sum + f.value, 0) / functions.length;
console.log(`functions: ${functions.length}, mean: ${mean.toFixed(1)}`);
console.log(`> 10: ${functions.filter((f) => f.value > 10).length}, > 20: ${functions.filter((f) => f.value > 20).length}, > 50: ${functions.filter((f) => f.value > 50).length}`);

console.log('\nmost complex functions:');
for (const f of functions.slice(0, 15)) {
  console.log(`  ${String(f.value).padStart(4)}  src/${f.file}:${f.line}  ${f.name}`);
}

const perFile = {};
for (const f of functions) {
  perFile[f.file] ??= { max: 0, count: 0 };
  perFile[f.file].max = Math.max(perFile[f.file].max, f.value);
  perFile[f.file].count++;
}
console.log('\nmost complex function per file (top 10):');
for (const [file, v] of Object.entries(perFile).sort((a, b) => b[1].max - a[1].max).slice(0, 10)) {
  console.log(`  ${String(v.max).padStart(4)}  src/${file}  (${v.count} functions)`);
}
