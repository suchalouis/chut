"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { useConfirm } from "@/components/confirm-dialog";
import { buttonDanger, buttonPrimary, buttonSecondary, FormMessage, SubmitButton } from "@/components/ui";
import { deleteGroupAction, updateGroupAction } from "../../actions";
import { GroupFields } from "../../group-fields";

export function EditGroupForm({
  groupId,
  defaults,
}: {
  groupId: string;
  defaults: { name: string; exchangeDate: string | null; budgetCents: number | null };
}) {
  const [state, save, pending] = useActionState(updateGroupAction.bind(null, groupId), undefined);
  return (
    <form
      action={save}
      className="flex flex-col gap-[22px] rounded-2xl border border-line bg-card p-6 sm:p-7"
    >
      <FormMessage>{state?.error}</FormMessage>
      <GroupFields defaults={defaults} />
      <div className="flex flex-wrap justify-end gap-2.5">
        <Link href={`/groupes/${groupId}`} className={buttonSecondary}>
          Annuler
        </Link>
        <SubmitButton pending={pending} pendingLabel="Enregistrement…" className={buttonPrimary}>
          Enregistrer
        </SubmitButton>
      </div>
    </form>
  );
}

export function DeleteGroup({
  groupId,
  groupName,
  participantCount,
}: {
  groupId: string;
  groupName: string;
  participantCount: number;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [dialog, confirm] = useConfirm();

  async function remove() {
    const ok = await confirm({
      title: `Supprimer « ${groupName} » ?`,
      text:
        participantCount > 0
          ? `Cette action est définitive. ${
              participantCount > 1 ? `Les ${participantCount} participants perdront` : "Le participant perdra"
            } l'accès au groupe et aux listes de souhaits.`
          : "Cette action est définitive.",
      confirmLabel: "Supprimer définitivement",
    });
    if (!ok) return;
    startTransition(async () => {
      const result = await deleteGroupAction(groupId);
      setError(result?.error ?? null);
    });
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border-[1.5px] border-accent bg-card p-6">
      <h2 className="text-[17px] font-bold text-accent-fg">Zone de danger</h2>
      <p className="leading-relaxed text-muted">
        Supprimer le groupe effacera définitivement, pour tout le monde, les participants, les
        listes de souhaits, les exclusions et le résultat du tirage.
      </p>
      <FormMessage>{error}</FormMessage>
      <button type="button" onClick={remove} disabled={pending} className={`${buttonDanger} self-start`}>
        Supprimer le groupe
      </button>
      {dialog}
    </section>
  );
}
