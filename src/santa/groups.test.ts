import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { users } from "@/db/schema";
import { createTestDb, type TestDb } from "@/db/test-db";
import { createSecretSanta, SantaError, type SantaErrorCode, type SecretSanta } from ".";

async function expectSantaError(promise: Promise<unknown>, code: SantaErrorCode) {
  await expect(promise).rejects.toSatisfy((e) => e instanceof SantaError && e.code === code);
}

describe("groupes", () => {
  let db: TestDb;
  let close: () => Promise<void>;
  let santa: SecretSanta;
  let alice: string, bob: string, carol: string, dave: string;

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
  });
  afterEach(() => close());

  describe("création", () => {
    it("crée un groupe avec ses informations et nettoie le nom", async () => {
      const group = await santa.createGroup(alice, {
        name: "  Noël en famille  ",
        exchangeDate: "2026-12-24",
        budgetCents: 3000,
        organizerParticipates: true,
      });
      const detail = await santa.getGroup(alice, group.id);
      expect(detail).toMatchObject({
        name: "Noël en famille",
        exchangeDate: "2026-12-24",
        budgetCents: 3000,
        status: "open",
        isOrganizer: true,
        organizerName: "Alice",
        participants: [{ userId: alice, name: "Alice" }],
      });
    });

    it("n'inscrit pas l'organisateur s'il ne participe pas", async () => {
      const group = await santa.createGroup(alice, { name: "Bureau", organizerParticipates: false });
      const detail = await santa.getGroup(alice, group.id);
      expect(detail.participants).toEqual([]);
      expect(detail.isMember).toBe(false);
    });

    it("refuse un nom vide ou un budget négatif", async () => {
      await expectSantaError(
        santa.createGroup(alice, { name: "   ", organizerParticipates: true }),
        "invalid_group",
      );
      await expectSantaError(
        santa.createGroup(alice, { name: "Noël", budgetCents: -1, organizerParticipates: true }),
        "invalid_group",
      );
    });
  });

  describe("liste de mes groupes", () => {
    it("contient les groupes organisés et rejoints, pas les autres", async () => {
      const organized = await santa.createGroup(alice, { name: "Orga", organizerParticipates: false });
      const joined = await santa.createGroup(bob, { name: "Rejoint", organizerParticipates: true });
      await santa.createGroup(carol, { name: "Étranger", organizerParticipates: true });
      await santa.joinGroup(alice, joined.inviteToken);

      const mine = await santa.listMyGroups(alice);
      expect(mine.map((g) => g.name).sort()).toEqual(["Orga", "Rejoint"]);
      expect(mine.find((g) => g.id === organized.id)).toMatchObject({
        isOrganizer: true,
        participantCount: 0,
      });
      expect(mine.find((g) => g.id === joined.id)).toMatchObject({
        isOrganizer: false,
        participantCount: 2,
      });
    });
  });

  describe("détail d'un groupe", () => {
    it("cache le lien d'invitation et les exclusions aux simples participants", async () => {
      const group = await santa.createGroup(alice, { name: "Noël", organizerParticipates: true });
      await santa.joinGroup(bob, group.inviteToken);
      await santa.joinGroup(carol, group.inviteToken);
      await santa.addExclusion(alice, group.id, { giverUserId: bob, excludedUserId: carol });

      const asOrganizer = await santa.getGroup(alice, group.id);
      expect(asOrganizer.inviteToken).toBe(group.inviteToken);
      expect(asOrganizer.exclusions).toEqual([
        { giverUserId: bob, giverName: "Bob", excludedUserId: carol, excludedName: "Carol" },
      ]);

      const asParticipant = await santa.getGroup(bob, group.id);
      expect(asParticipant.inviteToken).toBeNull();
      expect(asParticipant.exclusions).toEqual([]);
      expect(asParticipant.participants.map((p) => p.name)).toEqual(["Alice", "Bob", "Carol"]);
    });

    it("refuse l'accès aux non-membres", async () => {
      const group = await santa.createGroup(alice, { name: "Noël", organizerParticipates: true });
      await expectSantaError(santa.getGroup(dave, group.id), "not_member");
    });

    it("signale un groupe inexistant", async () => {
      await expectSantaError(santa.getGroup(alice, crypto.randomUUID()), "group_not_found");
    });
  });

  describe("invitation par lien", () => {
    it("présente le groupe avant de le rejoindre", async () => {
      const group = await santa.createGroup(alice, {
        name: "Noël",
        budgetCents: 2000,
        organizerParticipates: true,
      });
      expect(await santa.previewInvite(group.inviteToken)).toMatchObject({
        groupId: group.id,
        name: "Noël",
        organizerName: "Alice",
        budgetCents: 2000,
        status: "open",
      });
      await expectSantaError(santa.previewInvite("inconnu"), "invalid_invite");
    });

    it("invalide l'ancien lien quand l'organisateur le régénère", async () => {
      const group = await santa.createGroup(alice, { name: "Noël", organizerParticipates: true });
      const newToken = await santa.regenerateInviteToken(alice, group.id);

      expect(newToken).not.toBe(group.inviteToken);
      await expectSantaError(santa.joinGroup(bob, group.inviteToken), "invalid_invite");
      await santa.joinGroup(bob, newToken);
      await expectSantaError(santa.regenerateInviteToken(bob, group.id), "not_organizer");
    });
  });

  describe("exclusions", () => {
    it("supprime une exclusion dans un seul sens", async () => {
      const group = await santa.createGroup(alice, { name: "Noël", organizerParticipates: true });
      await santa.joinGroup(bob, group.inviteToken);
      await santa.addExclusion(alice, group.id, {
        giverUserId: alice,
        excludedUserId: bob,
        reciprocal: true,
      });

      await santa.removeExclusion(alice, group.id, { giverUserId: alice, excludedUserId: bob });

      const { exclusions } = await santa.getGroup(alice, group.id);
      expect(exclusions).toEqual([
        { giverUserId: bob, giverName: "Bob", excludedUserId: alice, excludedName: "Alice" },
      ]);
    });

    it("réserve la suppression à l'organisateur", async () => {
      const group = await santa.createGroup(alice, { name: "Noël", organizerParticipates: true });
      await santa.joinGroup(bob, group.inviteToken);
      await expectSantaError(
        santa.removeExclusion(bob, group.id, { giverUserId: alice, excludedUserId: bob }),
        "not_organizer",
      );
    });
  });
});
