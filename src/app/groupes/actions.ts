"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { parseEmailList, SantaError } from "@/santa";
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

/** Lit le nom, la date et le budget d'un formulaire de groupe. */
function groupDetailsFrom(form: FormData) {
  const budgetCents = parseBudget(form.get("budget"));
  if (budgetCents === "invalid") return { error: "Le budget doit être un montant positif." };
  const exchangeDate = String(form.get("exchangeDate") ?? "").trim() || null;
  if (exchangeDate && !/^\d{4}-\d{2}-\d{2}$/.test(exchangeDate)) {
    return { error: "La date d'échange n'est pas valide." };
  }
  return { details: { name: String(form.get("name") ?? ""), exchangeDate, budgetCents } };
}

export async function createGroupAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/groupes/nouveau");
  const parsed = groupDetailsFrom(form);
  if (!parsed.details) return { error: parsed.error };

  let groupId: string;
  try {
    const group = await getSanta().createGroup(user.id, {
      ...parsed.details,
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

export type InviteChip = { tone: "ok" | "neutral" | "accent"; text: string };

export type InviteState = { error?: string; summary?: InviteChip[] } | undefined;

function count(n: number, singular: string, plural = `${singular}s`) {
  return `${n} ${n > 1 ? plural : singular}`;
}

export async function inviteByEmailAction(
  groupId: string,
  _prev: InviteState,
  form: FormData,
): Promise<InviteState> {
  const user = await requireUser(`/groupes/${groupId}`);
  const emails = parseEmailList(String(form.get("emails") ?? ""));
  if (emails.length === 0) return { error: "Saisissez au moins une adresse e-mail." };

  let result;
  try {
    result = await getSanta().inviteByEmail(user.id, groupId, emails);
  } catch (error) {
    if (error instanceof SantaError) return { error: santaErrorMessage(error.code) };
    throw error;
  }
  refresh();

  const summary: InviteChip[] = [];
  const add = (tone: InviteChip["tone"], list: string[], label: string, plural?: string) => {
    if (list.length === 0) return;
    const names = tone === "ok" ? "" : ` : ${list.join(", ")}`;
    summary.push({ tone, text: `${count(list.length, label, plural)}${names}` });
  };
  add("ok", result.invited, "invitée");
  add("neutral", result.alreadyMember, "déjà membre", "déjà membres");
  add("neutral", result.alreadyInvited, "déjà invitée", "déjà invitées");
  add("accent", result.invalid, "invalide");
  add("accent", result.failed, "échec d'envoi", "échecs d'envoi");
  return { summary };
}

export async function cancelInvitationAction(
  groupId: string,
  invitationId: string,
): Promise<ActionState> {
  const user = await requireUser(`/groupes/${groupId}`);
  return run(() => getSanta().cancelInvitation(user.id, invitationId));
}

export async function acceptEmailInviteAction(token: string): Promise<ActionState> {
  const user = await requireUser(`/invitation/${token}`);
  let groupId: string;
  try {
    ({ groupId } = await getSanta().acceptEmailInvite(user.id, token));
  } catch (error) {
    if (error instanceof SantaError) return { error: santaErrorMessage(error.code) };
    throw error;
  }
  redirect(`/groupes/${groupId}`);
}

export async function updateGroupAction(
  groupId: string,
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const user = await requireUser(`/groupes/${groupId}/modifier`);
  const parsed = groupDetailsFrom(form);
  if (!parsed.details) return { error: parsed.error };
  const state = await run(() => getSanta().updateGroup(user.id, groupId, parsed.details));
  if (state?.error) return state;
  redirect(`/groupes/${groupId}`);
}

export async function deleteGroupAction(groupId: string): Promise<ActionState> {
  const user = await requireUser(`/groupes/${groupId}`);
  const state = await run(() => getSanta().deleteGroup(user.id, groupId));
  if (state?.error) return state;
  redirect("/groupes");
}

export async function removeParticipantAction(
  groupId: string,
  participantUserId: string,
): Promise<ActionState> {
  const user = await requireUser(`/groupes/${groupId}`);
  return run(() => getSanta().removeParticipant(user.id, groupId, participantUserId));
}

export async function leaveGroupAction(groupId: string): Promise<ActionState> {
  const user = await requireUser(`/groupes/${groupId}`);
  const state = await run(() => getSanta().leaveGroup(user.id, groupId));
  if (state?.error) return state;
  redirect("/groupes");
}

export async function setPartyWindowAction(
  groupId: string,
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const user = await requireUser(`/groupes/${groupId}`);
  return run(
    () =>
      getSanta().setPartyWindow(user.id, groupId, {
        start: String(form.get("start") ?? ""),
        end: String(form.get("end") ?? ""),
      }),
    "Période enregistrée.",
  );
}

export async function saveAvailabilityAction(groupId: string, days: string[]): Promise<ActionState> {
  const user = await requireUser(`/groupes/${groupId}`);
  return run(() => getSanta().setMyAvailability(user.id, groupId, days), "Disponibilités enregistrées.");
}

export async function confirmPartyDateAction(groupId: string, day: string): Promise<ActionState> {
  const user = await requireUser(`/groupes/${groupId}`);
  return run(() => getSanta().confirmPartyDate(user.id, groupId, day), "Date fixée : chacun a reçu un e-mail.");
}

export async function remindWaitingAction(groupId: string): Promise<ActionState> {
  const user = await requireUser(`/groupes/${groupId}`);
  let count = 0;
  const result = await run(async () => {
    count = await getSanta().remindWaiting(user.id, groupId);
  });
  if (result?.error) return result;
  return { success: count === 0 ? "Tout le monde a déjà répondu." : `Rappel envoyé à ${count} personne${count > 1 ? "s" : ""}.` };
}
