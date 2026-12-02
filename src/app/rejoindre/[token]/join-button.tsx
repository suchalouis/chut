"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/ui";
import { joinGroupAction } from "@/app/groupes/actions";

export function JoinButton({ token }: { token: string }) {
  const [state, join, pending] = useActionState(() => joinGroupAction(token), undefined);
  return (
    <form action={join} className="flex w-full flex-col gap-3 text-left">
      <FormMessage>{state?.error}</FormMessage>
      <SubmitButton pending={pending} pendingLabel="Inscription…">
        Rejoindre le groupe
      </SubmitButton>
    </form>
  );
}
