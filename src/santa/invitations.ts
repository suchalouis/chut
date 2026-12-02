import { and, eq, gt, inArray } from "drizzle-orm";
import { emailInvitations, groups, participations, users } from "@/db/schema";
import { formatBudget, formatDate } from "@/lib/format";
import { renderEmail } from "./email-layout";
import { SantaError } from "./errors";
import { oneLine, type SantaMailer } from "./mailer";
import type { SantaDb, Tx } from ".";

export const INVITATION_VALIDITY_DAYS = 14;
export const MAX_INVITATIONS_PER_REQUEST = 50;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface InvitationResult {
  invited: string[];
  alreadyMember: string[];
  alreadyInvited: string[];
  invalid: string[];
  failed: string[];
}

/** Découpe une saisie libre (virgules, points-virgules, espaces, lignes) en adresses uniques. */
export function parseEmailList(raw: string): string[] {
  const emails = raw
    .split(/[\s,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return [...new Set(emails)];
}

interface Deps {
  db: SantaDb;
  mailer: SantaMailer;
  appUrl: string;
  now: () => Date;
  lockOpenGroupAsOrganizer: (tx: Tx, userId: string, groupId: string) => Promise<typeof groups.$inferSelect>;
}

function newToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Buffer.from(bytes).toString("base64url");
}

function formatInviteEmail(input: {
  organizerName: string;
  groupName: string;
  exchangeDate: string | null;
  budgetCents: number | null;
  url: string;
}) {
  const date = formatDate(input.exchangeDate);
  const budget = formatBudget(input.budgetCents);
  const details = [date && `Échange le ${date}`, budget && `budget de ${budget}`]
    .filter(Boolean)
    .join(", ");
  return {
    subject: oneLine(`${input.organizerName} vous invite au Secret Santa « ${input.groupName} »`),
    ...renderEmail({
      greeting: "Bonjour,",
      title: `${input.organizerName} vous invite à son Secret Santa « ${input.groupName} »`,
      paragraphs: [
        `${input.organizerName} vous invite à participer au Secret Santa « ${input.groupName} ».`,
        `${details ? `${details}. ` : ""}Rejoignez le groupe pour participer au tirage et ajouter vos idées de cadeaux.`,
      ],
      action: { label: "Rejoindre le groupe", url: input.url },
      note: `Ce lien est valable ${INVITATION_VALIDITY_DAYS} jours. Si vous ne connaissez pas cette personne, ignorez simplement cet e-mail.`,
    }),
  };
}

/** Invitations envoyées par e-mail par l'organisateur. */
export function invitationOperations({ db, mailer, appUrl, now, lockOpenGroupAsOrganizer }: Deps) {
  /** Invitation encore utilisable, avec son groupe. */
  async function usableInvitation(q: SantaDb | Tx, token: string, lock = false) {
    const query = q
      .select({ invitation: emailInvitations, group: groups })
      .from(emailInvitations)
      .innerJoin(groups, eq(groups.id, emailInvitations.groupId))
      .where(
        and(
          eq(emailInvitations.token, token),
          eq(emailInvitations.status, "pending"),
          gt(emailInvitations.expiresAt, now()),
        ),
      );
    const [row] = await (lock ? query.for("update") : query);
    if (!row) throw new SantaError("invalid_invite");
    return row;
  }

  return {
    /**
     * Invite des personnes par e-mail. Les adresses invalides, déjà membres ou
     * déjà invitées sont signalées sans bloquer les autres.
     */
    async inviteByEmail(userId: string, groupId: string, emails: string[]): Promise<InvitationResult> {
      if (emails.length > MAX_INVITATIONS_PER_REQUEST) throw new SantaError("too_many_invitations");
      const result: InvitationResult = {
        invited: [],
        alreadyMember: [],
        alreadyInvited: [],
        invalid: [],
        failed: [],
      };
      const normalized = [...new Set(emails.map((e) => e.trim().toLowerCase()).filter(Boolean))];
      const valid = normalized.filter((e) => {
        if (EMAIL_PATTERN.test(e) && e.length <= 254) return true;
        result.invalid.push(e);
        return false;
      });

      const created = await db.transaction(async (tx) => {
        const group = await lockOpenGroupAsOrganizer(tx, userId, groupId);
        if (valid.length === 0) return { group, rows: [] };

        const members = new Set(
          (
            await tx
              .select({ email: users.email })
              .from(participations)
              .innerJoin(users, eq(users.id, participations.userId))
              .where(eq(participations.groupId, groupId))
          ).map((m) => m.email.toLowerCase()),
        );
        const pending = new Set(
          (
            await tx
              .select({ email: emailInvitations.email })
              .from(emailInvitations)
              .where(
                and(
                  eq(emailInvitations.groupId, groupId),
                  eq(emailInvitations.status, "pending"),
                  gt(emailInvitations.expiresAt, now()),
                  inArray(emailInvitations.email, valid),
                ),
              )
          ).map((p) => p.email),
        );

        const toInvite = valid.filter((e) => {
          if (members.has(e)) result.alreadyMember.push(e);
          else if (pending.has(e)) result.alreadyInvited.push(e);
          else return true;
          return false;
        });
        if (toInvite.length === 0) return { group, rows: [] };

        const expiresAt = new Date(now().getTime() + INVITATION_VALIDITY_DAYS * 24 * 3600 * 1000);
        const rows = await tx
          .insert(emailInvitations)
          .values(toInvite.map((email) => ({ groupId, email, token: newToken(), expiresAt })))
          .returning();
        return { group, rows };
      });

      if (created.rows.length > 0) {
        const [organizer] = await db
          .select({ name: users.name })
          .from(users)
          .where(eq(users.id, created.group.organizerId));
        // Envoi après la transaction : une invitation non envoyée est supprimée.
        await Promise.all(
          created.rows.map(async (invitation) => {
            try {
              await mailer.send({
                to: invitation.email,
                ...formatInviteEmail({
                  organizerName: organizer?.name ?? "Un organisateur",
                  groupName: created.group.name,
                  exchangeDate: created.group.exchangeDate,
                  budgetCents: created.group.budgetCents,
                  url: `${appUrl}/invitation/${invitation.token}`,
                }),
              });
              result.invited.push(invitation.email);
            } catch {
              await db.delete(emailInvitations).where(eq(emailInvitations.id, invitation.id));
              result.failed.push(invitation.email);
            }
          }),
        );
      }
      return result;
    },

    /** Invitations en attente et non expirées d'un groupe (organisateur uniquement). */
    async listPendingInvitations(userId: string, groupId: string) {
      const [group] = await db.select().from(groups).where(eq(groups.id, groupId));
      if (!group) throw new SantaError("group_not_found");
      if (group.organizerId !== userId) throw new SantaError("not_organizer");
      return db
        .select({ id: emailInvitations.id, email: emailInvitations.email, expiresAt: emailInvitations.expiresAt })
        .from(emailInvitations)
        .where(
          and(
            eq(emailInvitations.groupId, groupId),
            eq(emailInvitations.status, "pending"),
            gt(emailInvitations.expiresAt, now()),
          ),
        )
        .orderBy(emailInvitations.createdAt);
    },

    async cancelInvitation(userId: string, invitationId: string) {
      const [row] = await db
        .select({ organizerId: groups.organizerId })
        .from(emailInvitations)
        .innerJoin(groups, eq(groups.id, emailInvitations.groupId))
        .where(eq(emailInvitations.id, invitationId));
      if (!row) throw new SantaError("invalid_invite");
      if (row.organizerId !== userId) throw new SantaError("not_organizer");
      await db
        .update(emailInvitations)
        .set({ status: "cancelled" })
        .where(and(eq(emailInvitations.id, invitationId), eq(emailInvitations.status, "pending")));
    },

    /** Aperçu d'une invitation par e-mail, affiché avant de l'accepter. */
    async previewEmailInvite(token: string) {
      const { invitation, group } = await usableInvitation(db, token);
      const [organizer] = await db
        .select({ name: users.name })
        .from(users)
        .where(eq(users.id, group.organizerId));
      return {
        groupId: group.id,
        name: group.name,
        exchangeDate: group.exchangeDate,
        budgetCents: group.budgetCents,
        status: group.status,
        organizerName: organizer?.name ?? "",
        email: invitation.email,
      };
    },

    /** Accepte l'invitation : l'utilisateur rejoint le groupe, l'invitation est consommée. */
    async acceptEmailInvite(userId: string, token: string) {
      return db.transaction(async (tx) => {
        const { invitation, group } = await usableInvitation(tx, token, true);
        const [locked] = await tx.select().from(groups).where(eq(groups.id, group.id)).for("update");
        if (locked.status !== "open") throw new SantaError("group_locked");
        await tx.insert(participations).values({ groupId: group.id, userId }).onConflictDoNothing();
        await tx
          .update(emailInvitations)
          .set({ status: "accepted" })
          .where(eq(emailInvitations.id, invitation.id));
        return { groupId: group.id };
      });
    },
  };
}
