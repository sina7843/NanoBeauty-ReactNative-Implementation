// D-N13-01 / D-QA-13 / NG-X-1: no test may expect a Vancouver wall time between November and March. BC moved to
// permanent UTC-7 in tz 2026c, so a winter instant gives different text on different Node builds.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const winter = /\b20\d{2}-(11|12|01|02|03)-\d{2}T/;
const zoned = /America\/Vancouver| PT['"`]/;
const bad = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.test\.tsx?$/.test(name))
      readFileSync(p, 'utf8').split('\n').forEach((line, i) => winter.test(line) && zoned.test(line) && bad.push(`${p}:${i + 1}`));
  }
};
walk('apps');
if (bad.length) {
  console.error('Winter Vancouver wall times in tests (use an instant between April and October):\n' + bad.join('\n'));
  process.exit(1);
}
console.log('No winter Vancouver wall times in tests.');
