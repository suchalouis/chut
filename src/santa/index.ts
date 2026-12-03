import { and, asc, count, desc, eq, isNotNull, or, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "@/db/schema";
import { assignments, exclusions, groups, participations, users } from "@/db/schema";
import { availabilityOperations } from "./availability";
import { cryptoRandom, drawAssignments, type Random } from "./draw";
import { SantaError } from "./errors";
import { renderEmail } from "./email-layout";
import { feedbackOperations } from "./feedback";
import { invitationOperations } from "./invitations";
import { oneLine, silentMailer, type SantaMailer } from "./mailer";
import { wishlistOperations } from "./wishlist";

export type { Random } from "./draw";
export { SantaError, type SantaErrorCode } from "./errors";
export type { SantaMailer } from "./mailer";
export { daysBetween, MAX_PARTY_WINDOW_DAYS, rankDays } from "./availability";
export { parseEmailList, type InvitationResult } from "./invitations";

/** Toute base Drizzle Postgres de l'application (postgres-js en prod, PGlite en test). */
export type SantaDb = PgDatabase<PgQueryResultHKT, typeof schema>;

export type Tx = Parameters<Parameters<SantaDb["transaction"]>[0]>[0];

export const MIN_PARTICIPANTS = 3;
export const MAX_GROUP_NAME_LENGTH = 100;

export interface SantaDeps {
  db: SantaDb;
  /** Source d'aléatoire du tirage ; cryptographique par défaut. */
  random?: Random;
  /** Envoi des e-mails (invitations, annonce du tirage) ; aucun envoi par défaut. */
  mailer?: SantaMailer;
  /** URL publique de l'application, pour les liens des e-mails. */
  appUrl?: string;
  /** Horloge, pour l'expiration des invitations. */
  now?: () => Date;
}

export interface GroupDetails {
  name: string;
  exchangeDate?: string | null;
  budgetCents?: number | null;
}

export interface NewGroup extends GroupDetails {
  organizerParticipates: boolean;
}

function validateGroupDetails(input: GroupDetails) {
  const name = input.name.trim();
  const budgetCents = input.budgetCents ?? null;
  const exchangeDate = input.exchangeDate || null;
  if (
    name.length === 0 ||
    name.length > MAX_GROUP_NAME_LENGTH ||
    (budgetCents !== null && (!Number.isInteger(budgetCents) || budgetCents < 0)) ||
    (exchangeDate !== null && !/^\d{4}-\d{2}-\d{2}$/.test(exchangeDate))
  ) {
    throw new SantaError("invalid_group");
  }
  return { name, exchangeDate, budgetCents };
}

function newToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Buffer.from(bytes).toString("base64url");
}

/**
 * Cas d'usage du Secret Santa. Chaque opération reçoit l'identifiant de
 * l'utilisateur courant et vérifie elle-même ses droits.
 */
