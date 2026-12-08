import "server-only";
import { createTransport } from "nodemailer";
import { Resend } from "resend";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/** Envoi d'e-mails ; remplaçable en test par une fausse implémentation. */
export interface EmailSender {
  send(message: EmailMessage): Promise<void>;
}

/** En développement : affiche l'e-mail dans la console au lieu de l'envoyer. */
export const consoleEmailSender: EmailSender = {
  async send({ to, subject, text }) {
    console.info(`\n📧 E-mail pour ${to}\nSujet : ${subject}\n\n${text}\n`);
  },
};

export function createResendEmailSender(apiKey: string, from: string): EmailSender {
  const resend = new Resend(apiKey);
  return {
    async send({ to, subject, text, html }) {
      const { error } = await resend.emails.send({ from, to, subject, text, html });
      if (error) throw new Error(`Échec de l'envoi de l'e-mail : ${error.message}`);
    },
  };
}

/** Envoi par un compte Gmail, avec un mot de passe d'application (environ 500 e-mails par jour). */
export function createGmailEmailSender(user: string, appPassword: string): EmailSender {
  // Une seule connexion réutilisée : Gmail refuse les rafales de connexions simultanées.
  const transport = createTransport({
    service: "gmail",
    pool: true,
    maxConnections: 1,
    // Google affiche le mot de passe par blocs de quatre : les espaces sont tolérés.
    auth: { user, pass: appPassword.replace(/\s/g, "") },
  });
  return {
    async send({ to, subject, text, html }) {
      try {
        await transport.sendMail({ from: { name: "Chut.", address: user }, to, subject, text, html });
      } catch (error) {
        // Certains appelants ignorent les échecs : on en garde au moins une trace.
        console.error("Échec de l'envoi de l'e-mail par Gmail :", error);
        throw error;
      }
    },
  };
}

let sender: EmailSender | undefined;

/** Gmail si GMAIL_USER et GMAIL_APP_PASSWORD sont définies, sinon Resend, sinon la console. */
export function getEmailSender(): EmailSender {
  if (!sender) {
    const { GMAIL_USER, GMAIL_APP_PASSWORD, RESEND_API_KEY, EMAIL_FROM } = process.env;
    if (GMAIL_USER && GMAIL_APP_PASSWORD) {
      sender = createGmailEmailSender(GMAIL_USER, GMAIL_APP_PASSWORD);
    } else if (RESEND_API_KEY) {
      sender = createResendEmailSender(RESEND_API_KEY, EMAIL_FROM ?? "Chut. <onboarding@resend.dev>");
    } else {
      sender = consoleEmailSender;
    }
  }
  return sender;
}
