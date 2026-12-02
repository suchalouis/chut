"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { buttonPrimary, buttonSecondary } from "./ui";

export interface ConfirmOptions {
  title: string;
  text: ReactNode;
  confirmLabel: string;
}

interface Pending extends ConfirmOptions {
  resolve: (ok: boolean) => void;
}

/**
 * Boîte de confirmation de la maquette, à la place de window.confirm.
 * Renvoie l'élément à placer dans le rendu et une fonction `ask` qui résout
 * à `true` si l'utilisateur confirme.
 */
export function useConfirm() {
  const [pending, setPending] = useState<Pending | null>(null);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (pending && !ref.current?.open) ref.current?.showModal();
  }, [pending]);

  const ask = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => setPending({ ...options, resolve })),
    [],
  );

  function close(ok: boolean) {
    pending?.resolve(ok);
    ref.current?.close();
    setPending(null);
  }

  const dialog = pending ? (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby="confirm-title"
      onCancel={(e) => {
        e.preventDefault();
        close(false);
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-line bg-card p-6 text-fg shadow-2xl"
    >
      <h3 id="confirm-title" className="text-lg font-bold">
        {pending.title}
      </h3>
      <div className="mt-3 leading-relaxed text-muted">{pending.text}</div>
      <div className="mt-5 flex flex-wrap justify-end gap-2.5">
        <button type="button" onClick={() => close(false)} className={buttonSecondary} autoFocus>
          Annuler
        </button>
        <button type="button" onClick={() => close(true)} className={buttonPrimary}>
          {pending.confirmLabel}
        </button>
      </div>
    </dialog>
  ) : null;

  return [dialog, ask] as const;
}
