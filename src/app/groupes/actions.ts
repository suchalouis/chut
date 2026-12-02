"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { SantaError } from "@/santa";
import { getSanta, santaErrorMessage } from "@/lib/santa";
import { requireUser } from "@/lib/session";

export type ActionState = { error?: string; success?: string } | undefined;

/** Exécute une opération du domaine et traduit ses erreurs métier en message. */
async function run(operation: () => Promise<unknown>, success?: string): Promise<ActionState> {
  try {
    await operation();
  } catch (error) {
    if (error instanceof SantaError) return { error: santaErrorMessage(error.code) };
    throw error;
  }
  refresh();
  return success ? { success } : undefined;
}

/** Convertit un montant saisi en euros (« 25 », « 12,50 ») en centimes. */
function parseBudget(value: FormDataEntryValue | null): number | null | "invalid" {
  const text = String(value ?? "").trim().replace(",", ".");
  if (text === "") return null;
  const euros = Number(text);
  if (!Number.isFinite(euros) || euros < 0) return "invalid";
  return Math.round(euros * 100);
}

export async function createGroupAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/groupes/nouveau");
  const budgetCents = parseBudget(form.get("budget"));
  if (budgetCents === "invalid") return { error: "Le budget doit être un montant positif." };
  const exchangeDate = String(form.get("exchangeDate") ?? "").trim() || null;
  if (exchangeDate && !/^\d{4}-\d{2}-\d{2}$/.test(exchangeDate)) {
    return { error: "La date d'échange n'est pas valide." };
  }

  let groupId: string;
  try {
    const group = await getSanta().createGroup(user.id, {
      name: String(form.get("name") ?? ""),
      exchangeDate,
      budgetCents,
      organizerParticipates: form.get("organizerParticipates") === "on",
    });
    groupId = group.id;
  } catch (error) {
    if (error instanceof SantaError) return { error: santaErrorMessage(error.code) };
    throw error;
  }
  redirect(`/groupes/${groupId}`);
}

export async function joinGroupAction(inviteToken: string): Promise<ActionState> {
  const user = await requireUser(`/rejoindre/${inviteToken}`);
  let groupId: string;
  try {
    ({ groupId } = await getSanta().joinGroup(user.id, inviteToken));
  } catch (error) {
    if (error instanceof SantaError && error.code === "already_member") {
      groupId = (await getSanta().previewInvite(inviteToken)).groupId;
    } else if (error instanceof SantaError) {
      return { error: santaErrorMessage(error.code) };
    } else {
      throw error;
    }
  }
  redirect(`/groupes/${groupId}`);
}

export async function regenerateInviteAction(groupId: string): Promise<ActionState> {
  const user = await requireUser(`/groupes/${groupId}`);
  return run(
    () => getSanta().regenerateInviteToken(user.id, groupId),
    "Nouveau lien créé : l'ancien ne fonctionne plus.",
  );
}

export async function addExclusionAction(
  groupId: string,
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const user = await requireUser(`/groupes/${groupId}`);
  return run(() =>
    getSanta().addExclusion(user.id, groupId, {
      giverUserId: String(form.get("giver") ?? ""),
      excludedUserId: String(form.get("excluded") ?? ""),
      reciprocal: form.get("reciprocal") === "on",
    }),
  );
}

export async function removeExclusionAction(
  groupId: string,
  giverUserId: string,
  excludedUserId: string,
): Promise<ActionState> {
  const user = await requireUser(`/groupes/${groupId}`);
  return run(() => getSanta().removeExclusion(user.id, groupId, { giverUserId, excludedUserId }));
}

export async function drawAction(groupId: string): Promise<ActionState> {
  const user = await requireUser(`/groupes/${groupId}`);
  return run(() => getSanta().drawGroup(user.id, groupId));
}

function wishFrom(form: FormData) {
  return {
    title: String(form.get("title") ?? ""),
    url: String(form.get("url") ?? ""),
    note: String(form.get("note") ?? ""),
  };
}

export async function addWishAction(
  groupId: string,
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const user = await requireUser(`/groupes/${groupId}`);
  return run(() => getSanta().addWishlistItem(user.id, groupId, wishFrom(form)), "Idée ajoutée.");
}

export async function updateWishAction(
  groupId: string,
  itemId: string,
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const user = await requireUser(`/groupes/${groupId}`);
  return run(() => getSanta().updateWishlistItem(user.id, itemId, wishFrom(form)), "Idée modifiée.");
}

export async function removeWishAction(groupId: string, itemId: string): Promise<ActionState> {
  const user = await requireUser(`/groupes/${groupId}`);
  return run(() => getSanta().removeWishlistItem(user.id, itemId));
}

export async function moveWishAction(
  groupId: string,
  itemId: string,
  direction: "up" | "down",
): Promise<ActionState> {
  const user = await requireUser(`/groupes/${groupId}`);
  const safeDirection = direction === "up" ? "up" : "down";
  return run(() => getSanta().moveWishlistItem(user.id, itemId, safeDirection));
}
