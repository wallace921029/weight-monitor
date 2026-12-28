import { join } from "node:path";
import { buildApp } from "./app.ts";
import { openDatabase } from "./db.ts";

const dbPath =
  process.env.DB_PATH ?? join(import.meta.dirname, "../data/weight.db");
const host = process.env.HOST ?? "127.0.0.1";
const port = Number(process.env.PORT ?? 30806);

// Behind a reverse proxy, take the client address and protocol from its headers
const trustProxy = process.env.TRUST_PROXY === "true";

const app = buildApp(openDatabase(dbPath), { logger: true, trustProxy });

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => app.close());
}

try {
  await app.listen({ host, port });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
