import "server-only";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { auth } from "./auth";

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
}

/**
 * Utilisateur connecté, ou `null`. Lit la requête : à appeler derrière un <Suspense>.
 * Le compte vit dans Neon Auth ; on en garde une copie dans `users` pour que les
 * données de l'application (groupes, participations…) puissent le référencer.
 */
export async function getOptionalUser(): Promise<CurrentUser | null> {
  // Pas de session pendant le prérendu : sans cela, Neon Auth lance un fetch que
  // Next interrompt, et journalise l'erreur.
  await connection();
  const { data: session } = await auth.getSession();
  if (!session?.user) return null;
  const { id, name, email } = session.user;
  const user = { id, name: name || email, email };

  const db = getDb();
  const [existing] = await db.select().from(users).where(eq(users.id, id));
  if (!existing) {
    await db.insert(users).values(user).onConflictDoNothing();
  } else if (existing.name !== user.name || existing.email !== user.email) {
    await db.update(users).set({ name: user.name, email: user.email }).where(eq(users.id, id));
  }
  return user;
}

/** Utilisateur connecté ; sinon redirige vers la page de connexion. */
export async function requireUser(nextPath: string): Promise<CurrentUser> {
  const user = await getOptionalUser();
  if (!user) redirect(`/connexion?suivant=${encodeURIComponent(nextPath)}`);
  return user;
}
