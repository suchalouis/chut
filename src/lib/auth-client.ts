import { createAuthClient } from "better-auth/react";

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
