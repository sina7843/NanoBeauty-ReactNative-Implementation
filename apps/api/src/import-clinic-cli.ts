import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { loadConfig } from './config';
import { formatReport, importClinic } from './content/importClinic';
import { openDb } from './db';
import { migrate } from './migrate';

// `npm run import:clinic -w apps/api -- --dir ../../content/clinic-2026-12 --owner "<Owner phone>" [--dry-run]` (CONTENT-IMPORT §3).
const { values } = parseArgs({ options: { dir: { type: 'string' }, owner: { type: 'string' }, 'dry-run': { type: 'boolean', default: false } } });
if (!values.dir || !values.owner) {
  console.error('Usage: import:clinic -- --dir <content folder> --owner "<Owner phone>" [--dry-run]');
  process.exit(2);
}
const config = loadConfig();
if (!config.DATABASE_URL) {
  console.error('DATABASE_URL is not set: an in-memory database would lose the import on exit. Nothing was imported.');
  process.exit(1);
}
const db = await openDb(config.DATABASE_URL);
try {
  await migrate(db);
  const started = performance.now();
  const [before] = await db.query<{ n: string }>(`SELECT pg_total_relation_size('media')::text AS n`);
  const report = await importClinic(db, { dir: resolve(values.dir), ownerPhone: values.owner, dryRun: values['dry-run'] });
  const [after] = await db.query<{ n: string }>(`SELECT pg_total_relation_size('media')::text AS n`);
  console.log(formatReport(report));
  console.log(`Took ${((performance.now() - started) / 1000).toFixed(1)} s. Image bytes read: ${(report.mediaBytes / 1e6).toFixed(2)} MB; media table ${(Number(before!.n) / 1e6).toFixed(2)} → ${(Number(after!.n) / 1e6).toFixed(2)} MB.`);
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await db.close();
}
