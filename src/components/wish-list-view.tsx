import type { Wish } from "@/santa/wishlist";
import { ExternalIcon } from "./icons";

/** Lien d'une idée : hôte et chemin lisibles, ouverture dans un nouvel onglet. */
export function WishLink({ url }: { url: string }) {
  let label = url;
  try {
    const parsed = new URL(url);
    label = `${parsed.host.replace(/^www\./, "")}${parsed.pathname === "/" ? "" : parsed.pathname}`;
  } catch {}
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="inline-flex min-h-7 max-w-full items-center gap-1.5 text-sm text-accent-fg hover:text-accent-h"
    >
      <span className="truncate">{label}</span>
      <ExternalIcon size={14} className="shrink-0" />
    </a>
  );
}

/** Liste de souhaits en lecture seule, numérotée (vue par la personne qui offre). */
export function WishListView({ wishes, emptyText }: { wishes: Wish[]; emptyText: string }) {
  if (wishes.length === 0) {
    return <p className="rounded-xl bg-soft p-5 text-center text-muted">{emptyText}</p>;
  }
  return (
    <ol className="flex flex-col gap-2.5">
      {wishes.map((wish, index) => (
        <li key={wish.id} className="flex gap-3.5 rounded-xl border border-line px-4 py-3.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-soft text-[13px] font-bold">
            {index + 1}
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <strong>{wish.title}</strong>
            {wish.url && <WishLink url={wish.url} />}
            {wish.note && <p className="text-sm whitespace-pre-line text-muted">{wish.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
