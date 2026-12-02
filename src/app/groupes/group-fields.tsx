import { fieldLabel, input, Optional } from "@/components/ui";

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
      <div className="flex flex-col gap-1.5">
        <label htmlFor="group-name" className={fieldLabel}>
          Nom du groupe <span className="text-accent-fg">*</span>
        </label>
        <input
          id="group-name"
          name="name"
          required
          maxLength={100}
          defaultValue={defaults?.name}
          placeholder="Ex. Noël en famille"
          className={input}
        />
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="flex flex-[1_1_220px] flex-col gap-1.5">
          <label htmlFor="group-date" className={fieldLabel}>
            Date d&apos;échange <Optional feminine />
          </label>
          <input
            id="group-date"
            name="exchangeDate"
            type="date"
            defaultValue={defaults?.exchangeDate ?? ""}
            className={input}
          />
        </div>
        <div className="flex flex-[1_1_160px] flex-col gap-1.5">
          <label htmlFor="group-budget" className={fieldLabel}>
            Budget <Optional />
          </label>
          <div className="relative">
            <input
              id="group-budget"
              name="budget"
              inputMode="decimal"
              defaultValue={budget}
              placeholder="30"
              className={`${input} pr-10`}
            />
            <span aria-hidden="true" className="absolute top-1/2 right-3.5 -translate-y-1/2 text-muted">
              €
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