export function createSecretSanta({
  db,
  random = cryptoRandom,
  mailer = silentMailer,
  appUrl = "http://localhost:3000",
  now = () => new Date(),
}: SantaDeps) {
  async function loadGroup(groupId: string) {
    const [group] = await db.select().from(groups).where(eq(groups.id, groupId));
    if (!group) throw new SantaError("group_not_found");
    return group;
  }

  /** Verrouille la ligne du groupe jusqu'à la fin de la transaction. */
  async function lockOpenGroupAsOrganizer(tx: Tx, userId: string, groupId: string) {
    const [group] = await tx.select().from(groups).where(eq(groups.id, groupId)).for("update");
    if (!group) throw new SantaError("group_not_found");
    if (group.organizerId !== userId) throw new SantaError("not_organizer");
    if (group.status !== "open") throw new SantaError("group_locked");
    return group;
  }

  async function findParticipation(q: SantaDb | Tx, groupId: string, userId: string) {
    const [p] = await q
      .select()
      .from(participations)
      .where(and(eq(participations.groupId, groupId), eq(participations.userId, userId)));
    return p;
  }

  /** Supprime la participation ; si c'est l'organisateur, il cesse de participer. */
  async function removeParticipation(tx: Tx, groupId: string, participantUserId: string) {
    const removed = await tx
      .delete(participations)
      .where(and(eq(participations.groupId, groupId), eq(participations.userId, participantUserId)))
      .returning({ id: participations.id });
    if (removed.length === 0) throw new SantaError("not_member");
    await tx
      .update(groups)
      .set({ organizerParticipates: false })
      .where(and(eq(groups.id, groupId), eq(groups.organizerId, participantUserId)));
  }

  /**
   * Prévient chaque participant que le tirage a eu lieu, sans révéler qui il a
   * tiré. Envoi au mieux : un échec d'envoi n'annule pas le tirage.
   */
  async function announceDraw(groupId: string) {
    const group = await loadGroup(groupId);
    const recipients = await db
      .select({ email: users.email, name: users.name })
      .from(participations)
      .innerJoin(users, eq(users.id, participations.userId))
      .where(eq(participations.groupId, groupId));
    await Promise.allSettled(
      recipients.map((r) =>
        mailer.send({
          to: r.email,
          subject: oneLine(`Le tirage du Secret Santa « ${group.name} » a eu lieu`),
          ...renderEmail({
            greeting: `Bonjour ${r.name},`,
            title: `Le tirage de « ${group.name} » a eu lieu !`,
            paragraphs: [
              `C'est tiré. Motus et bouche cousue : le tirage du Secret Santa « ${group.name} » vient d'avoir lieu.`,
              "Connectez-vous pour découvrir à qui vous offrez un cadeau, et consulter sa liste de souhaits.",
            ],
            action: { label: "Découvrir à qui j'offre", url: `${appUrl}/groupes/${groupId}` },
            note: "Par discrétion, le nom n'apparaît jamais dans cet e-mail. Chut… c'est un secret !",
          }),
        }),
      ),
    );
  }

  return {
    async createGroup(userId: string, input: NewGroup) {
      const details = validateGroupDetails(input);
      return db.transaction(async (tx) => {
        const [group] = await tx
          .insert(groups)
          .values({
            ...details,
            organizerId: userId,
            organizerParticipates: input.organizerParticipates,
            inviteToken: newToken(),
          })
          .returning();
        if (input.organizerParticipates) {
          await tx.insert(participations).values({ groupId: group.id, userId });
        }
        return group;
      });
    },

    /** Modifie le nom, la date et le budget ; possible aussi après le tirage. */
    async updateGroup(userId: string, groupId: string, input: GroupDetails) {
      const details = validateGroupDetails(input);
      const group = await loadGroup(groupId);
      if (group.organizerId !== userId) throw new SantaError("not_organizer");
      await db.update(groups).set(details).where(eq(groups.id, groupId));
    },

    /** Supprime le groupe et tout ce qui s'y rattache (organisateur uniquement). */
    async deleteGroup(userId: string, groupId: string) {
      const group = await loadGroup(groupId);
      if (group.organizerId !== userId) throw new SantaError("not_organizer");
      await db.delete(groups).where(eq(groups.id, groupId));
    },

    /**
     * Retire un participant avant le tirage. Ses exclusions et sa liste de
     * souhaits disparaissent avec lui.
     */
    async removeParticipant(userId: string, groupId: string, participantUserId: string) {
      await db.transaction(async (tx) => {
        await lockOpenGroupAsOrganizer(tx, userId, groupId);
        await removeParticipation(tx, groupId, participantUserId);
      });
    },

    /** Quitter un groupe avant le tirage. */
    async leaveGroup(userId: string, groupId: string) {
      await db.transaction(async (tx) => {
        const [group] = await tx.select().from(groups).where(eq(groups.id, groupId)).for("update");
        if (!group) throw new SantaError("group_not_found");
        if (group.status !== "open") throw new SantaError("group_locked");
        await removeParticipation(tx, groupId, userId);
      });
    },

    /** Rejoindre un groupe via son lien d'invitation partageable. */
    async joinGroup(userId: string, inviteToken: string) {
      return db.transaction(async (tx) => {
        const [group] = await tx
          .select()
          .from(groups)
          .where(eq(groups.inviteToken, inviteToken))
          .for("update");
        if (!group) throw new SantaError("invalid_invite");
        if (group.status !== "open") throw new SantaError("group_locked");
        const [participation] = await tx
          .insert(participations)
          .values({ groupId: group.id, userId })
          .onConflictDoNothing()
          .returning();
        if (!participation) throw new SantaError("already_member");
        return { groupId: group.id };
      });
    },

    /** Interdire que `giverUserId` tire `excludedUserId` (et l'inverse si `reciprocal`). */
    async addExclusion(
      userId: string,
      groupId: string,
      input: { giverUserId: string; excludedUserId: string; reciprocal?: boolean },
    ) {
      if (input.giverUserId === input.excludedUserId) throw new SantaError("invalid_exclusion");
      await db.transaction(async (tx) => {
        await lockOpenGroupAsOrganizer(tx, userId, groupId);
        const giver = await findParticipation(tx, groupId, input.giverUserId);
        const excluded = await findParticipation(tx, groupId, input.excludedUserId);
        if (!giver || !excluded) throw new SantaError("not_member");
        const pairs = [{ groupId, giverId: giver.id, excludedId: excluded.id }];
        if (input.reciprocal) pairs.push({ groupId, giverId: excluded.id, excludedId: giver.id });
        await tx.insert(exclusions).values(pairs).onConflictDoNothing();
      });
    },

    /** Lancer le tirage au sort ; le groupe est ensuite verrouillé. */
    async drawGroup(userId: string, groupId: string) {
      await db.transaction(async (tx) => {
        await lockOpenGroupAsOrganizer(tx, userId, groupId);

        const members = await tx
          .select({ id: participations.id })
          .from(participations)
          .where(eq(participations.groupId, groupId));
        if (members.length < MIN_PARTICIPANTS) throw new SantaError("not_enough_participants");

        const rules = await tx
          .select({ giver: exclusions.giverId, excluded: exclusions.excludedId })
          .from(exclusions)
          .where(eq(exclusions.groupId, groupId));

        const result = drawAssignments(
          members.map((m) => m.id),
          rules,
          random,
        );
        if (!result) throw new SantaError("draw_impossible");

        await tx
          .update(groups)
          .set({ status: "drawn", drawnAt: new Date() })
          .where(eq(groups.id, groupId));
        await tx.insert(assignments).values(
          [...result].map(([giverId, receiverId]) => ({ groupId, giverId, receiverId })),
        );
      });
      await announceDraw(groupId);
    },

    /** Groupes que l'utilisateur organise ou auxquels il participe, du plus récent au plus ancien. */
    async listMyGroups(userId: string) {
      const counts = db
        .select({ groupId: participations.groupId, n: count().as("n") })
        .from(participations)
        .groupBy(participations.groupId)
        .as("counts");
      const mine = db
        .select({ groupId: participations.groupId })
        .from(participations)
        .where(eq(participations.userId, userId))
        .as("mine");

      const rows = await db
        .select({
          id: groups.id,
          name: groups.name,
          exchangeDate: groups.exchangeDate,
          budgetCents: groups.budgetCents,
          status: groups.status,
          organizerId: groups.organizerId,
          participantCount: sql<number>`coalesce(${counts.n}, 0)::int`,
        })
        .from(groups)
        .leftJoin(counts, eq(counts.groupId, groups.id))
        .leftJoin(mine, eq(mine.groupId, groups.id))
        .where(or(eq(groups.organizerId, userId), isNotNull(mine.groupId)))
        .orderBy(desc(groups.createdAt));
      return rows.map(({ organizerId, ...g }) => ({
        ...g,
        isOrganizer: organizerId === userId,
      }));
    },

    /**
     * Détail d'un groupe pour un membre ou l'organisateur. Le lien d'invitation
     * et les exclusions ne sont renvoyés qu'à l'organisateur.
     */
    async getGroup(userId: string, groupId: string) {
      const group = await loadGroup(groupId);
      const isOrganizer = group.organizerId === userId;

      const members = await db
        .select({ participationId: participations.id, userId: users.id, name: users.name })
        .from(participations)
        .innerJoin(users, eq(users.id, participations.userId))
        .where(eq(participations.groupId, groupId))
        .orderBy(asc(participations.joinedAt));
      const isMember = members.some((m) => m.userId === userId);
      if (!isOrganizer && !isMember) throw new SantaError("not_member");

      const [organizer] = await db
        .select({ name: users.name })
        .from(users)
        .where(eq(users.id, group.organizerId));

      let groupExclusions: { giverUserId: string; giverName: string; excludedUserId: string; excludedName: string }[] = [];
      if (isOrganizer) {
        const byParticipation = new Map(members.map((m) => [m.participationId, m]));
        const rows = await db
          .select({ giverId: exclusions.giverId, excludedId: exclusions.excludedId })
          .from(exclusions)
          .where(eq(exclusions.groupId, groupId));
        groupExclusions = rows.map((r) => {
          const giver = byParticipation.get(r.giverId)!;
          const excluded = byParticipation.get(r.excludedId)!;
          return {
            giverUserId: giver.userId,
            giverName: giver.name,
            excludedUserId: excluded.userId,
            excludedName: excluded.name,
          };
        });
      }

      return {
        id: group.id,
        name: group.name,
        exchangeDate: group.exchangeDate,
        budgetCents: group.budgetCents,
        status: group.status,
        organizerId: group.organizerId,
        organizerName: organizer?.name ?? "",
        isOrganizer,
        isMember,
        inviteToken: isOrganizer ? group.inviteToken : null,
        participants: members.map(({ userId, name }) => ({ userId, name })),
        exclusions: groupExclusions,
      };
    },

    /** Aperçu public d'une invitation, affiché avant de rejoindre. */
    async previewInvite(inviteToken: string) {
      const [row] = await db
        .select({
          groupId: groups.id,
          name: groups.name,
          exchangeDate: groups.exchangeDate,
          budgetCents: groups.budgetCents,
          status: groups.status,
          organizerName: users.name,
        })
        .from(groups)
        .innerJoin(users, eq(users.id, groups.organizerId))
        .where(eq(groups.inviteToken, inviteToken));
      if (!row) throw new SantaError("invalid_invite");
      return row;
    },

    /** Invalide l'ancien lien d'invitation et en crée un nouveau. */
    async regenerateInviteToken(userId: string, groupId: string) {
      return db.transaction(async (tx) => {
        await lockOpenGroupAsOrganizer(tx, userId, groupId);
        const inviteToken = newToken();
        await tx.update(groups).set({ inviteToken }).where(eq(groups.id, groupId));
        return inviteToken;
      });
    },

    /** Supprime l'exclusion « giverUserId ne tire pas excludedUserId ». */
    async removeExclusion(
      userId: string,
      groupId: string,
      input: { giverUserId: string; excludedUserId: string },
    ) {
      await db.transaction(async (tx) => {
        await lockOpenGroupAsOrganizer(tx, userId, groupId);
        const giver = await findParticipation(tx, groupId, input.giverUserId);
        const excluded = await findParticipation(tx, groupId, input.excludedUserId);
        if (!giver || !excluded) return;
        await tx
          .delete(exclusions)
          .where(and(eq(exclusions.giverId, giver.id), eq(exclusions.excludedId, excluded.id)));
      });
    },

    /**
     * La personne que l'utilisateur doit gâter dans ce groupe,
     * ou `null` si le tirage n'a pas encore eu lieu.
     */
    async getMyAssignment(userId: string, groupId: string) {
      await loadGroup(groupId);
      const me = await findParticipation(db, groupId, userId);
      if (!me) throw new SantaError("not_member");
      const [row] = await db
        .select({ userId: users.id, displayName: users.name })
        .from(assignments)
        .innerJoin(participations, eq(participations.id, assignments.receiverId))
        .innerJoin(users, eq(users.id, participations.userId))
        .where(eq(assignments.giverId, me.id));
      return row ?? null;
    },

    ...wishlistOperations(db),
    ...feedbackOperations(db),
    ...availabilityOperations({ db, mailer, appUrl }),
    ...invitationOperations({ db, mailer, appUrl, now, lockOpenGroupAsOrganizer }),
  };
}

export type SecretSanta = ReturnType<typeof createSecretSanta>;
