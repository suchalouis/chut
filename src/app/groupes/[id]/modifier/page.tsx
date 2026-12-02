import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppHeader, card } from "@/components/app-header";
import { getSanta } from "@/lib/santa";
import { requireUser } from "@/lib/session";
import { SantaError } from "@/santa";
import { DeleteGroup, EditGroupForm } from "./edit-group-form";

export const metadata: Metadata = { title: "Modifier le groupe · Secret Santa" };

export default function EditGroupPage({ params }: PageProps<"/groupes/[id]/modifier">) {
  return (
    <Suspense fallback={<p className="p-10 text-center text-zinc-500">Chargement…</p>}>
      <EditGroup params={params} />
    </Suspense>
  );
}

async function EditGroup({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/groupes/${id}/modifier`);

  let group;
  try {
    group = await getSanta().getGroup(user.id, id);
  } catch (error) {
    if (error instanceof SantaError) notFound();
    throw error;
  }
  if (!group.isOrganizer) notFound();

  return (
    <>
      <AppHeader userName={user.name} />
      <main className="mx-auto w-full max-w-xl flex-1 space-y-6 px-4 py-10">
        <div>
          <Link href={`/groupes/${id}`} className="text-sm text-zinc-600 underline dark:text-zinc-400">
            ← {group.name}
          </Link>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Modifier le groupe</h1>
        </div>
        <div className={card}>
          <EditGroupForm
            groupId={id}
            defaults={{
              name: group.name,
              exchangeDate: group.exchangeDate,
              budgetCents: group.budgetCents,
            }}
          />
        </div>
        <DeleteGroup groupId={id} groupName={group.name} />
      </main>
    </>
  );
}
