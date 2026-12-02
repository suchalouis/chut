"use client";

import { useState, useTransition } from "react";
import { useConfirm } from "@/components/confirm-dialog";
import { CloseIcon } from "@/components/icons";
import { card, FormMessage, Initial } from "@/components/ui";
import { removeParticipantAction } from "../actions";

interface Participant {
  userId: string;
  name: string;
}

export function Participants({
  groupId,
  participants,
  currentUserId,
  organizerId,
  canRemove,
}: {
  groupId: string;
  participants: Participant[];
  currentUserId: string;
  organizerId: string | null;
  /** Organisateur, avant le tirage. */
  canRemove: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [dialog, confirm] = useConfirm();

  async function remove(p: Participant) {
    const self = p.userId === currentUserId;
    const ok = await confirm(
      self
        ? {
            title: "Vous retirer du tirage ?",
            text: "Vous resterez l'organisateur du groupe, mais vous n'offrirez ni ne recevrez de cadeau.",
            confirmLabel: "Me retirer",
          }
        : {
            title: `Retirer ${p.name} ?`,
            text: `${p.name} ne fera plus partie du groupe : ses exclusions et sa liste de souhaits seront supprimées.`,
            confirmLabel: "Retirer",
          },
    );
    if (!ok) return;
    startTransition(async () => {
      const result = await removeParticipantAction(groupId, p.userId);
      setError(result?.error ?? null);
    });
  }

  return (
    <section className={`${card} flex flex-col gap-4`}>
      <h2 className="text-[19px] font-bold">Participants ({participants.length})</h2>
      <FormMessage>{error}</FormMessage>
      {participants.length === 0 ? (
        <p className="text-sm text-muted">Personne n&apos;a encore rejoint le groupe.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {participants.map((p) => (
            <li
              key={p.userId}
              className={`inline-flex min-h-11 items-center rounded-full border border-line pl-2 font-medium ${
                canRemove ? "pr-0.5" : "pr-4"
              }`}
            >
              <Initial name={p.name} />
              {p.name}
              {p.userId === currentUserId ? (
                <span className="ml-1 text-muted">(vous)</span>
              ) : (
                p.userId === organizerId && <span className="ml-1 text-muted">· organisateur</span>
              )}
              {canRemove && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => remove(p)}
                  aria-label={`Retirer ${p.name}`}
                  title={`Retirer ${p.name}`}
                  className="ml-0.5 inline-flex size-10 items-center justify-center rounded-full text-muted hover:bg-soft hover:text-fg disabled:opacity-50"
                >
                  <CloseIcon size={16} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {dialog}
    </section>
  );
}
