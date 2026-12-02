import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { users } from "@/db/schema";
import { createTestDb, type TestDb } from "@/db/test-db";
import { createSecretSanta, SantaError, type SantaErrorCode, type SecretSanta } from ".";

async function expectSantaError(promise: Promise<unknown>, code: SantaErrorCode) {
  await expect(promise).rejects.toSatisfy((e) => e instanceof SantaError && e.code === code);
}

describe("listes de souhaits", () => {
  let db: TestDb;
  let close: () => Promise<void>;
  let santa: SecretSanta;
  let alice: string, bob: string, carol: string, outsider: string;
  let groupId: string;

  beforeEach(async () => {
    ({ db, close } = await createTestDb());
    santa = createSecretSanta({ db });
    const rows = await db
      .insert(users)
      .values(
        ["Alice", "Bob", "Carol", "Xavier"].map((name) => ({
          name,
          email: `${name.toLowerCase()}@example.test`,
        })),
      )
      .returning();
    [alice, bob, carol, outsider] = rows.map((r) => r.id);
    const group = await santa.createGroup(alice, { name: "Noël", organizerParticipates: true });
    groupId = group.id;
    await santa.joinGroup(bob, group.inviteToken);
    await santa.joinGroup(carol, group.inviteToken);
  });
  afterEach(() => close());

  const titles = async (userId: string) =>
    (await santa.getMyWishlist(userId, groupId)).map((w) => w.title);

  it("ajoute des idées dans l'ordre et nettoie les champs", async () => {
    await santa.addWishlistItem(bob, groupId, { title: "  Un livre  ", note: "  " });
    await santa.addWishlistItem(bob, groupId, {
      title: "Une écharpe",
      url: "https://example.test/echarpe",
      note: "Plutôt rouge",
    });

    expect(await santa.getMyWishlist(bob, groupId)).toMatchObject([
      { title: "Un livre", url: null, note: null },
      { title: "Une écharpe", url: "https://example.test/echarpe", note: "Plutôt rouge" },
    ]);
  });

  it("refuse un titre vide et les liens non http(s)", async () => {
    await expectSantaError(
      santa.addWishlistItem(bob, groupId, { title: "  " }),
      "invalid_wishlist_item",
    );
    for (const url of ["javascript:alert(1)", "pas une url", "ftp://example.test"]) {
      await expectSantaError(
        santa.addWishlistItem(bob, groupId, { title: "Idée", url }),
        "invalid_wishlist_item",
      );
    }
  });

  it("modifie, réordonne et supprime ses idées", async () => {
    const a = await santa.addWishlistItem(bob, groupId, { title: "A" });
    const b = await santa.addWishlistItem(bob, groupId, { title: "B" });
    await santa.addWishlistItem(bob, groupId, { title: "C" });

    await santa.moveWishlistItem(bob, b.id, "up");
    expect(await titles(bob)).toEqual(["B", "A", "C"]);
    await santa.moveWishlistItem(bob, b.id, "up"); // déjà en tête : rien ne change
    await santa.moveWishlistItem(bob, a.id, "down");
    expect(await titles(bob)).toEqual(["B", "C", "A"]);

    await santa.updateWishlistItem(bob, a.id, { title: "A bis", note: "précision" });
    await santa.removeWishlistItem(bob, b.id);
    expect(await santa.getMyWishlist(bob, groupId)).toMatchObject([
      { title: "C" },
      { title: "A bis", note: "précision" },
    ]);
  });

  it("empêche de toucher aux idées des autres", async () => {
    const wish = await santa.addWishlistItem(bob, groupId, { title: "Secret" });
    await expectSantaError(santa.removeWishlistItem(carol, wish.id), "wishlist_item_not_found");
    await expectSantaError(
      santa.updateWishlistItem(carol, wish.id, { title: "Piraté" }),
      "wishlist_item_not_found",
    );
    await expectSantaError(santa.moveWishlistItem(carol, wish.id, "up"), "wishlist_item_not_found");
    expect(await titles(bob)).toEqual(["Secret"]);
  });

  it("réserve la liste aux membres du groupe", async () => {
    await expectSantaError(santa.getMyWishlist(outsider, groupId), "not_member");
    await expectSantaError(
      santa.addWishlistItem(outsider, groupId, { title: "Intrus" }),
      "not_member",
    );
    await expectSantaError(santa.getRecipientWishlist(outsider, groupId), "not_member");
  });

  it("montre seulement la liste de la personne tirée, une fois le tirage fait", async () => {
    const names = new Map([
      [alice, "Alice"],
      [bob, "Bob"],
      [carol, "Carol"],
    ]);
    for (const [user, name] of names) {
      await santa.addWishlistItem(user, groupId, { title: `Souhait de ${name}` });
    }
    expect(await santa.getRecipientWishlist(bob, groupId)).toBeNull();

    await santa.drawGroup(alice, groupId);

    for (const user of names.keys()) {
      const recipient = await santa.getMyAssignment(user, groupId);
      const wishes = await santa.getRecipientWishlist(user, groupId);
      expect(wishes?.map((w) => w.title)).toEqual([`Souhait de ${recipient!.displayName}`]);
    }
  });

  it("reste modifiable après le tirage", async () => {
    await santa.drawGroup(alice, groupId);
    await santa.addWishlistItem(bob, groupId, { title: "Ajout tardif" });
    expect(await titles(bob)).toEqual(["Ajout tardif"]);
  });
});
