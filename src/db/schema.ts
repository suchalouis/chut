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

/*
 * Tables d'authentification, au format attendu par Better Auth
 * (adaptateur Drizzle, noms au pluriel). Le mot de passe haché est stocké
 * dans `accounts` (fournisseur « credential »).
 */

/** Utilisateur de l'application ; `name` est son nom d'affichage. */
export const users = pgTable("users", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: id(),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const accounts = pgTable(
  "accounts",
  {
    id: id(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("accounts_user_idx").on(t.userId)],
);

/** Jetons temporaires (réinitialisation du mot de passe…). */
export const verifications = pgTable(
  "verifications",
  {
    id: id(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("verifications_identifier_idx").on(t.identifier)],
);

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
