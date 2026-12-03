"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Whisper } from "@/components/logo";

const REVEAL_EVENT = "santa-reveal";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(REVEAL_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(REVEAL_EVENT, onChange);
  };
}

/**
 * Carte à retourner pour découvrir la personne tirée au sort. Le contenu lié
 * (sa liste de souhaits) n'apparaît qu'après le dévoilement, mémorisé dans ce
 * navigateur pour ne pas avoir à retourner la carte à chaque visite.
 */
export function RevealCard({
  groupId,
  recipientName,
  children,
}: {
  groupId: string;
  recipientName: string;
  children: ReactNode;
}) {
  const key = `santa-revealed-${groupId}`;
  const remembered = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key) === "1",
    () => false,
  );
  const [justRevealed, setJustRevealed] = useState(false);
  const revealed = remembered || justRevealed;

  function reveal() {
    setJustRevealed(true);
    try {
      localStorage.setItem(key, "1");
      window.dispatchEvent(new Event(REVEAL_EVENT));
    } catch {}
  }

  return (
    <>
      <div className="[perspective:1400px]">
        <div className={`flip ${revealed ? "on" : ""}`}>
          <button
            type="button"
            onClick={reveal}
            aria-hidden={revealed}
            tabIndex={revealed ? -1 : 0}
            aria-label="Lever la barre et découvrir à qui j'offre"
            className="flip-face flex min-h-[360px] cursor-pointer flex-col items-center justify-center gap-5 rounded-3xl border border-line bg-card p-8 text-fg"
          >
            <span className="text-lg text-muted">Vous offrez un cadeau à</span>
            <span className="block h-[88px] w-[300px] max-w-[85%] rounded-[14px] bg-fg" />
            <span className="inline-flex items-center gap-2.5 text-[15px] font-semibold text-accent-fg">
              <Whisper color="currentColor" />
              Touchez la barre pour la lever
            </span>
          </button>
          <section
            aria-live="polite"
            aria-hidden={!revealed}
            className="flip-face flip-back flex min-h-[360px] flex-col items-center justify-center gap-2.5 rounded-3xl bg-[#b91c1c] px-7 py-10 text-center text-white shadow-[0_24px_60px_-20px_rgba(185,28,28,0.55)]"
          >
            {revealed && (
              <>
                <p className="text-lg font-medium opacity-90">Vous offrez un cadeau à</p>
                <p
                  className={`${justRevealed ? "pop" : ""} text-[clamp(56px,14vw,112px)] leading-none font-black tracking-[-0.04em] break-words`}
                >
                  {recipientName}
                </p>
                <p className="mt-2 text-[17px] font-medium opacity-90">Chut… c&apos;est un secret 🤫</p>
              </>
            )}
          </section>
        </div>
      </div>
      {revealed && children}
    </>
  );
}
