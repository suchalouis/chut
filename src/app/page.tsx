import Link from "next/link";
import { APP_NAME, ChutLogo } from "@/components/logo";

const steps = [
  {
    title: "Créez un groupe",
    text: "Un nom, une date d'échange et un budget : c'est prêt.",
  },
  {
    title: "Invitez",
    text: "Glissez le lien à vos proches, ou envoyez les invitations par e-mail.",
  },
  {
    title: "Tirez au sort",
    text: "Chacun lève la barre et découvre à qui il offre. Les autres, non.",
  },
];

export default function Home() {
  return (
    <>
      <div className="bg-[#b91c1c] text-white">
        <header className="mx-auto flex min-h-16 w-full max-w-[1120px] items-center px-5">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2.5 text-xl font-black tracking-[-0.03em]"
          >
            <ChutLogo bubble="#fff" dots="#b91c1c" />
            {APP_NAME}
          </Link>
        </header>
        <section className="mx-auto flex w-full max-w-[1120px] flex-wrap items-end justify-between gap-10 px-5 pt-14 pb-20 sm:pb-[88px]">
          <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-5">
            <h1 className="flex items-center gap-[0.16em] text-[clamp(76px,11vw,136px)] leading-[0.9] font-black tracking-[-0.05em]">
              <ChutLogo size="0.78em" bubble="#fff" dots="#b91c1c" animated className="flex-none" />
              {APP_NAME}
            </h1>
            <p className="text-[clamp(22px,2.6vw,32px)] leading-tight font-bold tracking-[-0.01em]">
              Le secret, c&apos;est la moitié du cadeau.
            </p>
          </div>
          <div className="flex flex-[0_1_400px] flex-col gap-6">
            <p className="text-[17px] leading-relaxed opacity-95">
              Organisez vos échanges de cadeaux : invitez vos proches, définissez les exclusions et
              laissez le tirage faire le reste. Chut. garde le secret à votre place.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/inscription"
                className="inline-flex min-h-12 items-center rounded-xl bg-white px-6 font-bold text-[#b91c1c] hover:bg-[#fef2f2]"
              >
                Créer un compte
              </Link>
              <Link
                href="/connexion"
                className="inline-flex min-h-12 items-center rounded-xl border-[1.5px] border-white/70 px-6 font-semibold text-white hover:bg-white/10"
              >
                Se connecter
              </Link>
            </div>
          </div>
        </section>
      </div>
      <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col gap-6 px-5 pt-14 pb-16">
        <p className="text-[13px] font-bold tracking-[0.12em] text-accent-fg uppercase">
          En trois temps
        </p>
        <ol className="grid gap-4 sm:grid-cols-3">
          {steps.map((step, i) => (
            <li
              key={step.title}
              className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-6"
            >
              <span className="text-[40px] leading-none font-black tracking-[-0.04em] text-accent-fg">
                {i + 1}.
              </span>
              <strong className="text-lg">{step.title}</strong>
              <span className="leading-normal text-muted">{step.text}</span>
            </li>
          ))}
        </ol>
      </main>
    </>
  );
}
