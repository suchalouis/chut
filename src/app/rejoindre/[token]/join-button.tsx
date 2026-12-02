"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/auth-ui";
import { joinGroupAction } from "@/app/groupes/actions";

export function JoinButton({ token, userName }: { token: string; userName: string }) {
  const [state, join, pending] = useActionState(() => joinGroupAction(token), undefined);
  return (
    <form action={join} className="space-y-3">
      <FormMessage>{state?.error}</FormMessage>
      <SubmitButton pending={pending}>Rejoindre en tant que {userName}</SubmitButton>
    </form>
  );
}
