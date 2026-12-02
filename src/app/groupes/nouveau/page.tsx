import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppHeader, card } from "@/components/app-header";
import { requireUser } from "@/lib/session";
import { NewGroupForm } from "./new-group-form";

export const metadata: Metadata = { title: "Nouveau groupe · Secret Santa" };

export default function NewGroupPage() {
  return (
    <Suspense fallback={<p className="p-10 text-center text-zinc-500">Chargement…</p>}>
      <NewGroup />
    </Suspense>
  );
}

async function NewGroup() {
  const user = await requireUser("/groupes/nouveau");
  return (
    <>
      <AppHeader userName={user.name} />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10">
        <Link href="/groupes" className="text-sm text-zinc-600 underline dark:text-zinc-400">
          ← Mes groupes
        </Link>
        <h1 className="mt-2 mb-6 text-3xl font-semibold tracking-tight">Nouveau groupe</h1>
        <div className={card}>
          <NewGroupForm />
        </div>
      </main>
    </>
  );
}
