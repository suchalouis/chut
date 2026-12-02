import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { users } from "@/db/schema";
import { createTestDb, type TestDb } from "@/db/test-db";
import { createSecretSanta, SantaError, type SantaErrorCode, type SecretSanta } from ".";

async function expectSantaError(promise: Promise<unknown>, code: SantaErrorCode) {
  await expect(promise).rejects.toSatisfy((e) => e instanceof SantaError && e.code === code);
}

describe("gestion d'un groupe", () => {
  let db: TestDb;
  let close: () => Promise<void>;
  let santa: SecretSanta;
  let alice: string, bob: string, carol: string, dave: string;
  let groupId: string;

  beforeEach(async () => {
    ({ db, close } = await createTestDb());
    santa = createSecretSanta({ db });
    const rows = await db
      .insert(users)
      .values(
        ["Alice", "Bob", "Carol", "Dave"].map((name) => ({
          name,
          email: `${name.toLowerCase()}@example.test`,
        })),
      )
      .returning();
    [alice, bob, carol, dave] = rows.map((r) => r.id);
    const group = await santa.createGroup(alice, { name: "Noël", organizerParticipates: true });
    groupId = group.id;
    for (const id of [bob, carol, dave]) await santa.joinGroup(id, group.inviteToken);
  });
  afterEach(() => close());

  const names = async () => (await santa.getGroup(alice, groupId)).participants.map((p) => p.name);

  describe("modification", () => {
    it("met à jour le nom, la date et le budget, même après le tirage", async () => {
      await santa.drawGroup(alice, groupId);
      await santa.updateGroup(alice, groupId, {
        name: " Noël 2026 ",
        exchangeDate: "2026-12-25",
        budgetCents: 4000,
      });
      expect(await santa.getGroup(alice, groupId)).toMatchObject({
        name: "Noël 2026",
        exchangeDate: "2026-12-25",
        budgetCents: 4000,
        status: "drawn",
      });
    });

    it("permet d'effacer la date et le budget", async () => {
      await santa.updateGroup(alice, groupId, { name: "Noël", exchangeDate: "2026-12-24", budgetCents: 2000 });
      await santa.updateGroup(alice, groupId, { name: "Noël", exchangeDate: null, budgetCents: null });
      expect(await santa.getGroup(alice, groupId)).toMatchObject({ exchangeDate: null, budgetCents: null });
    });

    it("valide les informations et réserve la modification à l'organisateur", async () => {
      await expectSantaError(santa.updateGroup(alice, groupId, { name: "" }), "invalid_group");
      await expectSantaError(
        santa.updateGroup(alice, groupId, { name: "Noël", exchangeDate: "24/12/2026" }),
        "invalid_group",
      );
      await expectSantaError(santa.updateGroup(bob, groupId, { name: "Piraté" }), "not_organizer");
    });
  });

  describe("suppression", () => {
    it("supprime le groupe pour tout le monde", async () => {
      await santa.deleteGroup(alice, groupId);
      expect(await santa.listMyGroups(bob)).toEqual([]);
      await expectSantaError(santa.getGroup(alice, groupId), "group_not_found");
    });

    it("est réservée à l'organisateur", async () => {
      await expectSantaError(santa.deleteGroup(bob, groupId), "not_organizer");
    });
  });

  describe("retrait d'un participant", () => {
    it("retire le participant avec ses exclusions et sa liste de souhaits", async () => {
      await santa.addExclusion(alice, groupId, { giverUserId: bob, excludedUserId: carol, reciprocal: true });
      await santa.addWishlistItem(bob, groupId, { title: "Un livre" });

      await santa.removeParticipant(alice, groupId, bob);

      expect(await names()).toEqual(["Alice", "Carol", "Dave"]);
      expect((await santa.getGroup(alice, groupId)).exclusions).toEqual([]);
      await expectSantaError(santa.getMyWishlist(bob, groupId), "not_member");
      expect(await santa.listMyGroups(bob)).toEqual([]);
    });

    it("permet à la personne retirée de revenir avec le lien", async () => {
      const { inviteToken } = (await santa.getGroup(alice, groupId)) as { inviteToken: string };
      await santa.removeParticipant(alice, groupId, bob);
      await santa.joinGroup(bob, inviteToken);
      expect(await names()).toContain("Bob");
    });

    it("fait de l'organisateur qui se retire un simple organisateur", async () => {
      await santa.removeParticipant(alice, groupId, alice);
      const group = await santa.getGroup(alice, groupId);
      expect(group.isOrganizer).toBe(true);
      expect(group.isMember).toBe(false);
      expect(group.participants.map((p) => p.name)).toEqual(["Bob", "Carol", "Dave"]);
    });

    it("est réservé à l'organisateur, avant le tirage, pour un membre", async () => {
      await expectSantaError(santa.removeParticipant(bob, groupId, carol), "not_organizer");
      const [outsider] = await db.insert(users).values({ name: "X", email: "x@example.test" }).returning();
      await expectSantaError(santa.removeParticipant(alice, groupId, outsider.id), "not_member");
      await santa.drawGroup(alice, groupId);
      await expectSantaError(santa.removeParticipant(alice, groupId, carol), "group_locked");
    });
  });

  describe("quitter un groupe", () => {
    it("retire le participant qui le demande", async () => {
      await santa.leaveGroup(bob, groupId);
      expect(await names()).toEqual(["Alice", "Carol", "Dave"]);
    });

    it("est impossible après le tirage ou pour un non-membre", async () => {
      const [outsider] = await db.insert(users).values({ name: "X", email: "x@example.test" }).returning();
      await expectSantaError(santa.leaveGroup(outsider.id, groupId), "not_member");
      await santa.drawGroup(alice, groupId);
      await expectSantaError(santa.leaveGroup(bob, groupId), "group_locked");
    });
  });
});
