"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/auth-ui";
import { createGroupAction } from "../actions";

const input =
  "mt-1 block w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/20 dark:border-white/20";

export function NewGroupForm() {
  const [state, action, pending] = useActionState(createGroupAction, undefined);

  return (
    <form action={action} className="space-y-5">
      <FormMessage>{state?.error}</FormMessage>

      <label className="block">
        <span className="text-sm font-medium">Nom du groupe</span>
        <input name="name" required maxLength={100} placeholder="Noël en famille" className={input} />
      </label>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium">Date de l&apos;échange</span>
          <input name="exchangeDate" type="date" className={input} />
          <span className="mt-1 block text-xs text-zinc-500">Facultatif</span>
        </label>
        <label className="block">
          <span className="text-sm font-medium">Budget indicatif (€)</span>
          <input name="budget" inputMode="decimal" placeholder="30" className={input} />
          <span className="mt-1 block text-xs text-zinc-500">Facultatif</span>
        </label>
      </div>

      <label className="flex items-start gap-3">
        <input
          name="organizerParticipates"
          type="checkbox"
          defaultChecked
          className="mt-1 size-4 accent-red-700"
        />
        <span>
          <span className="text-sm font-medium">Je participe au tirage</span>
          <span className="block text-xs text-zinc-500">
            Décochez si vous organisez sans offrir ni recevoir de cadeau.
          </span>
        </span>
      </label>

      <SubmitButton pending={pending}>Créer le groupe</SubmitButton>
    </form>
  );
}
