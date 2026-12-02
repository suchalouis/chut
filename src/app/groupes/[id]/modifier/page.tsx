import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { BackLink, Loading } from "@/components/ui";
import { getSanta } from "@/lib/santa";
import { requireUser } from "@/lib/session";
import { SantaError } from "@/santa";
import { DeleteGroup, EditGroupForm } from "./edit-group-form";

export const metadata: Metadata = { title: "Modifier le groupe · Secret Santa" };

export default function EditGroupPage({ params }: PageProps<"/groupes/[id]/modifier">) {
  return (
    <Suspense fallback={<Loading />}>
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
      <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col gap-6 px-5 pt-7 pb-20">
        <BackLink href={`/groupes/${id}`}>{group.name}</BackLink>
        <h1 className="text-3xl font-extrabold tracking-tight">Modifier le groupe</h1>
        <EditGroupForm
          groupId={id}
          defaults={{
            name: group.name,
            exchangeDate: group.exchangeDate,
            budgetCents: group.budgetCents,
          }}
        />
        <DeleteGroup groupId={id} groupName={group.name} participantCount={group.participants.length} />
      </main>
    </>
  );
}
