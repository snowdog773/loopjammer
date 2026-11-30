import { readdir, readFile } from "node:fs/promises";
import { Pool } from "pg";

const migrationDirectory = new URL("../db/migrations/", import.meta.url);
const files = (await readdir(migrationDirectory))
  .filter((file) => /^\d+_.+\.sql$/.test(file))
  .sort();
const pool = new Pool({ max: 1 });
const client = await pool.connect();

try {
  await client.query(`
    CREATE TABLE IF NOT EXISTS daw_schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  for (const file of files) {
    const version = file.replace(/\.sql$/, "");
    const existing = await client.query(
      "SELECT 1 FROM daw_schema_migrations WHERE version = $1",
      [version]
    );
    if (existing.rowCount) {
      continue;
    }

    await client.query("BEGIN");
    try {
      const migration = await readFile(new URL(file, migrationDirectory), "utf8");
      await client.query(migration);
      await client.query(
        "INSERT INTO daw_schema_migrations (version) VALUES ($1)",
        [version]
      );
      await client.query("COMMIT");
      console.log(`Applied DAW migration ${version}`);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  }
} finally {
  client.release();
  await pool.end();
}
