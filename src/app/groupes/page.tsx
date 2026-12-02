import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppHeader, buttonPrimary, card } from "@/components/app-header";
import { StatusBadge } from "@/components/status-badge";
import { formatBudget, formatDate } from "@/lib/format";
import { getSanta } from "@/lib/santa";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Mes groupes · Secret Santa" };

export default function GroupsPage() {
  return (
    <Suspense fallback={<p className="p-10 text-center text-zinc-500">Chargement…</p>}>
      <Groups />
    </Suspense>
  );
}

async function Groups() {
  const user = await requireUser("/groupes");
  const groups = await getSanta().listMyGroups(user.id);

  return (
    <>
      <AppHeader userName={user.name} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-semibold tracking-tight">Mes groupes</h1>
          <Link href="/groupes/nouveau" className={buttonPrimary}>
            Créer un groupe
          </Link>
        </div>

        {groups.length === 0 ? (
          <p className="rounded-xl border border-dashed border-black/15 p-8 text-center text-zinc-600 dark:border-white/20 dark:text-zinc-400">
            Vous ne participez encore à aucun Secret Santa. Créez un groupe, ou ouvrez le lien
            d&apos;invitation qu&apos;un organisateur vous a envoyé.
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {groups.map((group) => (
              <li key={group.id}>
                <Link
                  href={`/groupes/${group.id}`}
                  className={`${card} block transition-colors hover:border-red-700/40`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-semibold">{group.name}</h2>
                    <StatusBadge status={group.status} />
                  </div>
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                    {[
                      `${group.participantCount} participant${group.participantCount > 1 ? "s" : ""}`,
                      formatDate(group.exchangeDate),
                      formatBudget(group.budgetCents),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {group.isOrganizer && (
                    <p className="mt-2 text-xs font-medium text-red-700 dark:text-red-400">
                      Vous organisez
                    </p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
