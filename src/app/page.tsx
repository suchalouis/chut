import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">🎁 Secret Santa</h1>
      <p className="max-w-md text-lg text-zinc-600 dark:text-zinc-400">
        Organisez vos échanges de cadeaux : invitez vos proches, définissez les
        exclusions et laissez le tirage au sort garder le secret.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          href="/inscription"
          className="rounded-lg bg-red-700 px-5 py-2.5 font-medium text-white hover:bg-red-800"
        >
          Créer un compte
        </Link>
        <Link
          href="/connexion"
          className="rounded-lg border border-black/15 px-5 py-2.5 font-medium hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10"
        >
          Se connecter
        </Link>
      </div>
    </main>
  );
}
