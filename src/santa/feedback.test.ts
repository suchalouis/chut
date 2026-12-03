import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { feedback, users } from "@/db/schema";
import { createTestDb, type TestDb } from "@/db/test-db";
import { createSecretSanta, SantaError, type SecretSanta } from ".";

describe("avis", () => {
  let db: TestDb;
  let close: () => Promise<void>;
  let santa: SecretSanta;
  let alice: string;

  beforeEach(async () => {
    ({ db, close } = await createTestDb());
    santa = createSecretSanta({ db });
    [{ id: alice }] = await db
      .insert(users)
      .values({ name: "Alice", email: "alice@example.test" })
      .returning();
  });
  afterEach(() => close());

  it("enregistre l'avis d'une personne connectée", async () => {
    await santa.sendFeedback(alice, {
      kind: "bug",
      message: "  Le bouton ne répond pas  ",
      page: "/groupes",
      contactOk: true,
    });
    const [row] = await db.select().from(feedback);
    expect(row).toMatchObject({
      kind: "bug",
      message: "Le bouton ne répond pas",
      page: "/groupes",
      userId: alice,
      contactOk: true,
    });
  });

  it("accepte un visiteur anonyme, sans recontact possible", async () => {
    await santa.sendFeedback(null, { kind: "idee", message: "Super", contactOk: true });
    const [row] = await db.select().from(feedback);
    expect(row).toMatchObject({ userId: null, contactOk: false, page: null });
  });

  it("refuse un message vide, trop long ou un type inconnu", async () => {
    for (const input of [
      { kind: "idee", message: "   " },
      { kind: "idee", message: "x".repeat(2001) },
      { kind: "spam", message: "Bonjour" },
    ]) {
      await expect(santa.sendFeedback(alice, input)).rejects.toBeInstanceOf(SantaError);
    }
    expect(await db.select().from(feedback)).toHaveLength(0);
  });

  it("ignore une page qui n'est pas un chemin interne", async () => {
    await santa.sendFeedback(null, { kind: "autre", message: "Hello", page: "https://evil.test" });
    const [row] = await db.select().from(feedback);
    expect(row.page).toBeNull();
  });

  it("garde l'avis, anonymisé, si le compte est supprimé", async () => {
    await santa.sendFeedback(alice, { kind: "idee", message: "Merci" });
    await db.delete(users);
    const [row] = await db.select().from(feedback);
    expect(row.userId).toBeNull();
  });
});
