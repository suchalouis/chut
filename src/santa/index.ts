import { and, eq } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "@/db/schema";
import { assignments, exclusions, groups, participations, users } from "@/db/schema";
import { cryptoRandom, drawAssignments, type Random } from "./draw";

export type { Random } from "./draw";

/** Toute base Drizzle Postgres de l'application (postgres-js en prod, PGlite en test). */
export type SantaDb = PgDatabase<PgQueryResultHKT, typeof schema>;

export type SantaErrorCode =
  | "group_not_found"
  | "invalid_invite"
  | "not_organizer"
  | "not_member"
  | "already_member"
  | "group_locked"
  | "invalid_exclusion"
  | "not_enough_participants"
  | "draw_impossible";

/** Erreur métier : l'opération est refusée pour une raison connue. */
export class SantaError extends Error {
  constructor(public readonly code: SantaErrorCode) {
    super(code);
    this.name = "SantaError";
  }
}

type Tx = Parameters<Parameters<SantaDb["transaction"]>[0]>[0];

export const MIN_PARTICIPANTS = 3;

export interface SantaDeps {
  db: SantaDb;
  /** Source d'aléatoire du tirage ; cryptographique par défaut. */
  random?: Random;
}

export interface NewGroup {
  name: string;
  exchangeDate?: string | null;
  budgetCents?: number | null;
  organizerParticipates: boolean;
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
export function createSecretSanta({ db, random = cryptoRandom }: SantaDeps) {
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

  return {
    async createGroup(userId: string, input: NewGroup) {
      return db.transaction(async (tx) => {
        const [group] = await tx
          .insert(groups)
          .values({
            name: input.name,
            exchangeDate: input.exchangeDate ?? null,
            budgetCents: input.budgetCents ?? null,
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
        .select({ userId: users.id, displayName: users.displayName })
        .from(assignments)
        .innerJoin(participations, eq(participations.id, assignments.receiverId))
        .innerJoin(users, eq(users.id, participations.userId))
        .where(eq(assignments.giverId, me.id));
      return row ?? null;
    },
  };
}

export type SecretSanta = ReturnType<typeof createSecretSanta>;
