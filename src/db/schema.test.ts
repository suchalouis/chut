import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "./test-db";
import { assignments, groups, participations, users } from "./schema";

describe("schéma de base", () => {
  let db: TestDb;
  let close: () => Promise<void>;

  beforeEach(async () => {
    ({ db, close } = await createTestDb());
  });
  afterEach(() => close());

  async function seed() {
    const [alice, bob] = await db
      .insert(users)
      .values([
        { email: "alice@example.test", passwordHash: "x", displayName: "Alice" },
        { email: "bob@example.test", passwordHash: "x", displayName: "Bob" },
      ])
      .returning();
    const [group] = await db
      .insert(groups)
      .values({
        name: "Noël",
        organizerId: alice.id,
        organizerParticipates: true,
        inviteToken: "tok",
      })
      .returning();
    return { alice, bob, group };
  }

  it("applique les migrations et crée un groupe ouvert par défaut", async () => {
    const { group } = await seed();
    expect(group.status).toBe("open");
  });

  it("interdit qu'un utilisateur rejoigne deux fois le même groupe", async () => {
    const { alice, group } = await seed();
    await db.insert(participations).values({ groupId: group.id, userId: alice.id });
    await expect(
      db.insert(participations).values({ groupId: group.id, userId: alice.id }),
    ).rejects.toThrow();
  });

  it("interdit qu'un participant se tire lui-même", async () => {
    const { alice, group } = await seed();
    const [p] = await db
      .insert(participations)
      .values({ groupId: group.id, userId: alice.id })
      .returning();
    await expect(
      db.insert(assignments).values({ groupId: group.id, giverId: p.id, receiverId: p.id }),
    ).rejects.toThrow();
  });
});
