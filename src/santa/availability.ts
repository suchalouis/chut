import { and, asc, eq, inArray, notInArray } from "drizzle-orm";
import { availabilities, groups, participations, users } from "@/db/schema";
import { renderEmail } from "./email-layout";
import { SantaError } from "./errors";
import { oneLine, type SantaMailer } from "./mailer";
import type { SantaDb } from ".";

export const MAX_PARTY_WINDOW_DAYS = 62;

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

function toTime(day: string): number | null {
  if (!ISO_DAY.test(day)) return null;
  const time = Date.parse(`${day}T00:00:00Z`);
  // Refuse « 2026-02-31 », que Date accepterait en le décalant.
  return Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== day ? null : time;
}

/** Tous les jours de `start` à `end` inclus (« YYYY-MM-DD »). */
export function daysBetween(start: string, end: string): string[] {
  const from = toTime(start);
  const to = toTime(end);
  if (from === null || to === null) return [];
  const days: string[] = [];
  for (let t = from; t <= to; t += DAY_MS) days.push(new Date(t).toISOString().slice(0, 10));
  return days;
}

export interface PartyMember {
  userId: string;
  name: string;
}

export interface RankedDay {
  day: string;
  available: string[];
  unavailable: string[];
}

/** Vendredi, samedi et dimanche : jours préférés pour départager deux dates. */
function isWeekend(day: string) {
  const d = new Date(`${day}T00:00:00Z`).getUTCDay();
  return d === 5 || d === 6 || d === 0;
}

/**
 * Classe les jours du plus au moins disponible. À égalité de présents, un jour
 * de week-end passe devant, puis le plus proche. Les jours sans personne sont écartés.
 */
