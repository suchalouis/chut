import type { Wish } from "@/santa/wishlist";

/** Affiche le lien d'une idée en lecture seule (hôte seul, ouverture dans un nouvel onglet). */
export function WishLink({ url }: { url: string }) {
  let host = url;
  try {
    host = new URL(url).host.replace(/^www\./, "");
  } catch {}
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="text-sm text-red-700 underline break-all dark:text-red-400"
    >
      {host} ↗
    </a>
  );
}

export function WishListView({ wishes, emptyText }: { wishes: Wish[]; emptyText: string }) {
  if (wishes.length === 0) {
    return <p className="text-sm text-zinc-600 dark:text-zinc-400">{emptyText}</p>;
  }
  return (
    <ol className="space-y-3">
      {wishes.map((wish) => (
        <li key={wish.id} className="rounded-lg bg-black/5 px-4 py-3 dark:bg-white/5">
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
        </li>
      ))}
    </ol>
  );
}
