import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/**
 * Copie locale des comptes Neon Auth (schéma `neon_auth`), créée à la première visite :
 * les données de l'application la référencent. `id` est celui du compte Neon Auth.
 */
export const users = pgTable("users", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const groupStatus = pgEnum("group_status", ["open", "drawn"]);

/** Un Secret Santa : créé par un organisateur, tiré au sort une seule fois. */
export const groups = pgTable("groups", {
  id: id(),
  name: text("name").notNull(),
  exchangeDate: date("exchange_date"),
  /** Budget indicatif en centimes d'euro. */
  budgetCents: integer("budget_cents"),
  organizerId: text("organizer_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  organizerParticipates: boolean("organizer_participates").notNull(),
  status: groupStatus("status").notNull().default("open"),
  /** Jeton du lien d'invitation partageable ; régénérable. */
  inviteToken: text("invite_token").notNull().unique(),
  drawnAt: timestamp("drawn_at", { withTimezone: true }),
  /** Période proposée pour la soirée ; nulle tant que l'organisateur ne l'a pas ouverte. */
  partyStart: date("party_start"),
  partyEnd: date("party_end"),
  createdAt: createdAt(),
});

/** Appartenance d'un utilisateur à un groupe en tant que participant au tirage. */
export const participations = pgTable(
  "participations",
  {
    id: id(),
    groupId: text("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    joinedAt: createdAt(),
  },
  (t) => [unique("participations_group_user_uq").on(t.groupId, t.userId)],
);

export const invitationStatus = pgEnum("invitation_status", [
  "pending",
  "accepted",
  "cancelled",
]);

/** Invitation envoyée par e-mail par l'organisateur. */
export const emailInvitations = pgTable(
  "email_invitations",
  {
    id: id(),
    groupId: text("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    token: text("token").notNull().unique(),
    status: invitationStatus("status").notNull().default("pending"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("email_invitations_group_idx").on(t.groupId)],
);

/** « giver » ne doit pas tirer « excluded » (relation orientée). */
export const exclusions = pgTable(
  "exclusions",
  {
    id: id(),
    groupId: text("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    giverId: text("giver_id")
      .notNull()
      .references(() => participations.id, { onDelete: "cascade" }),
    excludedId: text("excluded_id")
      .notNull()
      .references(() => participations.id, { onDelete: "cascade" }),
  },
  (t) => [
    unique("exclusions_pair_uq").on(t.giverId, t.excludedId),
    check("exclusions_not_self", sql`${t.giverId} <> ${t.excludedId}`),
  ],
);

/** Résultat du tirage : chaque participant offre à exactement un autre. */
export const assignments = pgTable(
  "assignments",
  {
    id: id(),
    groupId: text("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    giverId: text("giver_id")
      .notNull()
      .unique()
      .references(() => participations.id, { onDelete: "cascade" }),
    receiverId: text("receiver_id")
      .notNull()
      .unique()
      .references(() => participations.id, { onDelete: "cascade" }),
  },
  (t) => [check("assignments_not_self", sql`${t.giverId} <> ${t.receiverId}`)],
);

/** Idée de cadeau dans la liste de souhaits d'un participant, pour un groupe. */
export const wishlistItems = pgTable(
  "wishlist_items",
  {
    id: id(),
    participationId: text("participation_id")
      .notNull()
      .references(() => participations.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    url: text("url"),
    note: text("note"),
    position: integer("position").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("wishlist_items_participation_idx").on(t.participationId)],
);

/** Jour où un participant est libre pour la soirée (seuls les jours libres sont stockés). */
export const availabilities = pgTable(
  "availabilities",
  {
    id: id(),
    participationId: text("participation_id")
      .notNull()
      .references(() => participations.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
  },
  (t) => [unique("availabilities_participation_day_uq").on(t.participationId, t.day)],
);

export const feedbackKind =pgEnum("feedback_kind", ["idee", "bug", "autre"]);

/** Avis envoyé depuis le bouton « Un avis ? » ; visiteurs anonymes acceptés. */
export const feedback = pgTable(
  "feedback",
  {
    id: id(),
    kind: feedbackKind("kind").notNull(),
    message: text("message").notNull(),
    /** Page d'où l'avis a été envoyé (chemin, sans paramètres). */
    page: text("page"),
    /** Auteur s'il était connecté ; conservé anonyme si le compte disparaît. */
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    /** L'auteur accepte d'être recontacté à l'adresse de son compte. */
    contactOk: boolean("contact_ok").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("feedback_created_at_idx").on(t.createdAt)],
);
