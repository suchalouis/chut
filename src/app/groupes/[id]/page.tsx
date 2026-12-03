import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { CalendarIcon, ClockIcon, LockIcon, PencilIcon } from "@/components/icons";
import { StatusBadge } from "@/components/status-badge";
import { BackLink, card, Loading } from "@/components/ui";
import { WishListView } from "@/components/wish-list-view";
import { formatBudget, formatDay } from "@/lib/format";
import { getSanta } from "@/lib/santa";
import { requireUser } from "@/lib/session";
import { MIN_PARTICIPANTS, SantaError } from "@/santa";
import { DrawButton } from "./draw-button";
import { EmailInvites } from "./email-invites";
import { Exclusions } from "./exclusions";
import { InviteLink } from "./invite-link";
import { LeaveGroup } from "./leave-group";
import { MyWishlist } from "./my-wishlist";
import { Participants } from "./participants";
import { PartyPlanner } from "./party-planner";
import { RevealCard } from "./reveal-card";

export const metadata: Metadata = { title: "Groupe · Chut." };

export default function GroupPage({ params }: PageProps<"/groupes/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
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
  const drawn = group.status === "drawn";
  const assignment = drawn && group.isMember ? await santa.getMyAssignment(user.id, id) : null;
  const [myWishes, recipientWishes] = group.isMember
    ? await Promise.all([santa.getMyWishlist(user.id, id), santa.getRecipientWishlist(user.id, id)])
    : [[], null];
  const party = await santa.getAvailability(user.id, id);
  const canEdit = group.isOrganizer && !drawn;
  const pendingInvitations = canEdit ? await santa.listPendingInvitations(user.id, id) : [];

  const details = [
    formatBudget(group.budgetCents) && `Budget : ${formatBudget(group.budgetCents)}`,
    `Organisé par ${group.isOrganizer ? "vous" : group.organizerName}`,
  ].filter(Boolean);

  return (
    <>
      <AppHeader userName={user.name} />
      <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col gap-5 px-4 pt-7 pb-20">
        <div className="flex flex-col gap-2.5">
          <BackLink href="/groupes">Mes groupes</BackLink>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[32px] leading-tight font-extrabold tracking-tight">{group.name}</h1>
            <StatusBadge status={group.status} />
            {group.isOrganizer && (
              <Link
                href={`/groupes/${group.id}/modifier`}
                className="ml-auto inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent-fg hover:text-accent-h"
              >
                <PencilIcon size={16} />
                Modifier
              </Link>
            )}
          </div>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-muted">
            {group.exchangeDate && (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-[3px] font-semibold text-accent-fg">
                  <CalendarIcon size={14} />
                  Soirée le {formatDay(group.exchangeDate)}
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>{details.join(" · ")}</span>
          </p>
        </div>

        {assignment && (
          <RevealCard groupId={group.id} recipientName={assignment.displayName}>
            <section className={`${card} flex flex-col gap-4`}>
              <h2 className="text-[19px] font-bold">Liste de souhaits de {assignment.displayName}</h2>
              <WishListView
                wishes={recipientWishes ?? []}
                emptyText={`${assignment.displayName} n'a pas encore ajouté d'idée. Silence radio. Revenez plus tard !`}
              />
            </section>
          </RevealCard>
        )}

        {drawn && !group.isMember && (
          <div role="status" className={`${card} flex items-start gap-3.5`}>
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-soft text-muted">
              <LockIcon size={22} />
            </span>
            <p className="leading-relaxed">
              Le tirage a eu lieu. En tant qu&apos;organisateur non participant, vous ne connaissez
              pas les attributions.
            </p>
          </div>
        )}

        {!drawn && !group.isOrganizer && (
          <div
            role="status"
            className="flex items-start gap-3.5 rounded-2xl border border-dashed border-line bg-card px-5 py-[18px]"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-fg">
              <ClockIcon size={22} />
            </span>
            <p className="leading-relaxed">
              Le tirage n&apos;a pas encore eu lieu. Revenez ici quand {group.organizerName}{" "}
              l&apos;aura lancé : vous recevrez aussi un e-mail. D&apos;ici là, complétez votre
              liste de souhaits !
            </p>
          </div>
        )}

        {group.isMember && <MyWishlist groupId={group.id} wishes={myWishes} />}

        {canEdit && group.inviteToken && (
          <InviteLink groupId={group.id} inviteToken={group.inviteToken} />
        )}

        {canEdit && <EmailInvites groupId={group.id} pending={pendingInvitations} />}

        <Participants
          groupId={group.id}
          participants={group.participants}
          currentUserId={user.id}
          organizerId={group.organizerId}
          canRemove={canEdit}
        />

        <PartyPlanner
          groupId={group.id}
          groupName={group.name}
          party={party}
          memberCount={group.participants.length}
          isOrganizer={group.isOrganizer}
          isMember={group.isMember}
        />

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

        {!drawn && group.isMember && !group.isOrganizer && (
          <LeaveGroup groupId={group.id} groupName={group.name} />
        )}
      </main>
    </>
  );
}
