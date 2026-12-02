"use client";

import { useActionState, useState, useSyncExternalStore } from "react";
import { buttonPrimary, buttonSecondary, card } from "@/components/app-header";
import { FormMessage } from "@/components/auth-ui";
import { regenerateInviteAction } from "../actions";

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
  const [state, regenerate, pending] = useActionState(() => regenerateInviteAction(groupId), undefined);

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">Inviter des participants</h2>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Partagez ce lien : chaque personne qui l&apos;ouvre crée un compte (ou se connecte) puis
        rejoint le groupe.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          readOnly
          value={url}
          aria-label="Lien d'invitation"
          onFocus={(e) => e.currentTarget.select()}
          className="min-w-0 flex-1 rounded-lg border border-black/15 bg-black/5 px-3 py-2 font-mono text-sm dark:border-white/20 dark:bg-white/5"
        />
        <button type="button" onClick={copy} className={buttonPrimary}>
          {copied ? "Copié ✓" : "Copier le lien"}
        </button>
      </div>
      <form action={regenerate} className="mt-3 space-y-2">
        <FormMessage tone={state?.error ? "error" : "success"}>
          {state?.error ?? state?.success}
        </FormMessage>
        <button type="submit" disabled={pending} className={`${buttonSecondary} text-sm`}>
          Créer un nouveau lien
        </button>
        <p className="text-xs text-zinc-500">
          À utiliser si le lien a trop circulé : l&apos;ancien cessera de fonctionner.
        </p>
      </form>
    </section>
  );
}
