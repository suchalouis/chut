"use client";

import { useActionState, useTransition } from "react";
import {
  Badge,
  buttonQuiet,
  buttonPrimary,
  card,
  fieldLabel,
  FormMessage,
  input,
  SubmitButton,
} from "@/components/ui";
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
    <section className={`${card} flex flex-col gap-4`}>
      <div className="flex flex-col gap-1">
        <h2 className="text-[19px] font-bold">Inviter par e-mail</h2>
        <p className="text-sm text-muted">Chaque personne reçoit un lien personnel, valable 14 jours.</p>
      </div>

      <form action={invite} className="flex flex-col gap-4">
        <FormMessage>{state?.error}</FormMessage>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="invite-emails" className={fieldLabel}>
            Adresses e-mail
          </label>
          <textarea
            id="invite-emails"
            name="emails"
            rows={3}
            required
            placeholder="marie@exemple.fr, paul@exemple.fr"
            aria-describedby="invite-emails-hint"
            className={`${input} resize-y py-3`}
          />
          <span id="invite-emails-hint" className="text-[13px] text-muted">
            Séparez les adresses par une virgule ou un retour à la ligne.
          </span>
        </div>
        <SubmitButton
          pending={sending}
          pendingLabel="Envoi…"
          className={`${buttonPrimary} self-start`}
        >
          Envoyer les invitations
        </SubmitButton>
        {state?.summary && state.summary.length > 0 && (
          <div role="status" className="flex flex-wrap gap-2">
            {state.summary.map((chip) => (
              <Badge key={chip.text} tone={chip.tone}>
                {chip.text}
              </Badge>
            ))}
          </div>
        )}
      </form>

      {pending.length > 0 && (
        <div className="flex flex-col gap-2">
          <strong className="text-sm text-muted">En attente ({pending.length})</strong>
          <ul className="flex flex-col gap-2">
            {pending.map((invitation) => (
              <li
                key={invitation.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-soft py-1 pr-1 pl-3.5 text-sm"
              >
                <span className="min-w-0 break-all">
                  {invitation.email}
                  <span className="ml-2 text-xs text-muted">
                    jusqu&apos;au {expiry.format(invitation.expiresAt)}
                  </span>
                </span>
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={() =>
                    startCancel(async () => void (await cancelInvitationAction(groupId, invitation.id)))
                  }
                  className={`${buttonQuiet} shrink-0 text-sm`}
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
