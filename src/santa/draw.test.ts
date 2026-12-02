import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { groups, users } from "@/db/schema";
import { createTestDb, type TestDb } from "@/db/test-db";
import { createSecretSanta, SantaError, type Random, type SantaErrorCode } from ".";

/** Générateur déterministe (mulberry32) pour des tirages reproductibles. */
function seeded(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

async function expectSantaError(promise: Promise<unknown>, code: SantaErrorCode) {
  await expect(promise).rejects.toSatisfy(
    (e) => e instanceof SantaError && e.code === code,
  );
}

describe("tirage au sort", () => {
  let db: TestDb;
  let close: () => Promise<void>;

  beforeEach(async () => {
    ({ db, close } = await createTestDb());
  });
  afterEach(() => close());

  let userCount = 0;
  async function createUsers(names: string[]) {
    const rows = await db
      .insert(users)
      .values(
        names.map((displayName) => ({
          email: `${displayName.toLowerCase()}-${++userCount}@example.test`,
          passwordHash: "x",
          displayName,
        })),
      )
      .returning();
    return rows.map((r) => r.id);
  }

  /** Crée un groupe dont le premier utilisateur est l'organisateur participant. */
  async function setupGroup(names: string[], seed = 1) {
    const santa = createSecretSanta({ db, random: seeded(seed) });
    const ids = await createUsers(names);
    const [organizer, ...others] = ids;
    const group = await santa.createGroup(organizer, {
      name: "Noël",
      organizerParticipates: true,
    });
    for (const id of others) await santa.joinGroup(id, group.inviteToken);
    return { santa, group, ids, organizer };
  }

  async function allAssignments(
    santa: ReturnType<typeof createSecretSanta>,
    groupId: string,
    ids: string[],
  ) {
    const result = new Map<string, string>();
    for (const id of ids) {
      const target = await santa.getMyAssignment(id, groupId);
      expect(target).not.toBeNull();
      result.set(id, target!.userId);
    }
    return result;
  }

  it("attribue à chacun exactement une personne, jamais soi-même", async () => {
    const { santa, group, ids, organizer } = await setupGroup(["A", "B", "C", "D", "E"]);
    await santa.drawGroup(organizer, group.id);

    const result = await allAssignments(santa, group.id, ids);
    for (const [giver, receiver] of result) expect(receiver).not.toBe(giver);
    expect(new Set(result.values())).toEqual(new Set(ids));
  });

  it("respecte les exclusions sur de nombreux tirages", async () => {
    for (let seed = 1; seed <= 25; seed++) {
      const { santa, group, ids, organizer } = await setupGroup(
        ["A", "B", "C", "D", "E", "F"],
        seed,
      );
      const [a, b, c, d] = ids;
      await santa.addExclusion(organizer, group.id, {
        giverUserId: a,
        excludedUserId: b,
        reciprocal: true,
      });
      await santa.addExclusion(organizer, group.id, {
        giverUserId: c,
        excludedUserId: d,
        reciprocal: true,
      });
      await santa.drawGroup(organizer, group.id);

      const result = await allAssignments(santa, group.id, ids);
      expect(result.get(a)).not.toBe(b);
      expect(result.get(b)).not.toBe(a);
      expect(result.get(c)).not.toBe(d);
      expect(result.get(d)).not.toBe(c);
    }
  });

  it("trouve un tirage quand une seule solution existe", async () => {
    // A ne peut offrir qu'à B, B qu'à C, C qu'à D, D qu'à A.
    const { santa, group, ids, organizer } = await setupGroup(["A", "B", "C", "D"]);
    const [a, b, c, d] = ids;
    const forbid = (giver: string, excluded: string) =>
      santa.addExclusion(organizer, group.id, { giverUserId: giver, excludedUserId: excluded });
    await forbid(a, c);
    await forbid(a, d);
    await forbid(b, a);
    await forbid(b, d);
    await forbid(c, a);
    await forbid(c, b);
    await forbid(d, b);
    await forbid(d, c);
    await santa.drawGroup(organizer, group.id);

    const result = await allAssignments(santa, group.id, ids);
    expect(Object.fromEntries(result)).toEqual({ [a]: b, [b]: c, [c]: d, [d]: a });
  });

  it("signale un tirage impossible et laisse le groupe ouvert", async () => {
    const { santa, group, ids, organizer } = await setupGroup(["A", "B", "C"]);
    const [a, b, c] = ids;
    await santa.addExclusion(organizer, group.id, { giverUserId: a, excludedUserId: b });
    await santa.addExclusion(organizer, group.id, { giverUserId: a, excludedUserId: c });

    await expectSantaError(santa.drawGroup(organizer, group.id), "draw_impossible");

    const [row] = await db.select().from(groups).where(eq(groups.id, group.id));
    expect(row.status).toBe("open");
    expect(await santa.getMyAssignment(b, group.id)).toBeNull();
  });

  it("détecte l'impossibilité exactement comme une recherche exhaustive", async () => {
    const random = seeded(42);
    for (let round = 0; round < 30; round++) {
      const size = 3 + Math.floor(random() * 3); // 3 à 5 participants
      const { santa, group, ids, organizer } = await setupGroup(
        Array.from({ length: size }, (_, i) => `P${i}`),
        round,
      );
      const forbidden = new Set<string>();
      for (const giver of ids)
        for (const excluded of ids)
          if (giver !== excluded && random() < 0.4) {
            forbidden.add(`${giver}>${excluded}`);
            await santa.addExclusion(organizer, group.id, {
              giverUserId: giver,
              excludedUserId: excluded,
            });
          }

      const feasible = permutations(ids).some((perm) =>
        ids.every((g, i) => perm[i] !== g && !forbidden.has(`${g}>${perm[i]}`)),
      );

      if (feasible) {
        await santa.drawGroup(organizer, group.id);
        const result = await allAssignments(santa, group.id, ids);
        for (const [g, r] of result) expect(forbidden.has(`${g}>${r}`)).toBe(false);
      } else {
        await expectSantaError(santa.drawGroup(organizer, group.id), "draw_impossible");
      }
    }
  });

  it("produit le même tirage avec la même graine", async () => {
    const run = async () => {
      const { santa, group, ids, organizer } = await setupGroup(["A", "B", "C", "D", "E"], 7);
      await santa.drawGroup(organizer, group.id);
      const result = await allAssignments(santa, group.id, ids);
      // Les identifiants changent d'une exécution à l'autre : on compare par position.
      return ids.map((id) => ids.indexOf(result.get(id)!));
    };
    expect(await run()).toEqual(await run());
  });

  it("exclut du tirage un organisateur qui ne participe pas", async () => {
    const santa = createSecretSanta({ db, random: seeded(3) });
    const [organizer, ...players] = await createUsers(["Orga", "A", "B", "C"]);
    const group = await santa.createGroup(organizer, {
      name: "Bureau",
      organizerParticipates: false,
    });
    for (const id of players) await santa.joinGroup(id, group.inviteToken);
    await santa.drawGroup(organizer, group.id);

    const result = await allAssignments(santa, group.id, players);
    expect(new Set(result.values())).toEqual(new Set(players));
    await expectSantaError(santa.getMyAssignment(organizer, group.id), "not_member");
  });

  describe("règles", () => {
    it("refuse un tirage à moins de trois participants", async () => {
      const { santa, group, organizer } = await setupGroup(["A", "B"]);
      await expectSantaError(santa.drawGroup(organizer, group.id), "not_enough_participants");
    });

    it("réserve le tirage à l'organisateur", async () => {
      const { santa, group, ids } = await setupGroup(["A", "B", "C"]);
      await expectSantaError(santa.drawGroup(ids[1], group.id), "not_organizer");
    });

    it("verrouille le groupe après le tirage", async () => {
      const { santa, group, ids, organizer } = await setupGroup(["A", "B", "C"]);
      await santa.drawGroup(organizer, group.id);
      const [late] = await createUsers(["Retardataire"]);

      await expectSantaError(santa.drawGroup(organizer, group.id), "group_locked");
      await expectSantaError(santa.joinGroup(late, group.inviteToken), "group_locked");
      await expectSantaError(
        santa.addExclusion(organizer, group.id, { giverUserId: ids[0], excludedUserId: ids[1] }),
        "group_locked",
      );
    });

    it("refuse qu'un participant rejoigne deux fois", async () => {
      const { santa, group, ids } = await setupGroup(["A", "B", "C"]);
      await expectSantaError(santa.joinGroup(ids[1], group.inviteToken), "already_member");
    });

    it("refuse un lien d'invitation inconnu", async () => {
      const { santa } = await setupGroup(["A", "B", "C"]);
      const [someone] = await createUsers(["X"]);
      await expectSantaError(santa.joinGroup(someone, "inconnu"), "invalid_invite");
    });

    it("refuse une exclusion envers soi-même ou un non-membre", async () => {
      const { santa, group, ids, organizer } = await setupGroup(["A", "B", "C"]);
      const [outsider] = await createUsers(["X"]);
      await expectSantaError(
        santa.addExclusion(organizer, group.id, { giverUserId: ids[1], excludedUserId: ids[1] }),
        "invalid_exclusion",
      );
      await expectSantaError(
        santa.addExclusion(organizer, group.id, { giverUserId: ids[1], excludedUserId: outsider }),
        "not_member",
      );
    });

    it("ne montre aucun tirage avant le tirage, ni aux non-membres", async () => {
      const { santa, group, ids, organizer } = await setupGroup(["A", "B", "C"]);
      const [outsider] = await createUsers(["X"]);
      expect(await santa.getMyAssignment(ids[1], group.id)).toBeNull();
      await santa.drawGroup(organizer, group.id);
      await expectSantaError(santa.getMyAssignment(outsider, group.id), "not_member");
    });
  });
});

function permutations<T>(items: T[]): T[][] {
  if (items.length <= 1) return [items];
  return items.flatMap((item, i) =>
    permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [item, ...rest]),
  );
}
