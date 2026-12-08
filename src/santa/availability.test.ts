import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { groups, users } from "@/db/schema";
import { createTestDb, type TestDb } from "@/db/test-db";
import { eq } from "drizzle-orm";
import { createSecretSanta, daysBetween, rankDays, SantaError, type SecretSanta } from ".";

describe("rankDays", () => {
  const members = [
    { userId: "a", name: "Alice" },
    { userId: "b", name: "Bob" },
  ];
  it("classe par nombre de présents puis week-end puis date", () => {
    const free = new Map([
      ["a", new Set(["2026-12-21", "2026-12-24", "2026-12-26"])],
      ["b", new Set(["2026-12-24", "2026-12-26"])],
    ]);
    const days = daysBetween("2026-12-20", "2026-12-27");
    const ranked = rankDays(days, members, free);
    // 24 (jeudi) et 26 (samedi) à 2 présents : le samedi passe devant.
    expect(ranked.map((d) => d.day)).toEqual(["2026-12-26", "2026-12-24", "2026-12-21"]);
    expect(ranked[2].unavailable).toEqual(["Bob"]);
  });
  it("écarte les jours sans personne", () => {
    expect(rankDays(["2026-12-24"], members, new Map())).toEqual([]);
  });
});

describe("daysBetween", () => {
  it("refuse les dates impossibles", () => {
    expect(daysBetween("2026-02-31", "2026-03-02")).toEqual([]);
    expect(daysBetween("2026-12-02", "2026-12-01")).toEqual([]);
    expect(daysBetween("2026-12-30", "2027-01-01")).toHaveLength(3);
  });
});

describe("soirée : disponibilités", () => {
  let db: TestDb;
  let close: () => Promise<void>;
  let santa: SecretSanta;
  let sent: { to: string; subject: string }[];
  let alice: string, bob: string, carol: string, groupId: string;

  beforeEach(async () => {
    ({ db, close } = await createTestDb());
    sent = [];
    santa = createSecretSanta({
      db,
      mailer: { async send(m) { sent.push(m); } },
    });
    const rows = await db
      .insert(users)
      .values([
        { name: "Alice", email: "alice@example.test" },
        { name: "Bob", email: "bob@example.test" },
        { name: "Carol", email: "carol@example.test" },
      ])
      .returning();
    [alice, bob, carol] = rows.map((r) => r.id);
    const group = await santa.createGroup(alice, { name: "Noël", organizerParticipates: true });
    groupId = group.id;
    const [g] = await db.select().from(groups).where(eq(groups.id, groupId));
    await santa.joinGroup(bob, g.inviteToken);
  });
  afterEach(() => close());

  const window = { start: "2026-12-20", end: "2026-12-27" };

  it("réserve l'ouverture de la période à l'organisateur et la valide", async () => {
    await expect(santa.setPartyWindow(bob, groupId, window)).rejects.toMatchObject({ code: "not_organizer" });
    await expect(
      santa.setPartyWindow(alice, groupId, { start: "2026-12-01", end: "2027-03-01" }),
    ).rejects.toMatchObject({ code: "invalid_party_window" });
    await expect(
      santa.setPartyWindow(alice, groupId, { start: "2026-12-27", end: "2026-12-20" }),
    ).rejects.toBeInstanceOf(SantaError);
    expect(await santa.getAvailability(alice, groupId)).toBeNull();
  });

  it("enregistre, remplace et classe les disponibilités", async () => {
    await santa.setPartyWindow(alice, groupId, window);
    await santa.setMyAvailability(alice, groupId, ["2026-12-24", "2026-12-26"]);
    await santa.setMyAvailability(bob, groupId, ["2026-12-26", "2026-12-21"]);
    await santa.setMyAvailability(bob, groupId, ["2026-12-26"]);

    const result = await santa.getAvailability(bob, groupId);
    expect(result?.myDays).toEqual(["2026-12-26"]);
    expect(result?.ranking[0]).toMatchObject({ day: "2026-12-26", available: ["Alice", "Bob"] });
    expect(result?.ranking[1].day).toBe("2026-12-24");
    expect(result?.waiting).toEqual([]);
    expect(result?.respondedCount).toBe(2);
    // Du point de vue de Bob : seule Alice est libre le 24 ; le 26 est commun, donc Alice aussi.
    expect(result?.othersFree).toEqual({ "2026-12-24": 1, "2026-12-26": 1 });
    expect(result?.freeByDay).toEqual({ "2026-12-24": ["Alice"], "2026-12-26": ["Alice", "Bob"] });
  });

  it("ne compte que les réponses reçues et signale ceux qui attendent", async () => {
    await santa.setPartyWindow(alice, groupId, window);
    await santa.setMyAvailability(alice, groupId, ["2026-12-26"]);
    const result = await santa.getAvailability(alice, groupId);
    expect(result).toMatchObject({ memberCount: 2, respondedCount: 1, waiting: ["Bob"] });
    expect(result?.ranking[0]).toMatchObject({ available: ["Alice"], unavailable: [] });
  });

  it("relance seulement ceux qui n'ont pas répondu, à la demande de l'organisateur", async () => {
    await santa.setPartyWindow(alice, groupId, window);
    await santa.setMyAvailability(alice, groupId, ["2026-12-26"]);
    await expect(santa.remindWaiting(bob, groupId)).rejects.toMatchObject({ code: "not_organizer" });
    expect(await santa.remindWaiting(alice, groupId)).toBe(1);
    expect(sent.map((m) => m.to)).toEqual(["bob@example.test"]);
  });

  it("refuse les jours hors période et les non-membres", async () => {
    await santa.setPartyWindow(alice, groupId, window);
    await expect(santa.setMyAvailability(bob, groupId, ["2026-12-31"])).rejects.toMatchObject({
      code: "invalid_availability",
    });
    await expect(santa.setMyAvailability(carol, groupId, ["2026-12-24"])).rejects.toMatchObject({
      code: "not_member",
    });
    await expect(santa.getAvailability(carol, groupId)).rejects.toMatchObject({ code: "not_member" });
  });

  it("supprime les jours sortis de la période quand elle est réduite", async () => {
    await santa.setPartyWindow(alice, groupId, window);
    await santa.setMyAvailability(bob, groupId, ["2026-12-21", "2026-12-26"]);
    await santa.setPartyWindow(alice, groupId, { start: "2026-12-24", end: "2026-12-27" });
    expect((await santa.getAvailability(bob, groupId))?.myDays).toEqual(["2026-12-26"]);
  });

  it("fixe la date, l'enregistre et prévient les participants", async () => {
    await santa.setPartyWindow(alice, groupId, window);
    await expect(santa.confirmPartyDate(bob, groupId, "2026-12-24")).rejects.toMatchObject({
      code: "not_organizer",
    });
    await expect(santa.confirmPartyDate(alice, groupId, "2027-01-05")).rejects.toMatchObject({
      code: "invalid_availability",
    });
    await santa.confirmPartyDate(alice, groupId, "2026-12-24");
    const [g] = await db.select().from(groups).where(eq(groups.id, groupId));
    expect(g.exchangeDate).toBe("2026-12-24");
    expect(sent[0].subject).toBe("Rendez-vous le jeudi 24 décembre pour « Noël »");
    expect(sent.map((m) => m.to).sort()).toEqual(["alice@example.test", "bob@example.test"]);
  });
});
