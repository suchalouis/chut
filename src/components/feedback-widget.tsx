import { connection } from "next/server";
import { auth } from "@/lib/auth";
import { FeedbackButton } from "./feedback-button";

/**
 * Bouton d'avis de toutes les pages ; lit la session, donc derrière un <Suspense>.
 * Il ne doit jamais empêcher une page de s'afficher : au moindre doute (session
 * à renouveler, service d'authentification indisponible), on le montre en visiteur.
 */
export async function FeedbackWidget() {
  // Hors du `try` : pas de lecture de session pendant le prérendu.
  await connection();
  let signedIn = false;
  try {
    const { data } = await auth.getSession();
    signedIn = Boolean(data?.user);
  } catch {
    // Visiteur par défaut.
  }
  return <FeedbackButton signedIn={signedIn} />;
}
