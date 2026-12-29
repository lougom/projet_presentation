// Duplication metric for the technical debt register (docs_justif/DEBT.md).
//
// Usage (from the project folder, the one that contains `src/`):
//   node ../docs_justif/metrics/duplication.cjs [windowSize]
//
// Method: every .js/.jsx/.cjs file under src/ is reduced to its "significant"
// lines (trimmed, whitespace collapsed, imports / comments / lone closing
// brackets removed). A window of `windowSize` consecutive significant lines
// (default 8) that appears at least twice is a duplicated block. The report
// gives the share of significant lines that belong to a duplicated block, and
// the file pairs that share the most blocks. Test files (*.test.*, src/test/) are
// left out: tests repeat setup on purpose and would inflate the number.
//
// This is a simple line-based detector, not a token-based one like jscpd, so
// treat the numbers as an order of magnitude and re-measure with the same
// script (same window) to compare before / after a refactoring.

const fs = require('fs');
const path = require('path');

const W = Number(process.argv[2]) || 8;
const files = [];

(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p);
    else if (/\.(jsx?|cjs)$/.test(entry.name) && !/\.test\.(jsx?|cjs)$/.test(entry.name) && !p.includes(`src${path.sep}test${path.sep}`)) files.push(p);
  }
})('src');

const NOISE = /^(\/\/.*|\/\*.*|\*.*|\}|\)|\];?|\},?|\);?)$/;
const lines = [];
for (const file of files) {
  fs.readFileSync(file, 'utf8').split('\n').forEach((raw, i) => {
    const text = raw.trim().replace(/\s+/g, ' ');
    if (text.length > 3 && !NOISE.test(text) && !text.startsWith('import ')) {
      lines.push({ file, line: i + 1, text });
    }
  });
}

const windows = new Map();
for (let k = 0; k + W <= lines.length; k++) {
  if (lines[k].file !== lines[k + W - 1].file) continue; // stay inside one file
  const key = lines.slice(k, k + W).map((l) => l.text).join('\n');
  if (!windows.has(key)) windows.set(key, []);
  windows.get(key).push(k);
}

const duplicated = new Set();
const pairs = {};
for (const starts of windows.values()) {
  if (starts.length < 2) continue;
  for (const k of starts) for (let j = 0; j < W; j++) duplicated.add(k + j);
  const label = [...new Set(starts.map((k) => lines[k].file.split(path.sep).join('/').replace(/^src\//, '')))].sort().join(' <-> ');
  pairs[label] = (pairs[label] || 0) + 1;
}

const pct = ((duplicated.size / lines.length) * 100).toFixed(1);
console.log(`files: ${files.length}`);
console.log(`significant lines: ${lines.length}`);
console.log(`duplicated lines (window ${W}): ${duplicated.size} (${pct}%)`);
console.log('most duplicated files (number of duplicated blocks):');
for (const [label, count] of Object.entries(pairs).sort((a, b) => b[1] - a[1]).slice(0, 10)) {
  console.log(`  ${String(count).padStart(3)}  ${label}`);
}
