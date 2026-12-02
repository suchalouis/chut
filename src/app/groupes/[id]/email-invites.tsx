"use client";

import { useActionState, useTransition } from "react";
import { buttonSecondary, card } from "@/components/app-header";
import { FormMessage } from "@/components/auth-ui";
import { cancelInvitationAction, inviteByEmailAction } from "../actions";

interface PendingInvitation {
  id: string;
  email: string;
  expiresAt: Date;
}

const expiry = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" });

export function EmailInvites({
  groupId,
  pending,
}: {
  groupId: string;
  pending: PendingInvitation[];
}) {
  const [state, invite, sending] = useActionState(inviteByEmailAction.bind(null, groupId), undefined);
  const [cancelling, startCancel] = useTransition();

  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">Inviter par e-mail</h2>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Chaque personne reçoit un lien personnel, valable 14 jours.
      </p>

      <form action={invite} className="mt-4 space-y-3">
        <FormMessage>{state?.error}</FormMessage>
        {state?.summary && (
          <FormMessage tone={state.summary.tone}>
            {state.summary.lines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </FormMessage>
        )}
        <label className="block text-sm">
          <span className="font-medium">Adresses e-mail</span>
          <textarea
            name="emails"
            rows={3}
            required
            placeholder={"marie@example.com, paul@example.com\nUne adresse par ligne ou séparées par des virgules"}
            className="mt-1 block w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/20 dark:border-white/20"
          />
        </label>
        <button type="submit" disabled={sending} className={`${buttonSecondary} text-sm`}>
          {sending ? "Envoi…" : "Envoyer les invitations"}
        </button>
      </form>

      {pending.length > 0 && (
        <div className="mt-5 border-t border-black/10 pt-4 dark:border-white/10">
          <h3 className="text-sm font-semibold">En attente ({pending.length})</h3>
          <ul className="mt-2 divide-y divide-black/10 dark:divide-white/10">
            {pending.map((invitation) => (
              <li key={invitation.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0 break-all">
                  {invitation.email}
                  <span className="ml-2 text-xs text-zinc-500">
                    jusqu&apos;au {expiry.format(invitation.expiresAt)}
                  </span>
                </span>
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={() =>
                    startCancel(async () => void (await cancelInvitationAction(groupId, invitation.id)))
                  }
                  className="shrink-0 text-red-700 underline disabled:opacity-60 dark:text-red-400"
                >
                  Annuler
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
