import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { buttonPrimary, buttonSecondary } from "@/components/app-header";
import { AuthCard, FormMessage } from "@/components/auth-ui";
import { formatBudget, formatDate } from "@/lib/format";
import { getSanta } from "@/lib/santa";
import { getOptionalUser } from "@/lib/session";
import { SantaError } from "@/santa";
import { AcceptButton } from "./accept-button";

export const metadata: Metadata = { title: "Invitation · Secret Santa" };

export default function EmailInvitationPage({ params }: PageProps<"/invitation/[token]">) {
  return (
    <Suspense fallback={<p className="p-10 text-center text-zinc-500">Chargement…</p>}>
      <EmailInvitation params={params} />
    </Suspense>
  );
}

async function EmailInvitation({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  // La validité dépend de l'heure (expiration) : rendu à chaque requête.
  await connection();
  const santa = getSanta();

  let invite;
  try {
    invite = await santa.previewEmailInvite(token);
  } catch (error) {
    if (!(error instanceof SantaError)) throw error;
    return (
      <AuthCard
        title="Invitation invalide"
        footer={
          <Link href="/groupes" className="font-medium underline">
            Voir mes groupes
          </Link>
        }
      >
        <FormMessage>
          Cette invitation a expiré, a été annulée ou a déjà été utilisée. Demandez-en une
          nouvelle à l&apos;organisateur.
        </FormMessage>
      </AuthCard>
    );
  }

  const user = await getOptionalUser();
  const here = `/invitation/${token}`;
  const details = [
    formatDate(invite.exchangeDate) && `Échange le ${formatDate(invite.exchangeDate)}`,
    formatBudget(invite.budgetCents) && `Budget : ${formatBudget(invite.budgetCents)}`,
  ].filter(Boolean);
  const otherAccount = user && user.email.toLowerCase() !== invite.email;

  return (
    <AuthCard title={invite.name}>
      <p className="text-zinc-700 dark:text-zinc-300">
        <strong>{invite.organizerName}</strong> vous invite à participer à ce Secret Santa.
      </p>
      {details.length > 0 && (
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{details.join(" · ")}</p>
      )}

      <div className="mt-6 space-y-3">
        {invite.status === "drawn" ? (
          <FormMessage>
            Le tirage a déjà eu lieu : il n&apos;est plus possible de rejoindre ce groupe.
          </FormMessage>
        ) : user ? (
          <>
            {otherAccount && (
              <p className="text-sm text-amber-700 dark:text-amber-400">
                Cette invitation a été envoyée à {invite.email}, mais vous êtes connecté en tant
                que {user.email}.
              </p>
            )}
            <AcceptButton token={token} userName={user.name} />
          </>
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
