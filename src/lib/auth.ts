import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/db/client";
import * as schema from "@/db/schema";
import { getEmailSender } from "./email";

export const MIN_PASSWORD_LENGTH = 8;

export const auth = betterAuth({
  appName: "Secret Santa",
  database: drizzleAdapter(getDb(), { provider: "pg", usePlural: true, schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: MIN_PASSWORD_LENGTH,
    autoSignIn: true,
    // Le lien de réinitialisation expire après une heure et ne sert qu'une fois.
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    async sendResetPassword({ user, url }) {
      await getEmailSender().send({
        to: user.email,
        subject: "Réinitialisation de votre mot de passe Secret Santa",
        text:
          `Bonjour ${user.name},\n\n` +
          `Pour choisir un nouveau mot de passe, ouvrez ce lien (valable une heure) :\n${url}\n\n` +
          `Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.`,
      });
    },
  },
  // Doit rester le dernier plugin : écrit les cookies de session depuis les Server Actions.
  plugins: [nextCookies()],
});
