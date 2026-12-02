"use client";

import { useState, useTransition } from "react";
import { useConfirm } from "@/components/confirm-dialog";
import { buttonQuiet, FormMessage } from "@/components/ui";
import { leaveGroupAction } from "../actions";

export function LeaveGroup({ groupId, groupName }: { groupId: string; groupName: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [dialog, confirm] = useConfirm();

  async function leave() {
    const ok = await confirm({
      title: `Quitter « ${groupName} » ?`,
      text: "Votre liste de souhaits pour ce groupe sera supprimée. Vous pourrez revenir avec le lien d'invitation tant que le tirage n'a pas eu lieu.",
      confirmLabel: "Quitter le groupe",
    });
    if (!ok) return;
    startTransition(async () => {
      const result = await leaveGroupAction(groupId);
      setError(result?.error ?? null);
    });
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <FormMessage>{error}</FormMessage>
      <button type="button" onClick={leave} disabled={pending} className={`${buttonQuiet} text-sm underline`}>
        Quitter le groupe
      </button>
      {dialog}
    </div>
  );
}
