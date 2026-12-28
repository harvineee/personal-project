import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const local = /localhost|127\.0\.0\.1/.test(url);
  return postgres(url, {
    // The transaction pooler cannot keep prepared statements between queries.
    prepare: false,
    // It can also stall when several queries share a connection, so each one waits its turn.
    max_pipeline: 1,
    max: 8,
    idle_timeout: 20,
    ssl: local ? false : "require",
  });
}

const client = (globalForDb.pg ??= connect());

export const db = drizzle(client, { schema });
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export * from "./schema";
