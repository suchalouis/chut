import type { Metadata } from "next";
import { Suspense } from "react";
import { InviteLayout, InviteProblem, InviteSummary, SignInChoices } from "@/components/invite-card";
import { Loading } from "@/components/ui";
import { getSanta } from "@/lib/santa";
import { getOptionalUser } from "@/lib/session";
import { SantaError } from "@/santa";
import { JoinButton } from "./join-button";

export const metadata: Metadata = { title: "Invitation · Secret Santa" };

export default function JoinPage({ params }: PageProps<"/rejoindre/[token]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Join params={params} />
    </Suspense>
  );
}

async function Join({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const santa = getSanta();
  const user = await getOptionalUser();

  let invite;
  try {
    invite = await santa.previewInvite(token);
  } catch (error) {
    if (!(error instanceof SantaError)) throw error;
    return (
      <InviteLayout userName={user?.name}>
        <InviteProblem
          kind="invalid"
          text="Il a peut-être été remplacé par l'organisateur. Demandez-lui un nouveau lien."
          action={user ? { href: "/groupes", label: "Mes groupes" } : { href: "/", label: "Accueil" }}
        />
      </InviteLayout>
    );
  }

  const alreadyMember =
    user !== null && (await santa.listMyGroups(user.id)).some((g) => g.id === invite.groupId);

  return (
    <InviteLayout userName={user?.name}>
      {alreadyMember ? (
        <InviteProblem
          kind="member"
          text="Pas besoin de le rejoindre une seconde fois."
          action={{ href: `/groupes/${invite.groupId}`, label: "Voir le groupe", primary: true }}
        />
      ) : invite.status === "drawn" ? (
        <InviteProblem
          kind="drawn"
          text={`Le groupe « ${invite.name} » est verrouillé : il n'est plus possible de le rejoindre.`}
          action={user ? { href: "/groupes", label: "Mes groupes" } : { href: "/", label: "Accueil" }}
        />
      ) : (
        <>
          <InviteSummary
            organizerName={invite.organizerName}
            groupName={invite.name}
            exchangeDate={invite.exchangeDate}
            budgetCents={invite.budgetCents}
          />
          {user ? <JoinButton token={token} /> : <SignInChoices here={`/rejoindre/${token}`} />}
        </>
      )}
    </InviteLayout>
  );
}
