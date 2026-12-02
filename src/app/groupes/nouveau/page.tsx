import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { BackLink, Loading } from "@/components/ui";
import { requireUser } from "@/lib/session";
import { NewGroupForm } from "./new-group-form";

export const metadata: Metadata = { title: "Nouveau groupe · Secret Santa" };

export default function NewGroupPage() {
  return (
    <Suspense fallback={<Loading />}>
      <NewGroup />
    </Suspense>
  );
}

async function NewGroup() {
  const user = await requireUser("/groupes/nouveau");
  return (
    <>
      <AppHeader userName={user.name} />
      <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col gap-6 px-5 pt-10 pb-16">
        <BackLink href="/groupes">Mes groupes</BackLink>
        <h1 className="text-3xl font-extrabold tracking-tight">Créer un groupe</h1>
        <NewGroupForm />
      </main>
    </>
  );
}
