"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { useConfirm } from "@/components/confirm-dialog";
import { CheckIcon, CopyIcon } from "@/components/icons";
import { buttonLink, buttonShape, card, FormMessage, input, primaryColors } from "@/components/ui";
import { regenerateInviteAction, type ActionState } from "../actions";

// L'origine du site ne change pas pendant la vie de la page.
const noSubscription = () => () => {};

export function InviteLink({ groupId, inviteToken }: { groupId: string; inviteToken: string }) {
  const origin = useSyncExternalStore(
    noSubscription,
    () => window.location.origin,
    () => "",
  );
  const url = `${origin}/rejoindre/${inviteToken}`;
  const [copied, setCopied] = useState(false);
  const [state, setState] = useState<ActionState>(undefined);
  const [pending, startTransition] = useTransition();
  const [dialog, confirm] = useConfirm();

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function regenerate() {
    const ok = await confirm({
      title: "Créer un nouveau lien ?",
      text: "L'ancien lien ne fonctionnera plus. Les personnes qui ne l'ont pas encore utilisé devront recevoir le nouveau.",
      confirmLabel: "Créer le lien",
    });
    if (ok) startTransition(async () => setState(await regenerateInviteAction(groupId)));
  }

  return (
    <section className={`${card} flex flex-col gap-4`}>
      <div className="flex flex-col gap-1">
        <h2 className="text-[19px] font-bold">Inviter des participants</h2>
        <p className="text-sm text-muted">
          Toute personne disposant de ce lien peut rejoindre le groupe.
        </p>
      </div>
      <div className="flex flex-wrap gap-2.5">
        <input
          readOnly
          value={url}
          aria-label="Lien d'invitation"
          onFocus={(e) => e.currentTarget.select()}
          className={`${input} flex-[1_1_260px] bg-soft font-mono text-sm`}
        />
        <button
          type="button"
          onClick={copy}
          className={`${buttonShape} min-h-11 min-w-[150px] px-5 ${copied ? "bg-ok text-white" : primaryColors}`}
        >
          {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
          <span aria-live="polite">{copied ? "Copié. Faites passer." : "Copier le lien"}</span>
        </button>
      </div>
      <FormMessage tone={state?.error ? "error" : "success"}>
        {state?.error ?? state?.success}
      </FormMessage>
      <button
        type="button"
        onClick={regenerate}
        disabled={pending}
        className={`${buttonLink} self-start text-sm`}
      >
        Créer un nouveau lien
      </button>
      {dialog}
    </section>
  );
}
