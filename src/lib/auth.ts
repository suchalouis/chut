import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";

export const MIN_PASSWORD_LENGTH = 8;

/**
 * Neon Auth (Better Auth managé) : les comptes, mots de passe et sessions vivent
 * dans le schéma `neon_auth` de la branche Neon. Les e-mails d'authentification
 * (réinitialisation du mot de passe…) sont envoyés par Neon.
 */
export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
});
