/** « 2026-12-24 » → « jeudi 24 décembre 2026 ». */
export function formatDate(isoDate: string | null): string | null {
  if (!isoDate) return null;
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

/** 2550 → « 25,50 € » ; 3000 → « 30 € ». */
export function formatBudget(cents: number | null): string | null {
  if (cents === null) return null;
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

/** « 2026-12-26 » → « samedi 26 décembre » (sans l'année). */
export function formatDay(isoDate: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}
