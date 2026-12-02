import type { Metadata } from "next";
import { Suspense } from "react";
import { SignOutButton } from "@/components/sign-out-button";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Mes groupes · Secret Santa" };

export default function GroupsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <Suspense fallback={<p className="text-zinc-500">Chargement…</p>}>
        <Groups />
      </Suspense>
    </main>
  );
}

async function Groups() {
  const user = await requireUser("/groupes");
  return (
    <>
      <header className="mb-8 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm text-zinc-500">Bonjour {user.name}</p>
          <h1 className="text-3xl font-semibold tracking-tight">Mes groupes</h1>
        </div>
        <SignOutButton />
      </header>
      <p className="rounded-xl border border-dashed border-black/15 p-8 text-center text-zinc-600 dark:border-white/20 dark:text-zinc-400">
        Vous ne participez encore à aucun Secret Santa.
      </p>
    </>
  );
}
