"use client";

import Link from "next/link";
import { useActionState } from "react";
import { buttonPrimary, buttonSecondary, FormMessage, SubmitButton } from "@/components/ui";
import { createGroupAction } from "../actions";
import { GroupFields } from "../group-fields";

export function NewGroupForm() {
  const [state, action, pending] = useActionState(createGroupAction, undefined);

  return (
    <form
      action={action}
      className="flex flex-col gap-[22px] rounded-2xl border border-line bg-card p-6 sm:p-7"
    >
      <FormMessage>{state?.error}</FormMessage>

      <GroupFields />

      <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-soft p-3.5">
        <input
          name="organizerParticipates"
          type="checkbox"
          defaultChecked
          className="mt-0.5 size-5 shrink-0 accent-accent"
        />
        <span className="flex flex-col gap-1">
          <span className="font-semibold">Je participe au tirage</span>
          <span className="text-sm leading-normal text-muted">
            Décochez si vous organisez sans offrir ni recevoir de cadeau.
          </span>
        </span>
      </label>

      <div className="flex flex-wrap justify-end gap-2.5">
        <Link href="/groupes" className={buttonSecondary}>
          Annuler
        </Link>
        <SubmitButton pending={pending} pendingLabel="Création…" className={buttonPrimary}>
          Créer le groupe
        </SubmitButton>
      </div>
    </form>
  );
}
