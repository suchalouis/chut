export type SantaErrorCode =
  | "group_not_found"
  | "invalid_group"
  | "invalid_invite"
  | "not_organizer"
  | "not_member"
  | "already_member"
  | "group_locked"
  | "invalid_exclusion"
  | "not_enough_participants"
  | "draw_impossible"
  | "invalid_wishlist_item"
  | "wishlist_item_not_found"
  | "too_many_invitations"
  | "invalid_feedback"
  | "invalid_party_window"
  | "invalid_availability";

/** Erreur métier : l'opération est refusée pour une raison connue. */
export class SantaError extends Error {
  constructor(public readonly code: SantaErrorCode) {
    super(code);
    this.name = "SantaError";
  }
}
