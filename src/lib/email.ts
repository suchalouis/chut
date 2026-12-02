import "server-only";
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

let sender: EmailSender | undefined;

/** Resend si RESEND_API_KEY est définie, sinon la console. */
export function getEmailSender(): EmailSender {
  if (!sender) {
    const apiKey = process.env.RESEND_API_KEY;
    sender = apiKey
      ? createResendEmailSender(apiKey, process.env.EMAIL_FROM ?? "Secret Santa <onboarding@resend.dev>")
      : consoleEmailSender;
  }
  return sender;
}
