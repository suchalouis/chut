import { createAuthClient } from "@neon/auth/next";

export const authClient = createAuthClient();

/**
 * Chemin de redirection après connexion, limité aux chemins internes
 * pour éviter les redirections vers un autre site.
 */
export function safeNextPath(value: string | null | undefined, fallback = "/groupes") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  return value;
}

export interface AuthFailure {
  code?: string;
  status?: number;
}

/**
 * Le client Neon Auth lève une exception en cas d'erreur (mauvais mot de passe,
 * e-mail déjà utilisé…) au lieu de la retourner : on la ramène au format `{ error }`.
 */
export async function attempt(
  call: () => Promise<{ error?: AuthFailure | null } | null | undefined>,
): Promise<{ error: AuthFailure | null }> {
  try {
    const result = await call();
    return { error: result?.error ?? null };
  } catch (err) {
    const { code, status } = (err ?? {}) as AuthFailure;
    return { error: { code, status: status ?? 0 } };
  }
}
