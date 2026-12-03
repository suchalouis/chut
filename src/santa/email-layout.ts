/**
 * Gabarit des e-mails transactionnels (maquette « 10 · E-mails ») : une
 * colonne de 600 px, styles en ligne, police système et bouton plein. Produit
 * la version HTML et la version texte du même contenu.
 */
export interface EmailContent {
  /** Première ligne du texte brut (« Bonjour Alice, »), absente du HTML. */
  greeting: string;
  title: string;
  /** Encadré de rappel sous le titre du gabarit (ex. nom du groupe, date, budget). */
  summary?: { label: string; detail: string };
  paragraphs: string[];
  action: { label: string; url: string };
  note: string;
}

function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderEmail(content: EmailContent): { text: string; html: string } {
  const text = [
    content.greeting,
    "",
    ...(content.summary ? [`${content.summary.label} : ${content.summary.detail}`, ""] : []),
    ...content.paragraphs.flatMap((p) => [p, ""]),
    `${content.action.label} : ${content.action.url}`,
    "",
    content.note,
  ].join("\n");

  const e = escapeHtml;
  const url = e(content.action.url);
  const paragraphs = content.paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3f3f46">${e(p)}</p>`,
    )
    .join("");

  const summary = content.summary
    ? `<div style="margin:0 0 20px;padding:16px 18px;background:#fef2f2;border-radius:8px"><div style="font-size:12px;font-weight:bold;letter-spacing:.08em;text-transform:uppercase;color:#b91c1c">${e(content.summary.label)}</div><div style="margin-top:2px;font-size:15px;color:#3f3f46">${e(content.summary.detail)}</div></div>`
    : "";

  const html = `<!doctype html>
<html lang="fr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${e(content.title)}</title></head>
<body style="margin:0;padding:0;background:#e4e4e7">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e4e4e7;padding:32px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #d4d4d8;border-radius:8px;font-family:Arial,Helvetica,sans-serif;color:#18181b">
<tr><td style="padding:20px 28px;border-bottom:1px solid #e4e4e7">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="width:28px;height:22px;background:#b91c1c;border-radius:6px 6px 6px 2px;color:#ffffff;font-size:11px;line-height:22px;text-align:center;letter-spacing:1px;font-weight:bold">&#8226;&#8226;&#8226;</td>
<td style="padding-left:10px;font-weight:bold;font-size:18px">Chut.</td>
</tr></table>
</td></tr>
<tr><td style="padding:28px">
${summary}<h1 style="margin:0 0 16px;font-size:21px;line-height:1.35">${e(content.title)}</h1>
${paragraphs}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 16px"><tr>
<td style="background:#b91c1c;border-radius:8px"><a href="${url}" style="display:inline-block;padding:14px 24px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px">${e(content.action.label)}</a></td>
</tr></table>
<p style="margin:0;font-size:13px;line-height:1.6;color:#52525b">${e(content.note)}</p>
</td></tr>
<tr><td style="padding:16px 28px;background:#f4f4f5;border-radius:0 0 8px 8px;font-size:12px;line-height:1.6;color:#52525b">Le bouton ne fonctionne pas ? Copiez ce lien dans votre navigateur :<br><a href="${url}" style="color:#b91c1c;word-break:break-all">${url}</a></td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  return { text, html };
}
