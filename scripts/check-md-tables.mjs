#!/usr/bin/env node
/**
 * NG-DOC-6: a decision table must render as one table. Fails when a blank line splits two table rows, or a row has
 * no content, in the decision files that exist in this checkout (some are local-only and git-ignored).
 * `--fix` removes those lines.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const FILES = ['DECISIONS.md', 'qa/2026-10-10/DECISIONS.md', 'qa/2026-10-19/DECISIONS.md'];
const fix = process.argv.includes('--fix');
const isRow = (l) => l.startsWith('|');
const isEmptyRow = (l) => /^\|(\s*\|)+\s*$/.test(l);
let problems = 0;

for (const file of FILES.filter((f) => existsSync(f))) {
  const text = readFileSync(file, 'utf8');
  const nl = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const drop = new Set();
  lines.forEach((line, i) => {
    if (isEmptyRow(line)) drop.add(i);
    // A blank line between two rows splits the table (a header row like "| Date |" after it starts a new one).
    if (line.trim() === '' && i > 0 && isRow(lines[i - 1]) && isRow(lines[i + 1] ?? '') && !/^\|\s*(Date|ID|Board)\b/.test(lines[i + 1])) drop.add(i);
  });
  for (const i of drop) console.log(`${file}:${i + 1}: ${lines[i].trim() === '' ? 'blank line inside a table' : 'empty table row'}`);
  problems += drop.size;
  if (fix && drop.size) writeFileSync(file, lines.filter((_, i) => !drop.has(i)).join(nl));
}

if (problems && !fix) {
  console.error(`${problems} table problem(s). Run: node scripts/check-md-tables.mjs --fix`);
  process.exit(1);
}
console.log(fix ? `Fixed ${problems} line(s).` : 'Decision tables are continuous.');
