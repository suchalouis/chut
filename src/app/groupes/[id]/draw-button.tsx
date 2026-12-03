"use client";

import { useState, useTransition } from "react";
import { useConfirm } from "@/components/confirm-dialog";
import { AlertIcon } from "@/components/icons";
import { Whisper } from "@/components/logo";
import { buttonShape, primaryColors } from "@/components/ui";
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
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [dialog, confirm] = useConfirm();
  const tooFew = participantCount < minParticipants;

  async function draw() {
    const ok = await confirm({
      title: "Lancer le tirage ?",
      text: "Le tirage est définitif. Le groupe sera verrouillé : plus d'invitations, d'exclusions ni de changement de participants. Chacun recevra un e-mail.",
      confirmLabel: "Lancer le tirage",
    });
    if (!ok) return;
    startTransition(async () => {
      const result = await drawAction(groupId);
      setError(result?.error ?? null);
    });
  }

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-accent bg-accent-soft p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-[19px] font-bold">Tirage au sort</h2>
        <p className="text-sm leading-normal">
          Une fois lancé, le tirage est définitif : le groupe sera verrouillé et chacun découvrira à
          qui il offre.
        </p>
      </div>
      {error && (
        <div
          role="alert"
          className="flex gap-2.5 rounded-xl border border-accent bg-card px-3.5 py-3 text-sm leading-normal text-accent-fg"
        >
          <AlertIcon className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3.5">
        <button
          type="button"
          onClick={draw}
          disabled={pending || tooFew}
          aria-busy={pending}
          aria-describedby={tooFew ? "draw-help" : undefined}
          className={`${buttonShape} min-h-[52px] px-6 text-base font-bold ${primaryColors}`}
        >
          {pending && <Whisper color="currentColor" />}
          {pending ? "On mélange les papiers…" : "Lancer le tirage"}
        </button>
        {tooFew && (
          <span id="draw-help" className="text-sm text-muted">
            Il faut au moins {minParticipants} participants.
          </span>
        )}
      </div>
      {dialog}
    </section>
  );
}
