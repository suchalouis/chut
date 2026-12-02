import Link from "next/link";
import type { ReactNode } from "react";
import { AppHeader } from "@/components/app-header";
import { GiftIcon, LinkIcon, PlusIcon } from "@/components/icons";
import { buttonShape, primaryColors } from "@/components/ui";

const steps: { icon: ReactNode; title: string; text: string }[] = [
  {
    icon: <PlusIcon size={22} strokeWidth={2} />,
    title: "1. Créez un groupe",
    text: "Un nom, une date d'échange et un budget : c'est prêt.",
  },
  {
    icon: <LinkIcon size={22} />,
    title: "2. Invitez",
    text: "Partagez un lien ou envoyez des invitations par e-mail.",
  },
  {
    icon: <GiftIcon size={22} />,
    title: "3. Tirez au sort",
    text: "Chacun découvre en secret à qui il offre, et sa liste d'idées.",
  },
];

export default function Home() {
  return (
    <>
      <AppHeader />
      <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col gap-16 px-5 pt-16 pb-16 sm:pt-[72px]">
        <div className="flex flex-col items-center gap-6 text-center">
          <span className="rounded-full bg-accent-soft px-3 py-1.5 text-[13px] font-semibold text-accent-fg">
            Gratuit · sans publicité
          </span>
          <h1 className="max-w-[760px] text-4xl leading-[1.05] font-extrabold tracking-[-0.03em] sm:text-6xl">
            Le Secret Santa, sans bouts de papier
          </h1>
          <p className="max-w-[620px] text-lg leading-relaxed text-muted">
            Organisez vos échanges de cadeaux : invitez vos proches, définissez les exclusions et
            laissez le tirage faire le reste.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/inscription" className={`${buttonShape} min-h-12 px-6 ${primaryColors}`}>
              Créer un compte
            </Link>
            <Link href="/connexion" className={`${buttonShape} min-h-12 border border-line bg-card px-6 text-fg hover:bg-soft`}>
              Se connecter
            </Link>
          </div>
        </div>
        <ol className="grid gap-4 sm:grid-cols-3">
          {steps.map((step) => (
            <li
              key={step.title}
              className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-6"
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent-fg">
                {step.icon}
              </span>
              <strong className="text-[17px]">{step.title}</strong>
              <span className="leading-normal text-muted">{step.text}</span>
            </li>
          ))}
        </ol>
      </main>
    </>
  );
}
