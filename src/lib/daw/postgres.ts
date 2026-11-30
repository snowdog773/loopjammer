import { Pool } from "pg";

declare global {
  var dawPostgresPool: Pool | undefined;
}

export const dawPostgresPool =
  globalThis.dawPostgresPool ??
  new Pool({ max: 10, connectionTimeoutMillis: 5000 });

if (process.env.NODE_ENV !== "production") {
  globalThis.dawPostgresPool = dawPostgresPool;
}
