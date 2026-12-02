"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/auth-ui";
import { createGroupAction } from "../actions";
import { GroupFields } from "../group-fields";

export function NewGroupForm() {
  const [state, action, pending] = useActionState(createGroupAction, undefined);

  return (
    <form action={action} className="space-y-5">
      <FormMessage>{state?.error}</FormMessage>

      <GroupFields />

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
