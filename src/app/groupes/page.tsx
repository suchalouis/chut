import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { CalendarIcon, EuroIcon, GiftIcon, PlusIcon, UsersIcon } from "@/components/icons";
import { StatusBadge } from "@/components/status-badge";
import { Badge, buttonPrimary, Loading } from "@/components/ui";
import { formatBudget, formatDate } from "@/lib/format";
import { getSanta } from "@/lib/santa";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Mes groupes · Secret Santa" };

export default function GroupsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Groups />
    </Suspense>
  );
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

async function Groups() {
  const user = await requireUser("/groupes");
  const groups = await getSanta().listMyGroups(user.id);

  return (
    <>
      <AppHeader userName={user.name} />
      <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col gap-7 px-5 pt-10 pb-16">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-extrabold tracking-tight">Mes groupes</h1>
          <Link href="/groupes/nouveau" className={buttonPrimary}>
            <PlusIcon /> Créer un groupe
          </Link>
        </div>

        {groups.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-line bg-card px-6 py-14 text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-accent-soft text-accent-fg">
              <GiftIcon size={30} strokeWidth={1.8} />
            </span>
            <p className="max-w-[460px] leading-relaxed text-muted">
              Vous ne participez encore à aucun Secret Santa. Créez un groupe, ou ouvrez le lien
              d&apos;invitation qu&apos;un organisateur vous a envoyé.
            </p>
            <Link href="/groupes/nouveau" className={buttonPrimary}>
              Créer un groupe
            </Link>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
            {groups.map((group) => {
              const date = formatDate(group.exchangeDate);
              const budget = formatBudget(group.budgetCents);
              return (
                <li key={group.id}>
                  <Link
                    href={`/groupes/${group.id}`}
                    className="flex h-full flex-col gap-4 rounded-2xl border border-line bg-card p-[22px] text-fg transition-colors hover:border-accent"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <h2 className="text-lg leading-snug font-bold">{group.name}</h2>
                      <StatusBadge status={group.status} />
                    </div>
                    <div className="flex flex-col gap-2 text-sm text-muted">
                      <span className="flex items-center gap-2">
                        <CalendarIcon size={16} />
                        {date ? capitalize(date) : "Date non définie"}
                      </span>
                      <span className="flex items-center gap-2">
                        <EuroIcon size={16} />
                        {budget ? `Budget : ${budget}` : "Budget libre"}
                      </span>
                      <span className="flex items-center gap-2">
                        <UsersIcon size={16} />
                        {group.participantCount} participant
                        {group.participantCount > 1 ? "s" : ""}
                      </span>
                    </div>
                    {group.isOrganizer && (
                      <span className="self-start">
                        <Badge>Organisateur</Badge>
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
