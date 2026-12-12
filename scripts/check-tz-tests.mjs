// D-N13-01 / D-QA-13 / NG-X-1: no test may expect a Vancouver wall time between November and March. BC moved to
// permanent UTC-7 in tz 2026c, so a winter instant gives different text on different Node builds.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const winter = /\b20\d{2}-(11|12|01|02|03)-\d{2}T/;
const zoned = /America\/Vancouver| PT['"`]/;
// NANO-16.1 F1: an expectation of a rendered winter wall time ("Thu 10 Dec, 2:14 pm") slipped past the line rule above
// because the instant and the zone sat elsewhere in the file. Hard-coded input strings (not expectations) are fine.
const winterWallText = /(By(?:Text|LabelText|DisplayValue|Role)|toBe|toContain|toEqual|toMatch)\(\s*['"`][^'"`]*\b(Nov|Dec|Jan|Feb|Mar)\b[^'"`]*\b\d{1,2}:\d{2}\s?(am|pm)\b/;
const bad = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.test\.tsx?$/.test(name))
      readFileSync(p, 'utf8')
        .split('\n')
        .forEach((line, i) => ((winter.test(line) && zoned.test(line)) || winterWallText.test(line)) && bad.push(`${p}:${i + 1}`));
  }
};
walk('apps');
if (bad.length) {
  console.error('Winter Vancouver wall times in tests (use an instant between April and October):\n' + bad.join('\n'));
  process.exit(1);
}
console.log('No winter Vancouver wall times in tests.');
