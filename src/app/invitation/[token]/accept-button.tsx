"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/ui";
import { acceptEmailInviteAction } from "@/app/groupes/actions";

export function AcceptButton({ token }: { token: string }) {
  const [state, accept, pending] = useActionState(() => acceptEmailInviteAction(token), undefined);
  return (
    <form action={accept} className="flex w-full flex-col gap-3 text-left">
      <FormMessage>{state?.error}</FormMessage>
      <SubmitButton pending={pending} pendingLabel="Inscription…">
        Rejoindre le groupe
      </SubmitButton>
    </form>
  );
}
