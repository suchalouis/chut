import Link from "next/link";
import type { ReactNode } from "react";
import { AppHeader } from "./app-header";
import { ChutLogo } from "./logo";
import { BrokenLinkIcon, CheckIcon, LockIcon } from "./icons";
import { buttonPrimaryBlock, buttonShape } from "./ui";
import { formatBudget, formatDate } from "@/lib/format";

/** Mise en page centrée des écrans « Rejoindre un groupe ». */
export function InviteLayout({ userName, children }: { userName?: string; children: ReactNode }) {
  return (
    <>
      <AppHeader userName={userName} />
      <main className="flex flex-1 items-start justify-center px-4 py-10 sm:py-14">
        <div className="flex w-full max-w-[460px] flex-col items-center gap-5 rounded-2xl border border-line bg-card px-7 py-9 text-center">
          {children}
        </div>
      </main>
    </>
  );
}

/** En-tête d'une invitation valide : organisateur, groupe, date et budget. */
export function InviteSummary({
  organizerName,
  groupName,
  exchangeDate,
  budgetCents,
}: {
  organizerName: string;
  groupName: string;
  exchangeDate: string | null;
  budgetCents: number | null;
}) {
  const date = formatDate(exchangeDate);
  const budget = formatBudget(budgetCents);
  return (
    <>
      <span className="flex size-16 items-center justify-center rounded-full bg-accent-soft">
        <ChutLogo size={34} dots="#ffffff" />
      </span>
      <h1 className="text-2xl leading-snug font-extrabold">
        {organizerName} vous invite à rejoindre « {groupName} »
      </h1>
      {(date || budget) && (
        <div className="flex flex-wrap justify-center gap-2">
          {date && (
            <span className="rounded-full bg-soft px-3 py-1.5 text-sm">
              {date.charAt(0).toUpperCase() + date.slice(1)}
            </span>
          )}
          {budget && <span className="rounded-full bg-soft px-3 py-1.5 text-sm">Budget : {budget}</span>}
        </div>
      )}
    </>
  );
}

/** Boutons pour un visiteur non connecté. */
export function SignInChoices({ here }: { here: string }) {
  const next = encodeURIComponent(here);
  return (
    <>
      <p className="leading-normal text-muted">
        Pour rejoindre ce groupe, créez un compte ou connectez-vous.
      </p>
      <div className="flex w-full flex-col gap-2.5">
        <Link href={`/inscription?suivant=${next}`} className={buttonPrimaryBlock}>
          Créer un compte
        </Link>
        <Link
          href={`/connexion?suivant=${next}`}
          className={`${buttonShape} min-h-12 w-full border border-line bg-card px-5 text-fg hover:bg-soft`}
        >
          Se connecter
        </Link>
      </div>
    </>
  );
}

const problems = {
  invalid: {
    icon: <BrokenLinkIcon size={30} />,
    title: "Ce lien n'est plus valide",
  },
  drawn: {
    icon: <LockIcon size={30} />,
    title: "Le tirage a déjà eu lieu",
  },
  member: {
    icon: <CheckIcon size={30} strokeWidth={2} />,
    title: "Vous faites déjà partie de ce groupe",
  },
};

/** Écran d'erreur ou d'information à la place de l'invitation. */
export function InviteProblem({
  kind,
  text,
  action,
}: {
  kind: keyof typeof problems;
  text: ReactNode;
  action: { href: string; label: string; primary?: boolean };
}) {
  const { icon, title } = problems[kind];
  return (
    <>
      <span className="flex size-16 items-center justify-center rounded-full bg-soft text-muted">
        {icon}
      </span>
      <h1 className="text-[22px] leading-snug font-extrabold">{title}</h1>
      <p className="leading-relaxed text-muted">{text}</p>
      <Link
        href={action.href}
        className={
          action.primary
            ? buttonPrimaryBlock
            : `${buttonShape} min-h-12 border border-line bg-card px-6 text-fg hover:bg-soft`
        }
      >
        {action.label}
      </Link>
    </>
  );
}
