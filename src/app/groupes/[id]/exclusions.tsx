"use client";

import { useActionState, useTransition } from "react";
import { buttonSecondary, card } from "@/components/app-header";
import { FormMessage } from "@/components/auth-ui";
import { addExclusionAction, removeExclusionAction } from "../actions";

interface Participant {
  userId: string;
  name: string;
}

interface Exclusion {
  giverUserId: string;
  giverName: string;
  excludedUserId: string;
  excludedName: string;
}

const select =
  "mt-1 block w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 dark:border-white/20 dark:bg-zinc-900";

export function Exclusions({
  groupId,
  participants,
  exclusions,
}: {
  groupId: string;
  participants: Participant[];
  exclusions: Exclusion[];
}) {
  const [state, add, adding] = useActionState(addExclusionAction.bind(null, groupId), undefined);
  const [removing, startRemoving] = useTransition();

  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">Exclusions</h2>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Empêchez certains tirages, par exemple entre conjoints.
      </p>

      {exclusions.length > 0 && (
        <ul className="mt-4 divide-y divide-black/10 dark:divide-white/10">
          {exclusions.map((e) => (
            <li
              key={`${e.giverUserId}>${e.excludedUserId}`}
              className="flex items-center justify-between gap-3 py-2 text-sm"
            >
              <span>
                <strong>{e.giverName}</strong> ne tirera pas <strong>{e.excludedName}</strong>
              </span>
              <button
                type="button"
                disabled={removing}
                onClick={() =>
                  startRemoving(async () => {
                    await removeExclusionAction(groupId, e.giverUserId, e.excludedUserId);
                  })
                }
                className="text-red-700 underline disabled:opacity-60 dark:text-red-400"
              >
                Supprimer
              </button>
            </li>
          ))}
        </ul>
      )}

      {participants.length < 2 ? (
        <p className="mt-4 text-sm text-zinc-500">
          Les exclusions seront disponibles quand au moins deux personnes auront rejoint le groupe.
        </p>
      ) : (
        <form action={add} className="mt-4 space-y-3">
          <FormMessage>{state?.error}</FormMessage>
          <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
            <label className="block text-sm">
              <span className="font-medium">Cette personne…</span>
              <select name="giver" required className={select}>
                {participants.map((p) => (
                  <option key={p.userId} value={p.userId}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <span className="pb-2 text-sm text-zinc-500">ne tirera pas</span>
            <label className="block text-sm">
              <span className="font-medium">…cette personne</span>
              <select name="excluded" required defaultValue={participants[1].userId} className={select}>
                {participants.map((p) => (
                  <option key={p.userId} value={p.userId}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input name="reciprocal" type="checkbox" defaultChecked className="size-4 accent-red-700" />
            Dans les deux sens
          </label>
          <button type="submit" disabled={adding} className={`${buttonSecondary} text-sm`}>
            Ajouter l&apos;exclusion
          </button>
        </form>
      )}
    </section>
  );
}
