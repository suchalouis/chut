"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/auth-ui";
import { acceptEmailInviteAction } from "@/app/groupes/actions";

export function AcceptButton({ token, userName }: { token: string; userName: string }) {
  const [state, accept, pending] = useActionState(() => acceptEmailInviteAction(token), undefined);
  return (
    <form action={accept} className="space-y-3">
      <FormMessage>{state?.error}</FormMessage>
      <SubmitButton pending={pending}>Rejoindre en tant que {userName}</SubmitButton>
    </form>
  );
}
