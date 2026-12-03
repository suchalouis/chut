"use client";

import { usePathname } from "next/navigation";
import { useActionState, useRef, useState } from "react";
import { sendFeedbackAction } from "@/app/feedback-actions";
import { CloseIcon } from "./icons";
import { ChutLogo } from "./logo";
import { buttonPrimary, buttonSecondary, FormMessage, input, SubmitButton } from "./ui";

const KINDS = [
  { id: "idee", label: "Une idée", placeholder: "Ce serait bien si…" },
  { id: "bug", label: "Un bug", placeholder: "Sur quel écran ? Que s’est-il passé ?" },
  { id: "autre", label: "Autre chose", placeholder: "Dites-nous tout…" },
] as const;

/**
 * Bouton flottant « Un avis ? » et sa fenêtre d'envoi, présents sur toutes les
 * pages. `signedIn` : la case de recontact n'a de sens qu'avec un compte.
 */
export function FeedbackButton({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const ref = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"]>("idee");
  const [state, formAction, pending] = useActionState(sendFeedbackAction, undefined);
  const current = KINDS.find((k) => k.id === kind) ?? KINDS[0];
  // Le « Merci » ne vaut que pour l'ouverture en cours : à la suivante, formulaire vierge.
  const [acknowledged, setAcknowledged] = useState<typeof state>(undefined);
  const sent = state?.sent === true && state !== acknowledged;

  function open() {
    setAcknowledged(state);
    ref.current?.showModal();
  }
  function close() {
    ref.current?.close();
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        className="fixed right-5 bottom-5 z-40 inline-flex min-h-12 items-center gap-2 rounded-full border border-line bg-card py-0 pr-[18px] pl-3.5 text-[15px] font-bold text-fg shadow-[0_8px_24px_-8px_rgba(24,24,27,0.35)] hover:bg-soft"
      >
        <ChutLogo size={22} dots="#ffffff" />
        Un avis ?
      </button>

      <dialog
        ref={ref}
        aria-labelledby="feedback-title"
        className="m-0 mt-auto ml-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-[400px] rounded-2xl border border-line bg-card p-0 text-fg shadow-2xl backdrop:bg-[rgb(9_9_11/0.55)] sm:mr-4 sm:mb-4"
        style={{ margin: "auto 16px 16px auto" }}
      >
        <div className="flex flex-col gap-4 p-[22px]">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-1">
              <h2 id="feedback-title" className="text-[19px] font-extrabold">
                Un avis sur Chut. ?
              </h2>
              <p className="text-sm text-muted">Une idée, un bug, un mot doux : on lit tout.</p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Fermer"
              className="flex size-11 flex-none items-center justify-center rounded-[10px] text-muted hover:bg-soft"
            >
              <CloseIcon />
            </button>
          </div>

          {sent ? (
            <>
              <FormMessage tone="success">Merci. C&apos;est noté, et on garde ça pour nous.</FormMessage>
              <button type="button" onClick={close} className={`${buttonSecondary} self-end`}>
                Fermer
              </button>
            </>
          ) : (
            <form action={formAction} className="flex flex-col gap-4">
              <input type="hidden" name="page" value={pathname} />
              <input type="hidden" name="kind" value={kind} />
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-semibold">C&apos;est plutôt…</legend>
                <div role="radiogroup" className="flex flex-wrap gap-2">
                  {KINDS.map((k) => {
                    const on = k.id === kind;
                    return (
                      <button
                        key={k.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => setKind(k.id)}
                        className={`min-h-11 rounded-full px-3.5 text-sm font-semibold ${
                          on
                            ? "border-[1.5px] border-accent bg-accent-soft text-accent-fg"
                            : "border border-line bg-card text-fg hover:bg-soft"
                        }`}
                      >
                        {k.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="feedback-message" className="text-sm font-semibold">
                  Votre message
                </label>
                <textarea
                  id="feedback-message"
                  name="message"
                  rows={4}
                  required
                  maxLength={2000}
                  placeholder={current.placeholder}
                  className={`${input} min-h-0 resize-y py-3`}
                />
              </div>
              {signedIn && (
                <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
                  <input type="checkbox" name="contactOk" className="size-5 accent-accent" />
                  Vous pouvez me recontacter par e-mail
                </label>
              )}
              <FormMessage>{state?.error}</FormMessage>
              <div className="flex flex-wrap justify-end gap-2.5">
                <button type="button" onClick={close} className={buttonSecondary}>
                  Annuler
                </button>
                <SubmitButton pending={pending} pendingLabel="Envoi…" className={buttonPrimary}>
                  Envoyer
                </SubmitButton>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
