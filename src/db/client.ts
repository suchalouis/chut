import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/** Type commun aux bases Postgres (serveur) et PGlite (tests). */
export type Database = ReturnType<typeof createDatabase>;

export function createDatabase(url: string) {
  return drizzle(postgres(url), { schema });
}

let db: Database | undefined;

/** Base de l'application, créée à la première utilisation à partir de DATABASE_URL. */
export function getDb(): Database {
  if (!db) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL n'est pas définie");
    db = createDatabase(url);
  }
  return db;
}
