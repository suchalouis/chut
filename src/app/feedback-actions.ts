"use server";

import { SantaError } from "@/santa";
import { getSanta, santaErrorMessage } from "@/lib/santa";
import { getOptionalUser } from "@/lib/session";

export type FeedbackState = { error?: string; sent?: true } | undefined;

/** Enregistre l'avis d'un visiteur ou d'un utilisateur connecté. */
export async function sendFeedbackAction(
  _prev: FeedbackState,
  form: FormData,
): Promise<FeedbackState> {
  const user = await getOptionalUser();
  try {
    await getSanta().sendFeedback(user?.id ?? null, {
      kind: String(form.get("kind") ?? ""),
      message: String(form.get("message") ?? ""),
      page: String(form.get("page") ?? ""),
      contactOk: form.get("contactOk") === "on",
    });
  } catch (error) {
    if (error instanceof SantaError) return { error: santaErrorMessage(error.code) };
    throw error;
  }
  return { sent: true };
}
