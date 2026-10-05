/**
 * SQL files in drizzle/migrations are the database source of truth.
 * drizzle/schema.ts is intentionally empty. This module throws on load so
 * drizzle-kit push, generate, and any other schema sync cannot run against it.
 */
throw new Error(
  "Drizzle Kit is disabled. Apply SQL files in drizzle/migrations. Do not run drizzle-kit push, drizzle-kit generate, or any schema sync.",
);
