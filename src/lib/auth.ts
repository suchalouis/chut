import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/db/client";
import * as schema from "@/db/schema";
import { renderEmail } from "@/santa/email-layout";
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
        ...renderEmail({
          greeting: `Bonjour ${user.name},`,
          title: "Choisissez un nouveau mot de passe",
          paragraphs: [
            "Vous avez demandé à réinitialiser votre mot de passe. Si ce n'est pas vous, ignorez simplement cet e-mail.",
          ],
          action: { label: "Choisir un nouveau mot de passe", url },
          note: "Ce lien est valable 1 heure.",
        }),
      });
    },
  },
  // Doit rester le dernier plugin : écrit les cookies de session depuis les Server Actions.
  plugins: [nextCookies()],
});
