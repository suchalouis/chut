import { Badge } from "./ui";

export function StatusBadge({ status }: { status: "open" | "drawn" }) {
  return status === "drawn" ? (
    <Badge tone="accent">Tirage effectué</Badge>
  ) : (
    <Badge tone="ok">Inscriptions ouvertes</Badge>
  );
}
