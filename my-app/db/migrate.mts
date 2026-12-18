// Applies generated migrations. Run via `pnpm db:migrate` (.env) or `pnpm db:migrate:test` (.env.test).
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

const dbName = new URL(url).pathname.replace(/^\//, "");
if (process.env.NODE_ENV === "test" && !dbName.endsWith("_test")) {
  console.error(`Refusing to migrate: NODE_ENV=test but database "${dbName}" does not end in "_test"`);
  process.exit(1);
}

const client = postgres(url, { max: 1, onnotice: () => {} });
try {
  await migrate(drizzle(client), { migrationsFolder: fileURLToPath(new URL("./migrations", import.meta.url)) });
  console.log(`Migrations applied to "${dbName}"`);
} finally {
  await client.end();
}
