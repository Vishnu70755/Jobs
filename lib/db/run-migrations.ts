import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./src/schema/index.ts";
import { readdir } from "node:fs/promises";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error("DATABASE_URL must be set. Did you forget to provision a database?");
}

const pool = new Pool({ connectionString: DATABASE_URL });
const db = drizzle(pool, { schema });

const JOURNAL_SQL = `
  CREATE TABLE IF NOT EXISTS _migrations (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    ran_at TIMESTAMP NOT NULL DEFAULT NOW()
  )
`;

const MIGRATIONS_DIR = new URL("./migrations/", import.meta.url);

async function getRanMigrations(): Promise<Set<string>> {
  const { rows } = await pool.query(`SELECT name FROM _migrations`);
  return new Set(rows.map((r: { name: string }) => r.name));
}

async function recordMigration(name: string): Promise<void> {
  await pool.query(`INSERT INTO _migrations (name) VALUES ($1)`, [name]);
}

async function runMigration(filePath: string): Promise<void> {
  const mod = await import(filePath);
  const upFn = mod.up ?? (mod.default as { up?: Function })?.up;
  if (typeof upFn !== "function") {
    throw new Error(`Migration ${filePath} does not export an up() function`);
  }
  if (upFn.length >= 1) {
    await upFn(db);
  } else {
    await upFn();
  }
}

async function main(): Promise<void> {
  await pool.query(JOURNAL_SQL);
  const ran = await getRanMigrations();
  const files = (await readdir(MIGRATIONS_DIR))
    .filter((f) => f.endsWith(".ts"))
    .sort();
  let ranCount = 0;
  for (const file of files) {
    if (ran.has(file)) continue;
    console.log(`Running migration: ${file}`);
    await runMigration(new URL(file, MIGRATIONS_DIR).href);
    await recordMigration(file);
    ranCount++;
  }
  if (ranCount === 0) {
    console.log("No pending migrations.");
  } else {
    console.log(`Ran ${ranCount} migration(s).`);
  }
  console.log("Migration completed successfully");
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
}).finally(() => {
  pool.end();
});
