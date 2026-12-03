import { ImageResponse } from "next/og";
import { formatBudget, formatDate } from "@/lib/format";
import { getSanta } from "@/lib/santa";

export const alt = "Invitation à rejoindre un groupe Chut.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Aperçu du lien partagé (WhatsApp, iMessage…) : l'invitation sur fond nuit. */
export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let title = "Rejoignez un groupe Chut.";
  let details = "";
  try {
    const invite = await getSanta().previewInvite(token);
    title = `${invite.organizerName} vous glisse un mot : rejoignez « ${invite.name} ».`;
    const date = formatDate(invite.exchangeDate);
    details = [date && date.replace(/^\w+ /, "").replace(/ \d{4}$/, ""), formatBudget(invite.budgetCents)]
      .filter(Boolean)
      .join(" · ");
  } catch {
    // Lien invalide : on garde l'aperçu générique.
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#18181b",
          color: "#fafafa",
          padding: 72,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width="64" height="64" viewBox="0 0 24 24">
            <path
              d="M4 3.5h16a2.5 2.5 0 0 1 2.5 2.5v9a2.5 2.5 0 0 1-2.5 2.5h-9l-5 4.5v-4.5H4A2.5 2.5 0 0 1 1.5 15V6A2.5 2.5 0 0 1 4 3.5Z"
              fill="#ef4444"
            />
            <circle cx="7.5" cy="10.5" r="1.5" fill="#18181b" />
            <circle cx="12" cy="10.5" r="1.5" fill="#18181b" />
            <circle cx="16.5" cy="10.5" r="1.5" fill="#18181b" />
          </svg>
          <span style={{ fontSize: 44, fontWeight: 900 }}>Chut.</span>
        </div>
        <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.15, display: "flex" }}>{title}</div>
        <div style={{ fontSize: 30, color: "#a1a1aa", display: "flex" }}>{details || " "}</div>
      </div>
    ),
    size,
  );
}
