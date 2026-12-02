import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonPrimary, buttonSecondary } from "@/components/app-header";
import { AuthCard, FormMessage } from "@/components/auth-ui";
import { formatBudget, formatDate } from "@/lib/format";
import { getSanta } from "@/lib/santa";
import { getOptionalUser } from "@/lib/session";
import { SantaError } from "@/santa";
import { JoinButton } from "./join-button";

export const metadata: Metadata = { title: "Invitation · Secret Santa" };

export default function JoinPage({ params }: PageProps<"/rejoindre/[token]">) {
  return (
    <Suspense fallback={<p className="p-10 text-center text-zinc-500">Chargement…</p>}>
      <Join params={params} />
    </Suspense>
  );
}

async function Join({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const santa = getSanta();

  let invite;
  try {
    invite = await santa.previewInvite(token);
  } catch (error) {
    if (!(error instanceof SantaError)) throw error;
    return (
      <AuthCard title="Invitation invalide">
        <FormMessage>
          Ce lien d&apos;invitation n&apos;est pas valide. Demandez-en un nouveau à
          l&apos;organisateur.
        </FormMessage>
      </AuthCard>
    );
  }

  const user = await getOptionalUser();
  const alreadyMember =
    user !== null &&
    (await santa.listMyGroups(user.id)).some((g) => g.id === invite.groupId);
  const here = `/rejoindre/${token}`;
  const details = [
    formatDate(invite.exchangeDate) && `Échange le ${formatDate(invite.exchangeDate)}`,
    formatBudget(invite.budgetCents) && `Budget : ${formatBudget(invite.budgetCents)}`,
  ].filter(Boolean);

  return (
    <AuthCard title={invite.name}>
      <p className="text-zinc-700 dark:text-zinc-300">
        <strong>{invite.organizerName}</strong> vous invite à participer à ce Secret Santa.
      </p>
      {details.length > 0 && (
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{details.join(" · ")}</p>
      )}

      <div className="mt-6 space-y-3">
        {alreadyMember ? (
          <Link href={`/groupes/${invite.groupId}`} className={`${buttonPrimary} w-full`}>
            Vous faites partie du groupe : l&apos;ouvrir
          </Link>
        ) : invite.status === "drawn" ? (
          <FormMessage>
            Le tirage a déjà eu lieu : il n&apos;est plus possible de rejoindre ce groupe.
          </FormMessage>
        ) : user ? (
          <JoinButton token={token} userName={user.name} />
        ) : (
          <>
            <Link
              href={`/inscription?suivant=${encodeURIComponent(here)}`}
              className={`${buttonPrimary} w-full`}
            >
              Créer un compte pour participer
            </Link>
            <Link
              href={`/connexion?suivant=${encodeURIComponent(here)}`}
              className={`${buttonSecondary} w-full`}
            >
              J&apos;ai déjà un compte
            </Link>
          </>
        )}
      </div>
    </AuthCard>
  );
}
