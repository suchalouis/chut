import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
}

/** Utilisateur connecté, ou `null`. Lit la requête : à appeler derrière un <Suspense>. */
export async function getOptionalUser(): Promise<CurrentUser | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email } = session.user;
  return { id, name, email };
}

/** Utilisateur connecté ; sinon redirige vers la page de connexion. */
export async function requireUser(nextPath: string): Promise<CurrentUser> {
  const user = await getOptionalUser();
  if (!user) redirect(`/connexion?suivant=${encodeURIComponent(nextPath)}`);
  return user;
}
