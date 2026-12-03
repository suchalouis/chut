import Link from "next/link";
import type { ReactNode } from "react";
import { AlertIcon, CheckIcon, SpinnerIcon } from "./icons";
import { Whisper } from "./logo";

/* Styles partagés, repris de la maquette (boutons h-11, coins 12 px, cartes 16 px). */

/** Forme commune des boutons, sans hauteur, marge ni couleurs. */
export const buttonShape =
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export const primaryColors =
  "bg-accent text-white hover:bg-accent-h disabled:bg-soft disabled:text-muted";

export const buttonPrimary = `${buttonShape} min-h-11 px-5 ${primaryColors}`;

/** Bouton principal plus haut, pleine largeur (cartes d'authentification). */
export const buttonPrimaryBlock = `${buttonShape} min-h-12 w-full px-5 ${primaryColors}`;

export const buttonSecondary = `${buttonShape} min-h-11 border border-line px-5 bg-card text-fg hover:bg-soft disabled:opacity-60`;

export const buttonDanger = `${buttonShape} min-h-11 border border-accent px-5 bg-transparent text-accent-fg hover:bg-accent hover:text-white disabled:opacity-60`;

/** Bouton texte (liens d'action secondaires). */
export const buttonLink =
  "inline-flex min-h-11 items-center font-semibold text-accent-fg underline-offset-4 hover:text-accent-h hover:underline disabled:opacity-60";

/** Bouton texte discret (Annuler, Quitter…). */
export const buttonQuiet =
  "inline-flex min-h-11 items-center rounded-lg px-2 font-semibold text-muted underline-offset-4 hover:text-fg hover:underline disabled:opacity-60";

/** Bouton icône 44 × 44. */
export const iconButton =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-[10px] text-muted transition-colors hover:bg-soft hover:text-fg disabled:opacity-35 disabled:hover:bg-transparent";

export const card = "rounded-2xl border border-line bg-card p-6";

export const input =
  "block min-h-11 w-full rounded-xl border border-line bg-card px-3.5 text-fg outline-none placeholder:text-muted/70 focus:border-accent focus:ring-2 focus:ring-accent/20 aria-[invalid=true]:border-2 aria-[invalid=true]:border-accent";

export const fieldLabel = "text-sm font-semibold";

/** Lien de retour « ← … » en haut de page. */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-accent-fg hover:text-accent-h"
    >
      ← {children}
    </Link>
  );
}

/** Mention « (facultatif) » à côté d'un libellé. */
export function Optional({ feminine = false }: { feminine?: boolean }) {
  return <span className="font-normal text-muted">({feminine ? "facultative" : "facultatif"})</span>;
}

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: "ok" | "accent" | "neutral";
  children: ReactNode;
}) {
  const tones = {
    ok: "bg-ok-soft text-ok",
    accent: "bg-accent-soft text-accent-fg",
    neutral: "bg-soft text-muted",
  };
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}

/** Pastille ronde avec l'initiale d'un participant. */
export function Initial({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="mr-2 inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent-fg"
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

/** Message d'erreur ou de succès (rien si vide). */
export function FormMessage({
  tone = "error",
  children,
}: {
  tone?: "error" | "success";
  children: ReactNode;
}) {
  if (!children) return null;
  const error = tone === "error";
  return (
    <div
      role={error ? "alert" : "status"}
      className={`flex gap-2.5 rounded-xl px-3.5 py-3 text-sm leading-relaxed ${
        error ? "bg-accent-soft text-accent-fg" : "bg-ok-soft text-ok"
      }`}
    >
      {error ? <AlertIcon className="mt-0.5 shrink-0" /> : <CheckIcon className="mt-0.5 shrink-0" />}
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Bouton d'envoi avec indicateur de chargement. */
export function SubmitButton({
  pending,
  pendingLabel = "Patientez…",
  className = buttonPrimaryBlock,
  disabled,
  children,
}: {
  pending: boolean;
  pendingLabel?: string;
  className?: string;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button type="submit" disabled={pending || disabled} aria-busy={pending} className={className}>
      {pending && <SpinnerIcon size={16} />}
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Fallback des pages rendues à la requête. */
export function Loading() {
  return (
    <p className="flex flex-1 items-center justify-center gap-2 p-10 text-muted">
      <Whisper /> On mélange les papiers…
    </p>
  );
}
