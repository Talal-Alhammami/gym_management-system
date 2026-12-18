import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema/index.ts",
  out: "./db/migrations",
  strict: true,
  verbose: true,
  // Only used by drizzle-kit commands that talk to a database (e.g. studio).
  // Migrations are applied by db/migrate.mts, which enforces database-name guards.
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
