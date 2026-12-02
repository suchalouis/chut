import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { users } from "@/db/schema";
import { createTestDb, type TestDb } from "@/db/test-db";
import {
  createSecretSanta,
  parseEmailList,
  SantaError,
  type SantaErrorCode,
  type SantaMailer,
  type SecretSanta,
} from ".";

async function expectSantaError(promise: Promise<unknown>, code: SantaErrorCode) {
  await expect(promise).rejects.toSatisfy((e) => e instanceof SantaError && e.code === code);
}

type Sent = { to: string; subject: string; text: string };

/** Faux expéditeur : garde les e-mails en mémoire, peut refuser certaines adresses. */
function fakeMailer(failFor: string[] = []) {
  const sent: Sent[] = [];
  const mailer: SantaMailer = {
    async send(message) {
      if (failFor.includes(message.to)) throw new Error("boîte inexistante");
      sent.push(message);
    },
  };
  return { mailer, sent };
}

const linkIn = (text: string) => text.match(/https?:\/\/\S+/)![0];
const tokenOf = (mail: Sent) => linkIn(mail.text).split("/invitation/")[1];

describe("invitations par e-mail", () => {
  let db: TestDb;
  let close: () => Promise<void>;
  let santa: SecretSanta;
  let sent: Sent[];
  let clock: Date;
  let alice: string, bob: string, carol: string;
  let groupId: string;

  function makeSanta(failFor: string[] = []) {
    const fake = fakeMailer(failFor);
    sent = fake.sent;
    santa = createSecretSanta({
      db,
      mailer: fake.mailer,
      appUrl: "https://santa.example.test",
      now: () => clock,
    });
  }

  beforeEach(async () => {
    ({ db, close } = await createTestDb());
    clock = new Date("2026-12-01T10:00:00Z");
    makeSanta();
    const rows = await db
      .insert(users)
      .values(
        ["Alice", "Bob", "Carol"].map((name) => ({
          name,
          email: `${name.toLowerCase()}@example.test`,
        })),
      )
      .returning();
    [alice, bob, carol] = rows.map((r) => r.id);
    groupId = (await santa.createGroup(alice, { name: "Noël", organizerParticipates: true })).id;
  });
  afterEach(() => close());

  it("découpe une saisie libre en adresses uniques", () => {
    expect(parseEmailList(" Bob@Example.test, carol@example.test;\nbob@example.test  dave@x.test ")).toEqual([
      "bob@example.test",
      "carol@example.test",
      "dave@x.test",
    ]);
  });

  it("envoie un e-mail avec un lien d'invitation et liste les invitations en attente", async () => {
    const result = await santa.inviteByEmail(alice, groupId, ["bob@example.test", "dave@x.test"]);

    expect(result.invited.sort()).toEqual(["bob@example.test", "dave@x.test"]);
    expect(sent.map((m) => m.to).sort()).toEqual(["bob@example.test", "dave@x.test"]);
    expect(sent[0].subject).toBe("Alice vous invite au Secret Santa « Noël »");
    expect(linkIn(sent[0].text)).toMatch(/^https:\/\/santa\.example\.test\/invitation\/[\w-]{40,}$/);

    const pending = await santa.listPendingInvitations(alice, groupId);
    expect(pending.map((p) => p.email).sort()).toEqual(["bob@example.test", "dave@x.test"]);
  });

  it("signale les adresses invalides, déjà membres ou déjà invitées sans les renvoyer", async () => {
    await santa.inviteByEmail(alice, groupId, ["bob@example.test"]);
    sent.length = 0;

    const result = await santa.inviteByEmail(alice, groupId, [
      "pas-une-adresse",
      "alice@example.test",
      "bob@example.test",
      "carol@example.test",
    ]);

    expect(result).toEqual({
      invited: ["carol@example.test"],
      alreadyMember: ["alice@example.test"],
      alreadyInvited: ["bob@example.test"],
      invalid: ["pas-une-adresse"],
      failed: [],
    });
    expect(sent.map((m) => m.to)).toEqual(["carol@example.test"]);
  });

  it("n'enregistre pas une invitation dont l'e-mail n'a pas pu partir", async () => {
    makeSanta(["bob@example.test"]);
    const result = await santa.inviteByEmail(alice, groupId, ["bob@example.test", "carol@example.test"]);

    expect(result.failed).toEqual(["bob@example.test"]);
    expect(result.invited).toEqual(["carol@example.test"]);
    const pending = await santa.listPendingInvitations(alice, groupId);
    expect(pending.map((p) => p.email)).toEqual(["carol@example.test"]);
  });

  it("réserve les invitations à l'organisateur d'un groupe ouvert", async () => {
    const { inviteToken } = (await santa.getGroup(alice, groupId)) as { inviteToken: string };
    await santa.joinGroup(bob, inviteToken);
    await expectSantaError(santa.inviteByEmail(bob, groupId, ["x@x.test"]), "not_organizer");
    await expectSantaError(santa.listPendingInvitations(bob, groupId), "not_organizer");
    await expectSantaError(
      santa.inviteByEmail(alice, groupId, Array.from({ length: 51 }, (_, i) => `p${i}@x.test`)),
      "too_many_invitations",
    );
  });

  it("fait rejoindre le groupe avec le lien reçu, une seule fois", async () => {
    await santa.inviteByEmail(alice, groupId, ["bob@example.test"]);
    const token = tokenOf(sent[0]);

    expect(await santa.previewEmailInvite(token)).toMatchObject({
      groupId,
      name: "Noël",
      organizerName: "Alice",
      email: "bob@example.test",
    });
    expect(await santa.acceptEmailInvite(bob, token)).toEqual({ groupId });

    const group = await santa.getGroup(bob, groupId);
    expect(group.participants.map((p) => p.name)).toEqual(["Alice", "Bob"]);
    expect(await santa.listPendingInvitations(alice, groupId)).toEqual([]);
    await expectSantaError(santa.acceptEmailInvite(carol, token), "invalid_invite");
  });

  it("refuse une invitation expirée ou annulée", async () => {
    await santa.inviteByEmail(alice, groupId, ["bob@example.test", "carol@example.test"]);
    const byEmail = new Map(sent.map((m) => [m.to, tokenOf(m)]));
    const [bobInvite] = (await santa.listPendingInvitations(alice, groupId)).filter(
      (i) => i.email === "bob@example.test",
    );

    await santa.cancelInvitation(alice, bobInvite.id);
    await expectSantaError(santa.previewEmailInvite(byEmail.get("bob@example.test")!), "invalid_invite");

    clock = new Date("2026-12-16T10:00:00Z"); // 15 jours plus tard
    await expectSantaError(
      santa.acceptEmailInvite(carol, byEmail.get("carol@example.test")!),
      "invalid_invite",
    );
    // Une invitation expirée peut être renvoyée.
    const again = await santa.inviteByEmail(alice, groupId, ["carol@example.test"]);
    expect(again.invited).toEqual(["carol@example.test"]);
  });

  it("refuse d'accepter une invitation après le tirage", async () => {
    const { inviteToken } = (await santa.getGroup(alice, groupId)) as { inviteToken: string };
    await santa.inviteByEmail(alice, groupId, ["late@x.test"]);
    const token = tokenOf(sent[0]);
    await santa.joinGroup(bob, inviteToken);
    await santa.joinGroup(carol, inviteToken);
    await santa.drawGroup(alice, groupId);

    const [late] = await db
      .insert(users)
      .values({ name: "Retard", email: "late@x.test" })
      .returning();
    await expectSantaError(santa.acceptEmailInvite(late.id, token), "group_locked");
  });

  it("prévient chaque participant après le tirage sans révéler son tirage", async () => {
    const { inviteToken } = (await santa.getGroup(alice, groupId)) as { inviteToken: string };
    await santa.joinGroup(bob, inviteToken);
    await santa.joinGroup(carol, inviteToken);
    sent.length = 0;

    await santa.drawGroup(alice, groupId);

    expect(sent.map((m) => m.to).sort()).toEqual([
      "alice@example.test",
      "bob@example.test",
      "carol@example.test",
    ]);
    for (const mail of sent) {
      expect(mail.subject).toBe("Le tirage du Secret Santa « Noël » a eu lieu");
      expect(mail.text).toContain(`https://santa.example.test/groupes/${groupId}`);
      // Hors salutation, aucun prénom de participant n'apparaît.
      const body = mail.text.split("\n").slice(1).join("\n");
      for (const name of ["Alice", "Bob", "Carol"]) expect(body).not.toContain(name);
    }
  });
});
