export function StatusBadge({ status }: { status: "open" | "drawn" }) {
  return status === "drawn" ? (
    <span className="shrink-0 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800 dark:bg-green-950 dark:text-green-200">
      Tiré au sort
    </span>
  ) : (
    <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-200">
      Inscriptions ouvertes
    </span>
  );
}
