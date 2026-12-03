import { describe, expect, it } from "vitest";
import { renderEmail } from "./email-layout";

const content = {
  greeting: "Bonjour Alice,",
  title: "Le tirage de « <b>Noël</b> » a eu lieu !",
  paragraphs: ["Premier paragraphe & co."],
  action: { label: "Découvrir à qui j'offre", url: "https://santa.example.test/groupes/g1?a=1&b=2" },
  note: "Ce lien est valable 1 heure.",
};

describe("renderEmail", () => {
  it("produit un texte brut lisible avec le lien en clair", () => {
    const { text } = renderEmail(content);
    expect(text.split("\n")[0]).toBe("Bonjour Alice,");
    expect(text).toContain("Découvrir à qui j'offre : https://santa.example.test/groupes/g1?a=1&b=2");
    expect(text).toContain("Ce lien est valable 1 heure.");
  });

  it("échappe le contenu dans la version HTML", () => {
    const { html } = renderEmail(content);
    expect(html).not.toContain("<b>Noël</b>");
    expect(html).toContain("&lt;b&gt;Noël&lt;/b&gt;");
    expect(html).toContain('href="https://santa.example.test/groupes/g1?a=1&amp;b=2"');
    expect(html).toContain("Premier paragraphe &amp; co.");
  });

  it("ajoute l'encadré de rappel dans le texte et le HTML", () => {
    const { text, html } = renderEmail({
      ...content,
      summary: { label: "Noël <en famille>", detail: "Samedi 26 décembre 2026 · Budget : 30 €" },
    });
    expect(text).toContain("Noël <en famille> : Samedi 26 décembre 2026 · Budget : 30 €");
    expect(html).toContain("Noël &lt;en famille&gt;");
    expect(html).toContain("Budget : 30 €");
  });
});
