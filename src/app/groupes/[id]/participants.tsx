"use client";

import { useState, useTransition } from "react";
import { card } from "@/components/app-header";
import { FormMessage } from "@/components/auth-ui";
import { leaveGroupAction, removeParticipantAction } from "../actions";

interface Participant {
  userId: string;
  name: string;
}

export function Participants({
  groupId,
  participants,
  currentUserId,
  canRemove,
  canLeave,
}: {
  groupId: string;
  participants: Participant[];
  currentUserId: string;
  /** Organisateur, avant le tirage. */
  canRemove: boolean;
  /** Participant non organisateur, avant le tirage. */
  canLeave: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function remove(p: Participant) {
    const self = p.userId === currentUserId;
    const question = self
      ? "Ne plus participer au tirage ? Vous resterez l'organisateur du groupe."
      : `Retirer ${p.name} du groupe ? Ses exclusions et sa liste de souhaits seront supprimées.`;
    if (!confirm(question)) return;
    startTransition(async () => {
      const result = await removeParticipantAction(groupId, p.userId);
      setError(result?.error ?? null);
    });
  }

  function leave() {
    if (!confirm("Quitter ce groupe ? Votre liste de souhaits pour ce groupe sera supprimée.")) return;
    startTransition(async () => {
      const result = await leaveGroupAction(groupId);
      setError(result?.error ?? null);
    });
  }

  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">Participants ({participants.length})</h2>
      <div className="mt-2">
        <FormMessage>{error}</FormMessage>
      </div>
      {participants.length === 0 ? (
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Personne n&apos;a encore rejoint le groupe.
        </p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {participants.map((p) => (
            <li
              key={p.userId}
              className="flex items-center gap-1 rounded-full bg-black/5 py-1 pr-1 pl-3 text-sm dark:bg-white/10"
            >
              <span className={canRemove ? "" : "pr-2"}>
                {p.name}
                {p.userId === currentUserId && " (vous)"}
              </span>
              {canRemove && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => remove(p)}
                  aria-label={`Retirer ${p.name}`}
                  title={`Retirer ${p.name}`}
                  className="rounded-full px-2 text-zinc-500 hover:bg-black/10 hover:text-red-700 disabled:opacity-50 dark:hover:bg-white/10"
                >
                  ×
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {canLeave && (
        <button
          type="button"
          disabled={pending}
          onClick={leave}
          className="mt-4 text-sm text-red-700 underline disabled:opacity-60 dark:text-red-400"
        >
          Quitter le groupe
        </button>
      )}
    </section>
  );
}
