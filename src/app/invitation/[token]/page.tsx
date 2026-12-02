import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { InviteLayout, InviteProblem, InviteSummary, SignInChoices } from "@/components/invite-card";
import { Loading } from "@/components/ui";
import { getSanta } from "@/lib/santa";
import { getOptionalUser } from "@/lib/session";
import { SantaError } from "@/santa";
import { AcceptButton } from "./accept-button";

export const metadata: Metadata = { title: "Invitation · Secret Santa" };

export default function EmailInvitationPage({ params }: PageProps<"/invitation/[token]">) {
  return (
    <Suspense fallback={<Loading />}>
      <EmailInvitation params={params} />
    </Suspense>
  );
}

async function EmailInvitation({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  // La validité dépend de l'heure (expiration) : rendu à chaque requête.
  await connection();
  const santa = getSanta();
  const user = await getOptionalUser();
  const fallback = user ? { href: "/groupes", label: "Mes groupes" } : { href: "/", label: "Accueil" };

  let invite;
  try {
    invite = await santa.previewEmailInvite(token);
  } catch (error) {
    if (!(error instanceof SantaError)) throw error;
    return (
      <InviteLayout userName={user?.name}>
        <InviteProblem
          kind="invalid"
          text="Cette invitation a expiré, a été annulée ou a déjà été utilisée. Demandez-en une nouvelle à l'organisateur."
          action={fallback}
        />
      </InviteLayout>
    );
  }

  const otherAccount = user && user.email.toLowerCase() !== invite.email;

  return (
    <InviteLayout userName={user?.name}>
      {invite.status === "drawn" ? (
        <InviteProblem
          kind="drawn"
          text={`Le groupe « ${invite.name} » est verrouillé : il n'est plus possible de le rejoindre.`}
          action={fallback}
        />
      ) : (
        <>
          <InviteSummary
            organizerName={invite.organizerName}
            groupName={invite.name}
            exchangeDate={invite.exchangeDate}
            budgetCents={invite.budgetCents}
          />
          {user ? (
            <>
              {otherAccount && (
                <p className="text-sm leading-normal text-muted">
                  Cette invitation a été envoyée à <strong>{invite.email}</strong>, mais vous êtes
                  connecté en tant que <strong>{user.email}</strong>.
                </p>
              )}
              <AcceptButton token={token} />
            </>
          ) : (
            <SignInChoices here={`/invitation/${token}`} />
          )}
        </>
      )}
    </InviteLayout>
  );
}
