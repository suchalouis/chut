const input =
  "mt-1 block w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/20 dark:border-white/20";

/** Champs nom, date et budget, partagés par la création et la modification. */
export function GroupFields({
  defaults,
}: {
  defaults?: { name: string; exchangeDate: string | null; budgetCents: number | null };
}) {
  const budget =
    defaults?.budgetCents != null ? String(defaults.budgetCents / 100).replace(".", ",") : "";
  return (
    <>
      <label className="block">
        <span className="text-sm font-medium">Nom du groupe</span>
        <input
          name="name"
          required
          maxLength={100}
          defaultValue={defaults?.name}
          placeholder="Noël en famille"
          className={input}
        />
      </label>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium">Date de l&apos;échange</span>
          <input
            name="exchangeDate"
            type="date"
            defaultValue={defaults?.exchangeDate ?? ""}
            className={input}
          />
          <span className="mt-1 block text-xs text-zinc-500">Facultatif</span>
        </label>
        <label className="block">
          <span className="text-sm font-medium">Budget indicatif (€)</span>
          <input
            name="budget"
            inputMode="decimal"
            defaultValue={budget}
            placeholder="30"
            className={input}
          />
          <span className="mt-1 block text-xs text-zinc-500">Facultatif</span>
        </label>
      </div>
    </>
  );
}
