import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';

export interface Queryable {
  query<T>(text: string, params?: unknown[]): Promise<T[]>;
}

/** Minimal surface shared by node-postgres and PGlite so tests run real Postgres SQL without Docker. */
export interface Db extends Queryable {
  /** Multi-statement SQL, no parameters. Runs as one implicit transaction. */
  exec(sql: string): Promise<void>;
  /** Runs `fn` in one transaction on one connection; rolls back if it throws. */
  transaction<T>(fn: (tx: Queryable) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export async function openDb(databaseUrl: string | undefined): Promise<Db> {
  if (!databaseUrl) return openPglite();
  // Tests on real Postgres (CI, TEST_DATABASE_URL): every openDb gets its own empty database, as PGlite does in
  // memory, so no test sees another's rows or migrations. Set only by vitest.config.ts; never in a server.
  if (process.env.NANO_TEST_FRESH_DB === '1') return openFreshTestDb(databaseUrl);
  return openPool(databaseUrl);
}

async function openFreshTestDb(serverUrl: string): Promise<Db> {
  const name = `nano_t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const admin = new pg.Client({ connectionString: serverUrl });
  await admin.connect();
  await admin.query(`CREATE DATABASE ${name}`);
  await admin.end();
  const url = new URL(serverUrl);
  url.pathname = `/${name}`;
  const db = await openPool(url.toString());
  return {
    ...db,
    async close() {
      await db.close();
      const drop = new pg.Client({ connectionString: serverUrl });
      await drop.connect();
      await drop.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`).catch(() => undefined);
      await drop.end();
    },
  };
}

function openPool(databaseUrl: string): Db {
  const pool = new pg.Pool({ connectionString: databaseUrl, max: 10 });
  return {
    query: async <T>(text: string, params?: unknown[]) => (await pool.query(text, params)).rows as T[],
    exec: async (sql) => {
      await pool.query(sql);
    },
    async transaction(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn({ query: async <T>(text: string, params?: unknown[]) => (await client.query(text, params)).rows as T[] });
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK').catch(() => undefined);
        throw error;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

/** In-memory Postgres (WASM). Data is lost on exit — development/test only. */
export async function openPglite(): Promise<Db> {
  const db = new PGlite();
  await db.waitReady;
  return {
    query: async <T>(text: string, params?: unknown[]) => (await db.query<T>(text, params)).rows,
    exec: async (sql) => {
      await db.exec(sql);
    },
    transaction: (fn) => db.transaction((tx) => fn({ query: async <T>(text: string, params?: unknown[]) => (await tx.query<T>(text, params)).rows })),
    close: () => db.close(),
  };
}
