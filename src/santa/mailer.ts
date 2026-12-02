/** Envoi d'e-mails tel que le domaine en a besoin (texte brut, HTML facultatif). */
export interface SantaMailer {
  send(message: { to: string; subject: string; text: string; html?: string }): Promise<void>;
}

/** Par défaut, aucun e-mail n'est envoyé. */
export const silentMailer: SantaMailer = { async send() {} };

/** Retire les retours à la ligne d'un texte destiné à un sujet d'e-mail. */
export function oneLine(text: string) {
  return text.replace(/[\r\n]+/g, " ").trim();
}
