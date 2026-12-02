import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppHeader, card } from "@/components/app-header";
import { StatusBadge } from "@/components/status-badge";
import { formatBudget, formatDate } from "@/lib/format";
import { getSanta } from "@/lib/santa";
import { requireUser } from "@/lib/session";
import { MIN_PARTICIPANTS, SantaError } from "@/santa";
import { DrawButton } from "./draw-button";
import { Exclusions } from "./exclusions";
import { EmailInvites } from "./email-invites";
import { InviteLink } from "./invite-link";
import { MyWishlist } from "./my-wishlist";
import { WishListView } from "@/components/wish-list-view";

export const metadata: Metadata = { title: "Groupe · Secret Santa" };

export default function GroupPage({ params }: PageProps<"/groupes/[id]">) {
  return (
    <Suspense fallback={<p className="p-10 text-center text-zinc-500">Chargement…</p>}>
      <Group params={params} />
    </Suspense>
  );
}

async function Group({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/groupes/${id}`);
  const santa = getSanta();

  let group;
  try {
    group = await santa.getGroup(user.id, id);
  } catch (error) {
    if (error instanceof SantaError) notFound();
    throw error;
  }
  const assignment =
    group.status === "drawn" && group.isMember ? await santa.getMyAssignment(user.id, id) : null;
  const [myWishes, recipientWishes] = group.isMember
    ? await Promise.all([santa.getMyWishlist(user.id, id), santa.getRecipientWishlist(user.id, id)])
    : [[], null];
  const canEdit = group.isOrganizer && group.status === "open";
  const pendingInvitations = canEdit ? await santa.listPendingInvitations(user.id, id) : [];

  const details = [
    formatDate(group.exchangeDate) && `Échange le ${formatDate(group.exchangeDate)}`,
    formatBudget(group.budgetCents) && `Budget : ${formatBudget(group.budgetCents)}`,
    `Organisé par ${group.isOrganizer ? "vous" : group.organizerName}`,
  ].filter(Boolean);

  return (
    <>
      <AppHeader userName={user.name} />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-10">
        <div>
          <Link href="/groupes" className="text-sm text-zinc-600 underline dark:text-zinc-400">
            ← Mes groupes
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight">{group.name}</h1>
            <StatusBadge status={group.status} />
          </div>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">{details.join(" · ")}</p>
        </div>

        {assignment && (
          <section className="rounded-2xl bg-red-700 p-6 text-white">
            <p className="text-sm opacity-90">Vous offrez un cadeau à</p>
            <p className="mt-1 text-3xl font-semibold">{assignment.displayName}</p>
            <p className="mt-2 text-sm opacity-90">Chut… c&apos;est un secret 🤫</p>
          </section>
        )}

        {assignment && recipientWishes && (
          <section className={card}>
            <h2 className="mb-3 text-lg font-semibold">
              Liste de souhaits de {assignment.displayName}
            </h2>
            <WishListView
              wishes={recipientWishes}
              emptyText={`${assignment.displayName} n'a pas encore ajouté d'idée. Revenez plus tard !`}
            />
          </section>
        )}

        {group.isMember && <MyWishlist groupId={group.id} wishes={myWishes} />}

        {group.status === "drawn" && !group.isMember && (
          <p className={card}>
            Le tirage a eu lieu. Chaque participant voit maintenant la personne qu&apos;il a tirée ;
            en tant qu&apos;organisateur non participant, vous ne connaissez pas les attributions.
          </p>
        )}

        {canEdit && group.inviteToken && (
          <InviteLink groupId={group.id} inviteToken={group.inviteToken} />
        )}

        {canEdit && <EmailInvites groupId={group.id} pending={pendingInvitations} />}

        <section className={card}>
          <h2 className="text-lg font-semibold">
            Participants ({group.participants.length})
          </h2>
          {group.participants.length === 0 ? (
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
              Personne n&apos;a encore rejoint le groupe.
            </p>
          ) : (
            <ul className="mt-3 flex flex-wrap gap-2">
              {group.participants.map((p) => (
                <li
                  key={p.userId}
                  className="rounded-full bg-black/5 px-3 py-1 text-sm dark:bg-white/10"
                >
                  {p.name}
                  {p.userId === user.id && " (vous)"}
                </li>
              ))}
            </ul>
          )}
        </section>

        {canEdit && (
          <Exclusions
            groupId={group.id}
            participants={group.participants}
            exclusions={group.exclusions}
          />
        )}

        {canEdit && (
          <DrawButton
            groupId={group.id}
            participantCount={group.participants.length}
            minParticipants={MIN_PARTICIPANTS}
          />
        )}

        {group.status === "open" && !group.isOrganizer && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Le tirage n&apos;a pas encore eu lieu. Revenez ici quand {group.organizerName} l&apos;aura
            lancé pour découvrir à qui vous offrez un cadeau.
          </p>
        )}
      </main>
    </>
  );
}
