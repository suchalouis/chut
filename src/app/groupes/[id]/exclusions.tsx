"use client";

import { useActionState, useTransition } from "react";
import { TrashIcon } from "@/components/icons";
import {
  buttonSecondary,
  card,
  fieldLabel,
  FormMessage,
  iconButton,
  input,
  SubmitButton,
} from "@/components/ui";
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

/** Regroupe A→B et B→A en une seule ligne « dans les deux sens ». */
function pairUp(exclusions: Exclusion[]) {
  const key = (giver: string, excluded: string) => `${giver}>${excluded}`;
  const all = new Set(exclusions.map((e) => key(e.giverUserId, e.excludedUserId)));
  const seen = new Set<string>();
  const rows: { exclusion: Exclusion; reciprocal: boolean }[] = [];
  for (const e of exclusions) {
    if (seen.has(key(e.giverUserId, e.excludedUserId))) continue;
    const reverse = key(e.excludedUserId, e.giverUserId);
    const reciprocal = all.has(reverse);
    seen.add(key(e.giverUserId, e.excludedUserId));
    if (reciprocal) seen.add(reverse);
    rows.push({ exclusion: e, reciprocal });
  }
  return rows;
}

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

  function remove(e: Exclusion, reciprocal: boolean) {
    startRemoving(async () => {
      await removeExclusionAction(groupId, e.giverUserId, e.excludedUserId);
      if (reciprocal) await removeExclusionAction(groupId, e.excludedUserId, e.giverUserId);
    });
  }

  return (
    <section className={`${card} flex flex-col gap-4`}>
      <div className="flex flex-col gap-1">
        <h2 className="text-[19px] font-bold">Exclusions</h2>
        <p className="text-sm text-muted">
          Par exemple, pour éviter qu&apos;un couple ne se tire au sort.
        </p>
      </div>

      {participants.length < 2 ? (
        <p className="text-sm text-muted">
          Les exclusions seront disponibles quand au moins deux personnes auront rejoint le groupe.
        </p>
      ) : (
        <form action={add} className="flex flex-col gap-4">
          <FormMessage>{state?.error}</FormMessage>
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-[1_1_160px] flex-col gap-1.5">
              <label htmlFor="exclusion-giver" className={fieldLabel}>
                Cette personne…
              </label>
              <select id="exclusion-giver" name="giver" required className={input}>
                {participants.map((p) => (
                  <option key={p.userId} value={p.userId}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-[1_1_160px] flex-col gap-1.5">
              <label htmlFor="exclusion-excluded" className={fieldLabel}>
                … ne tirera pas…
              </label>
              <select
                id="exclusion-excluded"
                name="excluded"
                required
                defaultValue={participants[1].userId}
                className={input}
              >
                {participants.map((p) => (
                  <option key={p.userId} value={p.userId}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5">
              <input name="reciprocal" type="checkbox" defaultChecked className="size-5 accent-accent" />
              Dans les deux sens
            </label>
            <SubmitButton pending={adding} pendingLabel="Ajout…" className={buttonSecondary}>
              Ajouter l&apos;exclusion
            </SubmitButton>
          </div>
        </form>
      )}

      {exclusions.length > 0 && (
        <ul className="flex flex-col gap-2">
          {pairUp(exclusions).map(({ exclusion: e, reciprocal }) => (
            <li
              key={`${e.giverUserId}>${e.excludedUserId}`}
              className="flex items-center justify-between gap-2 rounded-xl bg-soft py-1 pr-1 pl-3.5"
            >
              {reciprocal ? (
                <span>
                  <strong>{e.giverName}</strong> ⇄ <strong>{e.excludedName}</strong>{" "}
                  <span className="text-[13px] text-muted">· dans les deux sens</span>
                </span>
              ) : (
                <span>
                  <strong>{e.giverName}</strong> ne tirera pas <strong>{e.excludedName}</strong>
                </span>
              )}
              <button
                type="button"
                disabled={removing}
                onClick={() => remove(e, reciprocal)}
                aria-label={`Supprimer l'exclusion ${e.giverName} et ${e.excludedName}`}
                className={iconButton}
              >
                <TrashIcon />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
