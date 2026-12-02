"use client";

import { useActionState } from "react";
import { buttonPrimary, card } from "@/components/app-header";
import { FormMessage } from "@/components/auth-ui";
import { drawAction } from "../actions";

export function DrawButton({
  groupId,
  participantCount,
  minParticipants,
}: {
  groupId: string;
  participantCount: number;
  minParticipants: number;
}) {
  const [state, draw, pending] = useActionState(() => drawAction(groupId), undefined);
  const missing = minParticipants - participantCount;

  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">Tirage au sort</h2>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Une fois le tirage lancé, le groupe est verrouillé : plus personne ne peut le rejoindre et
        les exclusions ne peuvent plus être modifiées.
      </p>
      <form
        action={draw}
        onSubmit={(e) => {
          if (!confirm("Lancer le tirage ? Cette action est définitive.")) e.preventDefault();
        }}
        className="mt-4 space-y-3"
      >
        <FormMessage>{state?.error}</FormMessage>
        {missing > 0 && (
          <p className="text-sm text-amber-700 dark:text-amber-400">
            Encore {missing} participant{missing > 1 ? "s" : ""} avant de pouvoir lancer le tirage.
          </p>
        )}
        <button type="submit" disabled={pending || missing > 0} className={buttonPrimary}>
          {pending ? "Tirage en cours…" : "Lancer le tirage"}
        </button>
      </form>
    </section>
  );
}