export function rankDays(
  days: string[],
  members: PartyMember[],
  free: ReadonlyMap<string, ReadonlySet<string>>,
): RankedDay[] {
  return days
    .map((day) => ({
      day,
      available: members.filter((m) => free.get(m.userId)?.has(day)).map((m) => m.name),
      unavailable: members.filter((m) => !free.get(m.userId)?.has(day)).map((m) => m.name),
    }))
    .filter((d) => d.available.length > 0)
    .sort(
      (a, b) =>
        b.available.length - a.available.length ||
        Number(isWeekend(b.day)) - Number(isWeekend(a.day)) ||
        a.day.localeCompare(b.day),
    );
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** « 2026-12-26 » → « samedi 26 décembre » (avec l'année si demandée). */
function dayLabel(day: string, withYear = false) {
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: withYear ? "numeric" : undefined,
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
}

/** Disponibilités pour la soirée et choix de la date commune. */
export function availabilityOperations({
  db,
  mailer,
  appUrl,
}: {
  db: SantaDb;
  mailer: SantaMailer;
  appUrl: string;
}) {
  async function loadGroup(groupId: string) {
    const [group] = await db.select().from(groups).where(eq(groups.id, groupId));
    if (!group) throw new SantaError("group_not_found");
    return group;
  }

  async function requireOrganizer(userId: string, groupId: string) {
    const group = await loadGroup(groupId);
    if (group.organizerId !== userId) throw new SantaError("not_organizer");
    return group;
  }

  async function recipientsOf(groupId: string) {
    return db
      .select({ email: users.email, name: users.name })
      .from(participations)
      .innerJoin(users, eq(users.id, participations.userId))
      .where(eq(participations.groupId, groupId));
  }

  return {
    /** Ouvre (ou modifie) la période proposée pour la soirée. */
    async setPartyWindow(userId: string, groupId: string, input: { start: string; end: string }) {
      await requireOrganizer(userId, groupId);
      const days = daysBetween(input.start, input.end);
      if (days.length === 0 || days.length > MAX_PARTY_WINDOW_DAYS) {
        throw new SantaError("invalid_party_window");
      }
      await db.transaction(async (tx) => {
        await tx
          .update(groups)
          .set({ partyStart: input.start, partyEnd: input.end })
          .where(eq(groups.id, groupId));
        // Les jours devenus hors période n'ont plus de sens.
        const ids = tx
          .select({ id: participations.id })
          .from(participations)
          .where(eq(participations.groupId, groupId));
        await tx
          .delete(availabilities)
          .where(
            and(inArray(availabilities.participationId, ids), notInArray(availabilities.day, days)),
          );
      });
    },

    /** Remplace les jours où l'utilisateur est libre. */
    async setMyAvailability(userId: string, groupId: string, days: string[]) {
      const group = await loadGroup(groupId);
      if (!group.partyStart || !group.partyEnd) throw new SantaError("invalid_availability");
      const allowed = new Set(daysBetween(group.partyStart, group.partyEnd));
      const unique = [...new Set(days)];
      if (unique.some((d) => !allowed.has(d))) throw new SantaError("invalid_availability");

      await db.transaction(async (tx) => {
        const [me] = await tx
          .select({ id: participations.id })
          .from(participations)
          .where(and(eq(participations.groupId, groupId), eq(participations.userId, userId)));
        if (!me) throw new SantaError("not_member");
        await tx.delete(availabilities).where(eq(availabilities.participationId, me.id));
        if (unique.length > 0) {
          await tx
            .insert(availabilities)
            .values(unique.map((day) => ({ participationId: me.id, day })));
        }
      });
    },

    /**
     * Période, jours libres de l'utilisateur et classement des dates, pour un
     * membre ou l'organisateur. `null` tant que la période n'est pas ouverte.
     */
    async getAvailability(userId: string, groupId: string) {
      const group = await loadGroup(groupId);
      const members = await db
        .select({ participationId: participations.id, userId: users.id, name: users.name })
        .from(participations)
        .innerJoin(users, eq(users.id, participations.userId))
        .where(eq(participations.groupId, groupId))
        .orderBy(asc(participations.joinedAt));
      const isOrganizer = group.organizerId === userId;
      if (!isOrganizer && !members.some((m) => m.userId === userId)) {
        throw new SantaError("not_member");
      }
      if (!group.partyStart || !group.partyEnd) return null;

      const rows = await db
        .select({ participationId: availabilities.participationId, day: availabilities.day })
        .from(availabilities)
        .where(
          inArray(
            availabilities.participationId,
            members.map((m) => m.participationId),
          ),
        );
      const byParticipation = new Map<string, Set<string>>();
      for (const r of rows) {
        byParticipation.set(r.participationId, (byParticipation.get(r.participationId) ?? new Set()).add(r.day));
      }
      const free = new Map(
        members.map((m) => [m.userId, byParticipation.get(m.participationId) ?? new Set<string>()]),
      );
      // Qui n'a coché aucun jour n'a pas répondu : il ne pèse pas sur le classement.
      const responders = members.filter((m) => free.get(m.userId)!.size > 0);
      const allDays = daysBetween(group.partyStart, group.partyEnd);

      return {
        start: group.partyStart,
        end: group.partyEnd,
        days: allDays,
        myDays: [...(free.get(userId) ?? [])].sort(),
        /** Pour chaque jour, combien d'autres participants sont libres (jours à 0 omis). */
        othersFree: Object.fromEntries(
          allDays
            .map((day) => [day, members.filter((m) => m.userId !== userId && free.get(m.userId)!.has(day)).length] as const)
            .filter(([, n]) => n > 0),
        ),
        /** Pour chaque jour, les noms des participants libres, soi compris (jours vides omis). */
        freeByDay: Object.fromEntries(
          allDays
            .map((day) => [day, members.filter((m) => free.get(m.userId)!.has(day)).map((m) => m.name)] as const)
            .filter(([, names]) => names.length > 0),
        ),
        memberCount: members.length,
        respondedCount: responders.length,
        waiting: members.filter((m) => free.get(m.userId)!.size === 0).map((m) => m.name),
        ranking: rankDays(allDays, responders, free).slice(0, 3),
        confirmedDate: group.exchangeDate,
      };
    },

    /** Fixe la date de la soirée et prévient les participants. */
    async confirmPartyDate(userId: string, groupId: string, day: string) {
      const group = await requireOrganizer(userId, groupId);
      if (!group.partyStart || !group.partyEnd) throw new SantaError("invalid_availability");
      if (!daysBetween(group.partyStart, group.partyEnd).includes(day)) {
        throw new SantaError("invalid_availability");
      }
      await db.update(groups).set({ exchangeDate: day }).where(eq(groups.id, groupId));

      const [organizer] = await db
        .select({ name: users.name })
        .from(users)
        .where(eq(users.id, group.organizerId));
      const recipients = await recipientsOf(groupId);
      const label = dayLabel(day);
      const detail = [
        `${capitalize(dayLabel(day, true))}`,
        group.budgetCents === null
          ? null
          : `Budget : ${new Intl.NumberFormat("fr-FR", {
              style: "currency",
              currency: "EUR",
              minimumFractionDigits: group.budgetCents % 100 === 0 ? 0 : 2,
            }).format(group.budgetCents / 100)}`,
      ]
        .filter(Boolean)
        .join(" · ");
      const organizerName = organizer?.name ?? "L'organisateur";
      await Promise.allSettled(
        recipients.map((r) =>
          mailer.send({
            to: r.email,
            subject: oneLine(`Rendez-vous le ${label} pour « ${group.name} »`),
            ...renderEmail({
              greeting: `Bonjour ${r.name},`,
              title: `Rendez-vous le ${label} !`,
              summary: { label: group.name, detail },
              paragraphs: [
                `${organizerName} a fixé la date de la soirée : c'est celle qui arrange le plus de monde. Notez-la dans votre agenda.`,
                `Le lieu et l'heure seront précisés par ${organizerName}.`,
              ],
              action: { label: "Voir le groupe", url: `${appUrl}/groupes/${groupId}` },
              note: "Chut… n'oubliez pas votre cadeau !",
            }),
          }),
        ),
      );
    },

    /** Relance par e-mail ceux qui n'ont pas encore indiqué leurs disponibilités. */
    async remindWaiting(userId: string, groupId: string) {
      const group = await requireOrganizer(userId, groupId);
      if (!group.partyStart || !group.partyEnd || group.exchangeDate) {
        throw new SantaError("invalid_availability");
      }
      const answered = db
        .select({ id: availabilities.participationId })
        .from(availabilities);
      const waiting = await db
        .select({ email: users.email, name: users.name })
        .from(participations)
        .innerJoin(users, eq(users.id, participations.userId))
        .where(and(eq(participations.groupId, groupId), notInArray(participations.id, answered)));
      await Promise.allSettled(
        waiting.map((r) =>
          mailer.send({
            to: r.email,
            subject: oneLine(`Quand êtes-vous libre pour « ${group.name} » ?`),
            ...renderEmail({
              greeting: `Bonjour ${r.name},`,
              title: "Indiquez vos disponibilités",
              paragraphs: [
                `L'organisateur cherche la date de la soirée « ${group.name} » et attend votre réponse.`,
                "Cochez les jours où vous êtes libre : cela prend une minute.",
              ],
              action: { label: "Indiquer mes disponibilités", url: `${appUrl}/groupes/${groupId}` },
              note: "Chut… ce rappel ne part qu'à ceux qui n'ont pas encore répondu.",
            }),
          }),
        ),
      );
      return waiting.length;
    },
  };
}
