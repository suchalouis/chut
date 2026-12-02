"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/auth-ui";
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
    <form action={save} className="space-y-5">
      <FormMessage>{state?.error}</FormMessage>
      <GroupFields defaults={defaults} />
      <SubmitButton pending={pending}>Enregistrer</SubmitButton>
    </form>
  );
}

export function DeleteGroup({ groupId, groupName }: { groupId: string; groupName: string }) {
  const [state, remove, pending] = useActionState(() => deleteGroupAction(groupId), undefined);
  return (
    <section className="rounded-2xl border border-red-700/30 p-6">
      <h2 className="text-lg font-semibold text-red-700 dark:text-red-400">Supprimer le groupe</h2>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Le groupe, ses participants, le tirage et les listes de souhaits seront définitivement
        supprimés pour tout le monde.
      </p>
      <form
        action={remove}
        onSubmit={(e) => {
          if (!confirm(`Supprimer définitivement « ${groupName} » ?`)) e.preventDefault();
        }}
        className="mt-4 space-y-3"
      >
        <FormMessage>{state?.error}</FormMessage>
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg border border-red-700 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-700 hover:text-white disabled:opacity-60 dark:text-red-400"
        >
          Supprimer le groupe
        </button>
      </form>
    </section>
  );
}
