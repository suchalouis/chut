import { and, asc, desc, eq, gt, lt, max } from "drizzle-orm";
import { assignments, participations, wishlistItems } from "@/db/schema";
import { SantaError } from "./errors";
import type { SantaDb } from ".";

export const MAX_WISH_TITLE_LENGTH = 200;
export const MAX_WISH_NOTE_LENGTH = 1000;
const MAX_URL_LENGTH = 2000;

export interface WishInput {
  title: string;
  url?: string | null;
  note?: string | null;
}

export interface Wish {
  id: string;
  title: string;
  url: string | null;
  note: string | null;
}

/** Nettoie et valide une idée de cadeau ; seuls les liens http(s) sont acceptés. */
function validateWish(input: WishInput) {
  const title = input.title.trim();
  const url = input.url?.trim() || null;
  const note = input.note?.trim() || null;
  if (title.length === 0 || title.length > MAX_WISH_TITLE_LENGTH) {
    throw new SantaError("invalid_wishlist_item");
  }
  if (note && note.length > MAX_WISH_NOTE_LENGTH) throw new SantaError("invalid_wishlist_item");
  if (url) {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      throw new SantaError("invalid_wishlist_item");
    }
    if (!["http:", "https:"].includes(parsed.protocol) || url.length > MAX_URL_LENGTH) {
      throw new SantaError("invalid_wishlist_item");
    }
  }
  return { title, url, note };
}

const wishColumns = {
  id: wishlistItems.id,
  title: wishlistItems.title,
  url: wishlistItems.url,
  note: wishlistItems.note,
};

/**
 * Listes de souhaits : chaque participant gère la sienne (avant comme après
 * le tirage) et ne peut lire que celle de la personne qu'il a tirée.
 */
export function wishlistOperations(db: SantaDb) {
  async function myParticipationId(userId: string, groupId: string) {
    const [p] = await db
      .select({ id: participations.id })
      .from(participations)
      .where(and(eq(participations.groupId, groupId), eq(participations.userId, userId)));
    if (!p) throw new SantaError("not_member");
    return p.id;
  }

  /** L'idée, si elle appartient à l'utilisateur. */
  async function ownedWish(userId: string, itemId: string) {
    const [item] = await db
      .select({ id: wishlistItems.id, participationId: wishlistItems.participationId, position: wishlistItems.position })
      .from(wishlistItems)
      .innerJoin(participations, eq(participations.id, wishlistItems.participationId))
      .where(and(eq(wishlistItems.id, itemId), eq(participations.userId, userId)));
    if (!item) throw new SantaError("wishlist_item_not_found");
    return item;
  }

  function listOf(participationId: string): Promise<Wish[]> {
    return db
      .select(wishColumns)
      .from(wishlistItems)
      .where(eq(wishlistItems.participationId, participationId))
      .orderBy(asc(wishlistItems.position));
  }

  return {
    async getMyWishlist(userId: string, groupId: string) {
      return listOf(await myParticipationId(userId, groupId));
    },

    async addWishlistItem(userId: string, groupId: string, input: WishInput): Promise<Wish> {
      const wish = validateWish(input);
      const participationId = await myParticipationId(userId, groupId);
      return db.transaction(async (tx) => {
        const [{ last }] = await tx
          .select({ last: max(wishlistItems.position) })
          .from(wishlistItems)
          .where(eq(wishlistItems.participationId, participationId));
        const [item] = await tx
          .insert(wishlistItems)
          .values({ ...wish, participationId, position: (last ?? -1) + 1 })
          .returning(wishColumns);
        return item;
      });
    },

    async updateWishlistItem(userId: string, itemId: string, input: WishInput) {
      const wish = validateWish(input);
      await ownedWish(userId, itemId);
      await db.update(wishlistItems).set(wish).where(eq(wishlistItems.id, itemId));
    },

    async removeWishlistItem(userId: string, itemId: string) {
      await ownedWish(userId, itemId);
      await db.delete(wishlistItems).where(eq(wishlistItems.id, itemId));
    },

    /** Échange l'idée avec sa voisine du dessus ou du dessous. */
    async moveWishlistItem(userId: string, itemId: string, direction: "up" | "down") {
      const item = await ownedWish(userId, itemId);
      await db.transaction(async (tx) => {
        const [neighbor] = await tx
          .select({ id: wishlistItems.id, position: wishlistItems.position })
          .from(wishlistItems)
          .where(
            and(
              eq(wishlistItems.participationId, item.participationId),
              direction === "up"
                ? lt(wishlistItems.position, item.position)
                : gt(wishlistItems.position, item.position),
            ),
          )
          .orderBy(direction === "up" ? desc(wishlistItems.position) : asc(wishlistItems.position))
          .limit(1);
        if (!neighbor) return;
        await tx.update(wishlistItems).set({ position: neighbor.position }).where(eq(wishlistItems.id, item.id));
        await tx.update(wishlistItems).set({ position: item.position }).where(eq(wishlistItems.id, neighbor.id));
      });
    },

    /** Liste de la personne tirée, ou `null` si le tirage n'a pas encore eu lieu. */
    async getRecipientWishlist(userId: string, groupId: string) {
      const me = await myParticipationId(userId, groupId);
      const [assignment] = await db
        .select({ receiverId: assignments.receiverId })
        .from(assignments)
        .where(eq(assignments.giverId, me));
      return assignment ? listOf(assignment.receiverId) : null;
    },
  };
}
