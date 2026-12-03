import { feedback } from "@/db/schema";
import { SantaError } from "./errors";
import type { SantaDb } from ".";

export const FEEDBACK_KINDS = ["idee", "bug", "autre"] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];
export const MAX_FEEDBACK_LENGTH = 2000;

export interface FeedbackInput {
  kind: string;
  message: string;
  page?: string | null;
  contactOk?: boolean;
}

/** Avis des utilisateurs sur l'application ; l'auteur est facultatif. */
export function feedbackOperations(db: SantaDb) {
  return {
    async sendFeedback(userId: string | null, input: FeedbackInput) {
      const message = input.message.trim();
      const kind = FEEDBACK_KINDS.find((k) => k === input.kind);
      if (!kind || message.length === 0 || message.length > MAX_FEEDBACK_LENGTH) {
        throw new SantaError("invalid_feedback");
      }
      const page = input.page?.startsWith("/") ? input.page.slice(0, 200) : null;
      await db.insert(feedback).values({
        kind,
        message,
        page,
        userId,
        // Sans compte, aucune adresse où recontacter.
        contactOk: userId !== null && input.contactOk === true,
      });
    },
  };
}
