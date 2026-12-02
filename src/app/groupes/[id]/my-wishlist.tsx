"use client";

import { useActionState, useState, useTransition } from "react";
import { buttonSecondary, card } from "@/components/app-header";
import { FormMessage } from "@/components/auth-ui";
import { WishLink } from "@/components/wish-list-view";
import type { Wish } from "@/santa/wishlist";
import {
  addWishAction,
  moveWishAction,
  removeWishAction,
  updateWishAction,
  type ActionState,
} from "../actions";

const input =
  "mt-1 block w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/20 dark:border-white/20";

function WishFields({ wish }: { wish?: Wish }) {
  return (
    <>
      <label className="block text-sm">
        <span className="font-medium">Idée</span>
        <input
          name="title"
          required
          maxLength={200}
          defaultValue={wish?.title}
          placeholder="Un livre de cuisine"
          className={input}
        />
      </label>
      <label className="block text-sm">
        <span className="font-medium">Lien</span>
        <input
          name="url"
          type="url"
          defaultValue={wish?.url ?? ""}
          placeholder="https://…"
          className={input}
        />
      </label>
      <label className="block text-sm">
        <span className="font-medium">Précisions</span>
        <textarea
          name="note"
          rows={2}
          maxLength={1000}
          defaultValue={wish?.note ?? ""}
          placeholder="Taille, couleur, à éviter…"
          className={input}
        />
      </label>
    </>
  );
}

export function MyWishlist({ groupId, wishes }: { groupId: string; wishes: Wish[] }) {
  const [state, add, adding] = useActionState(addWishAction.bind(null, groupId), undefined);

  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">Ma liste de souhaits</h2>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Seule la personne qui vous a tiré au sort pourra la consulter.
      </p>

      {wishes.length > 0 && (
        <ol className="mt-4 space-y-3">
          {wishes.map((wish, index) => (
            <WishRow
              key={wish.id}
              groupId={groupId}
              wish={wish}
              isFirst={index === 0}
              isLast={index === wishes.length - 1}
            />
          ))}
        </ol>
      )}

      <form action={add} className="mt-5 space-y-3 border-t border-black/10 pt-5 dark:border-white/10">
        <h3 className="text-sm font-semibold">Ajouter une idée</h3>
        <FormMessage>{state?.error}</FormMessage>
        <WishFields />
        <button type="submit" disabled={adding} className={`${buttonSecondary} text-sm`}>
          {adding ? "Ajout…" : "Ajouter"}
        </button>
      </form>
    </section>
  );
}

function WishRow({
  groupId,
  wish,
  isFirst,
  isLast,
}: {
  groupId: string;
  wish: Wish;
  isFirst: boolean;
  isLast: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [busy, startTransition] = useTransition();
  const [state, save, saving] = useActionState(
    async (prev: ActionState, form: FormData) => {
      const result = await updateWishAction(groupId, wish.id, prev, form);
      if (!result?.error) setEditing(false);
      return result;
    },
    undefined,
  );

  if (editing) {
    return (
      <li className="rounded-lg border border-black/10 p-4 dark:border-white/15">
        <form action={save} className="space-y-3">
          <FormMessage>{state?.error}</FormMessage>
          <WishFields wish={wish} />
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className={`${buttonSecondary} text-sm`}>
              Enregistrer
            </button>
            <button type="button" onClick={() => setEditing(false)} className="text-sm underline">
              Annuler
            </button>
          </div>
        </form>
      </li>
    );
  }

  const iconButton =
    "rounded px-2 py-1 text-sm hover:bg-black/5 disabled:opacity-30 dark:hover:bg-white/10";

  return (
    <li className="flex items-start gap-3 rounded-lg bg-black/5 px-4 py-3 dark:bg-white/5">
      <div className="min-w-0 flex-1">
        <p className="font-medium">{wish.title}</p>
        {wish.note && (
          <p className="mt-1 text-sm whitespace-pre-line text-zinc-600 dark:text-zinc-400">
            {wish.note}
          </p>
        )}
        {wish.url && (
          <div className="mt-1">
            <WishLink url={wish.url} />
          </div>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
        <button
          type="button"
          aria-label="Monter"
          disabled={busy || isFirst}
          onClick={() => startTransition(async () => void (await moveWishAction(groupId, wish.id, "up")))}
          className={iconButton}
        >
          ↑
        </button>
        <button
          type="button"
          aria-label="Descendre"
          disabled={busy || isLast}
          onClick={() => startTransition(async () => void (await moveWishAction(groupId, wish.id, "down")))}
          className={iconButton}
        >
          ↓
        </button>
        <button type="button" onClick={() => setEditing(true)} className={iconButton}>
          Modifier
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => startTransition(async () => void (await removeWishAction(groupId, wish.id)))}
          className={`${iconButton} text-red-700 dark:text-red-400`}
        >
          Supprimer
        </button>
      </div>
    </li>
  );
}
