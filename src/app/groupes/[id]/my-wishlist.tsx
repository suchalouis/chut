"use client";

import { useActionState, useState, useTransition } from "react";
import { useConfirm } from "@/components/confirm-dialog";
import { ChevronDownIcon, ChevronUpIcon, PencilIcon, TrashIcon } from "@/components/icons";
import {
  buttonLink,
  buttonSecondary,
  card,
  fieldLabel,
  FormMessage,
  iconButton,
  input,
  Optional,
  SubmitButton,
} from "@/components/ui";
import { WishLink } from "@/components/wish-list-view";
import type { Wish } from "@/santa/wishlist";
import {
  addWishAction,
  moveWishAction,
  removeWishAction,
  updateWishAction,
  type ActionState,
} from "../actions";

function WishFields({ wish, idPrefix }: { wish?: Wish; idPrefix: string }) {
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <div className="flex flex-[1_1_220px] flex-col gap-1.5">
          <label htmlFor={`${idPrefix}-title`} className={fieldLabel}>
            Titre
          </label>
          <input
            id={`${idPrefix}-title`}
            name="title"
            required
            maxLength={200}
            defaultValue={wish?.title}
            placeholder="Ex. Une écharpe en laine"
            className={input}
          />
        </div>
        <div className="flex flex-[1_1_220px] flex-col gap-1.5">
          <label htmlFor={`${idPrefix}-url`} className={fieldLabel}>
            Lien <Optional />
          </label>
          <input
            id={`${idPrefix}-url`}
            name="url"
            type="url"
            defaultValue={wish?.url ?? ""}
            placeholder="https://"
            className={input}
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${idPrefix}-note`} className={fieldLabel}>
          Précisions <Optional feminine />
        </label>
        <textarea
          id={`${idPrefix}-note`}
          name="note"
          rows={2}
          maxLength={1000}
          defaultValue={wish?.note ?? ""}
          placeholder="Taille, couleur, alternative…"
          className={`${input} py-2.5`}
        />
      </div>
    </>
  );
}

export function MyWishlist({ groupId, wishes }: { groupId: string; wishes: Wish[] }) {
  const [state, add, adding] = useActionState(addWishAction.bind(null, groupId), undefined);
  const [dialog, confirm] = useConfirm();

  return (
    <section className={`${card} flex flex-col gap-4`}>
      <div className="flex flex-col gap-1">
        <h2 className="text-[19px] font-bold">Ma liste de souhaits</h2>
        <p className="text-sm text-muted">
          Seule la personne qui vous a tiré au sort pourra la consulter.
        </p>
      </div>

      {wishes.length > 0 && (
        <ol className="flex flex-col gap-2.5">
          {wishes.map((wish, index) => (
            <WishRow
              key={wish.id}
              groupId={groupId}
              wish={wish}
              isFirst={index === 0}
              isLast={index === wishes.length - 1}
              confirm={confirm}
            />
          ))}
        </ol>
      )}

      <form action={add} className="flex flex-col gap-3 border-t border-line pt-4">
        <strong>Ajouter une idée</strong>
        <FormMessage>{state?.error}</FormMessage>
        <WishFields idPrefix="new-wish" />
        <SubmitButton
          pending={adding}
          pendingLabel="Ajout…"
          className={`${buttonSecondary} self-start`}
        >
          Ajouter l&apos;idée
        </SubmitButton>
      </form>
      {dialog}
    </section>
  );
}

function WishRow({
  groupId,
  wish,
  isFirst,
  isLast,
  confirm,
}: {
  groupId: string;
  wish: Wish;
  isFirst: boolean;
  isLast: boolean;
  confirm: ReturnType<typeof useConfirm>[1];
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
      <li className="rounded-xl border border-line p-4">
        <form action={save} className="flex flex-col gap-3">
          <FormMessage>{state?.error}</FormMessage>
          <WishFields wish={wish} idPrefix={`wish-${wish.id}`} />
          <div className="flex flex-wrap items-center gap-3">
            <SubmitButton pending={saving} pendingLabel="Enregistrement…" className={buttonSecondary}>
              Enregistrer
            </SubmitButton>
            <button type="button" onClick={() => setEditing(false)} className={buttonLink}>
              Annuler
            </button>
          </div>
        </form>
      </li>
    );
  }

  function move(direction: "up" | "down") {
    startTransition(async () => void (await moveWishAction(groupId, wish.id, direction)));
  }

  async function remove() {
    const ok = await confirm({
      title: "Supprimer cette idée ?",
      text: `« ${wish.title} » sera retirée de votre liste.`,
      confirmLabel: "Supprimer",
    });
    if (ok) startTransition(async () => void (await removeWishAction(groupId, wish.id)));
  }

  return (
    <li className="flex items-center gap-2 rounded-xl border border-line py-3 pr-2 pl-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <strong>{wish.title}</strong>
        {wish.url && <WishLink url={wish.url} />}
        {wish.note && <p className="text-[13px] whitespace-pre-line text-muted">{wish.note}</p>}
      </div>
      <div className="flex flex-wrap justify-end">
        <button
          type="button"
          aria-label="Monter"
          disabled={busy || isFirst}
          onClick={() => move("up")}
          className={iconButton}
        >
          <ChevronUpIcon />
        </button>
        <button
          type="button"
          aria-label="Descendre"
          disabled={busy || isLast}
          onClick={() => move("down")}
          className={iconButton}
        >
          <ChevronDownIcon />
        </button>
        <button
          type="button"
          aria-label={`Modifier « ${wish.title} »`}
          onClick={() => setEditing(true)}
          className={iconButton}
        >
          <PencilIcon />
        </button>
        <button
          type="button"
          aria-label={`Supprimer « ${wish.title} »`}
          disabled={busy}
          onClick={remove}
          className={iconButton}
        >
          <TrashIcon />
        </button>
      </div>
    </li>
  );
}
