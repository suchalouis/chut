import "server-only";
import { getDb } from "@/db/client";
import { createSecretSanta, type SantaErrorCode, type SecretSanta } from "@/santa";
import { getEmailSender } from "./email";

let santa: SecretSanta | undefined;

/** Module domaine branché sur la base de l'application. */
export function getSanta(): SecretSanta {
  santa ??= createSecretSanta({
    db: getDb(),
    mailer: getEmailSender(),
    appUrl: (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  });
  return santa;
}

const MESSAGES: Record<SantaErrorCode, string> = {
  group_not_found: "Ce groupe n'existe pas.",
  invalid_group: "Vérifiez le nom du groupe et le budget.",
  invalid_invite: "Ce lien d'invitation n'est pas valide. Demandez-en un nouveau à l'organisateur.",
  not_organizer: "Seul l'organisateur peut faire cela.",
  not_member: "Vous ne faites pas partie de ce groupe.",
  already_member: "Vous faites déjà partie de ce groupe.",
  group_locked: "Le tirage a déjà eu lieu : le groupe ne peut plus être modifié.",
  invalid_exclusion: "Une personne ne peut pas s'exclure elle-même.",
  not_enough_participants: "Il faut au moins 3 participants pour lancer le tirage.",
  draw_impossible:
    "Aucun tirage ne respecte toutes les exclusions. Supprimez-en quelques-unes puis réessayez.",
  invalid_wishlist_item:
    "Vérifiez l'idée : un titre est obligatoire et le lien doit commencer par http:// ou https://.",
  wishlist_item_not_found: "Cette idée n'existe plus.",
  too_many_invitations: "Vous pouvez inviter au plus 50 adresses à la fois.",
  invalid_feedback: "Écrivez votre message (2 000 caractères au plus) avant d'envoyer.",
  invalid_party_window: "La date de fin doit être après la date de début (62 jours maximum).",
  invalid_availability: "Ces dates ne font pas partie de la période proposée.",
};

export function santaErrorMessage(code: SantaErrorCode): string {
  return MESSAGES[code];
}
