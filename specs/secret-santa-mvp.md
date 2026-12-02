# Spec — Secret Santa (MVP)

> Statut : `ready-for-agent` (à publier dans le tracker une fois `/setup-matt-pocock-skills` exécuté)

## Problem Statement

Organiser un Secret Santa entre amis, en famille ou entre collègues est fastidieux : il faut tirer au sort des noms sans que personne ne se tire lui-même, éviter certains tirages (conjoints, personnes du même foyer), garder le secret même pour l'organisateur, rappeler le budget et la date, et aider chacun à trouver une idée de cadeau. Les papiers dans un chapeau ne gèrent pas les contraintes, ne fonctionnent pas à distance et ne permettent pas de partager des idées de cadeaux.

## Solution

Une application web publique, en français, où chacun crée un compte (e-mail et mot de passe). Un utilisateur peut créer un groupe de Secret Santa avec un nom, une date d'échange et un budget indicatif, puis inviter des participants par lien partageable ou par e-mail. L'organisateur choisit s'il participe au tirage. Avant le tirage, il définit des exclusions. Le tirage respecte toutes les contraintes, ou signale clairement qu'il est impossible. Une fois connecté, chaque participant voit uniquement la personne qu'il a tirée, ainsi que la liste de souhaits de cette personne. Chacun peut remplir sa propre liste de souhaits.

## User Stories

### Compte

1. En tant que visiteur, je veux créer un compte avec mon e-mail et un mot de passe, afin de pouvoir organiser ou rejoindre des Secret Santa.
2. En tant que visiteur, je veux renseigner un nom d'affichage à l'inscription, afin que les autres participants me reconnaissent.
3. En tant que visiteur, je veux être prévenu si l'e-mail est déjà utilisé, afin de me connecter plutôt que de recréer un compte.
4. En tant que visiteur, je veux que mon mot de passe respecte une longueur minimale, afin que mon compte soit protégé.
5. En tant qu'utilisateur, je veux me connecter avec mon e-mail et mon mot de passe, afin d'accéder à mes groupes.
6. En tant qu'utilisateur, je veux un message d'erreur générique en cas d'identifiants invalides, afin de ne pas révéler quels e-mails sont inscrits.
7. En tant qu'utilisateur, je veux demander la réinitialisation de mon mot de passe par e-mail, afin de récupérer l'accès à mon compte si je l'ai oublié.
8. En tant qu'utilisateur, je veux que le lien de réinitialisation expire et ne serve qu'une fois, afin qu'il ne puisse pas être réutilisé par quelqu'un d'autre.
9. En tant qu'utilisateur, je veux me déconnecter, afin de protéger mon compte sur un appareil partagé.
10. En tant qu'utilisateur, je veux modifier mon nom d'affichage, afin de corriger une erreur.

### Groupes

11. En tant qu'utilisateur, je veux créer un groupe avec un nom, afin d'organiser un Secret Santa.
12. En tant qu'organisateur, je veux indiquer une date d'échange, afin que les participants sachent quand offrir leur cadeau.
13. En tant qu'organisateur, je veux indiquer un budget indicatif, afin que les cadeaux soient d'une valeur comparable.
14. En tant qu'organisateur, je veux choisir si je participe moi-même au tirage, afin de pouvoir organiser pour d'autres sans y prendre part.
15. En tant qu'organisateur, je veux modifier le nom, la date et le budget du groupe, afin de corriger ou d'ajuster les informations.
16. En tant qu'utilisateur, je veux voir la liste des groupes que j'organise ou auxquels je participe, afin de m'y retrouver si j'en ai plusieurs.
17. En tant que participant, je veux voir le nom, la date, le budget et la liste des participants de mon groupe, afin de savoir qui fait partie de l'échange.
18. En tant qu'organisateur, je veux supprimer un groupe, afin de nettoyer un événement annulé ou terminé.

### Invitations

19. En tant qu'organisateur, je veux générer un lien d'invitation partageable, afin de l'envoyer par la messagerie de mon choix.
20. En tant qu'organisateur, je veux régénérer le lien d'invitation, afin d'invalider l'ancien s'il a circulé trop largement.
21. En tant qu'organisateur, je veux inviter des personnes en saisissant leurs e-mails, afin que l'app leur envoie directement une invitation.
22. En tant qu'organisateur, je veux voir les invitations par e-mail en attente, afin de savoir qui n'a pas encore rejoint le groupe.
23. En tant qu'organisateur, je veux annuler une invitation en attente, afin de corriger une erreur d'adresse.
24. En tant que personne invitée sans compte, je veux pouvoir créer un compte depuis le lien d'invitation, puis rejoindre automatiquement le groupe.
25. En tant que personne invitée avec un compte, je veux rejoindre le groupe en un clic après connexion.
26. En tant qu'utilisateur, je veux être informé si un lien d'invitation est invalide ou expiré, afin de demander un nouveau lien à l'organisateur.
27. En tant que participant, je veux ne pas pouvoir rejoindre deux fois le même groupe, afin de ne pas fausser le tirage.
28. En tant que personne invitée, je veux ne plus pouvoir rejoindre un groupe dont le tirage a déjà eu lieu, afin de ne pas perturber l'échange.

### Gestion des participants

29. En tant qu'organisateur, je veux retirer un participant avant le tirage, afin de gérer un désistement.
30. En tant que participant, je veux quitter un groupe avant le tirage, afin de me désister.

### Exclusions

31. En tant qu'organisateur, je veux interdire qu'un participant tire un autre participant donné, afin d'éviter par exemple qu'un conjoint tire son conjoint.
32. En tant qu'organisateur, je veux pouvoir rendre une exclusion réciproque, afin de ne pas devoir la saisir dans les deux sens.
33. En tant qu'organisateur, je veux voir et supprimer les exclusions existantes, afin de les corriger.
34. En tant qu'organisateur, je veux ne pas pouvoir créer une exclusion d'un participant envers lui-même, puisque cela n'a pas de sens.
35. En tant qu'organisateur, je veux que les exclusions d'un participant retiré soient supprimées avec lui, afin de garder des contraintes cohérentes.

### Tirage

36. En tant qu'organisateur, je veux lancer le tirage quand tout le monde a rejoint, afin d'attribuer à chacun la personne à qui offrir un cadeau.
37. En tant qu'organisateur, je veux ne pas pouvoir lancer le tirage avec moins de trois participants, afin que le secret reste réel.
38. En tant que participant, je veux être certain de ne jamais me tirer moi-même.
39. En tant qu'organisateur, je veux que toutes les exclusions soient respectées par le tirage.
40. En tant qu'organisateur, je veux être prévenu clairement si les exclusions rendent le tirage impossible, afin de les assouplir.
41. En tant que participant, je veux que chaque personne reçoive exactement un cadeau et en offre exactement un, afin que personne ne soit oublié.
42. En tant qu'organisateur, je veux que le groupe soit verrouillé après le tirage (plus d'ajout, de retrait ni d'exclusion), afin que le tirage reste valide.
43. En tant qu'organisateur, je veux ne pas voir qui a tiré qui, afin de pouvoir participer moi aussi sans connaître le secret.
44. En tant que participant, je veux recevoir un e-mail m'informant que le tirage a eu lieu, afin d'aller découvrir mon tirage.

### Révélation

45. En tant que participant, je veux voir, une fois connecté, uniquement la personne que j'ai tirée, afin de préparer son cadeau.
46. En tant que participant, je veux voir la date et le budget à côté de mon tirage, afin d'avoir toutes les informations au même endroit.
47. En tant que participant, je veux ne jamais pouvoir accéder au tirage d'un autre participant, afin que le secret soit préservé.
48. En tant que participant, je veux voir un message clair si le tirage n'a pas encore eu lieu.

### Listes de souhaits

49. En tant que participant, je veux ajouter des idées de cadeaux à ma liste de souhaits pour un groupe, afin d'aider la personne qui m'a tiré.
50. En tant que participant, je veux ajouter un lien et une note facultatifs à chaque idée, afin de préciser ce que je souhaite.
51. En tant que participant, je veux modifier, réordonner et supprimer mes idées, afin de garder ma liste à jour.
52. En tant que participant, je veux pouvoir modifier ma liste avant et après le tirage, afin de l'enrichir tant que l'échange n'a pas eu lieu.
53. En tant que participant, je veux voir la liste de souhaits de la personne que j'ai tirée, afin de choisir un cadeau qui lui plaira.
54. En tant que participant, je veux que ma liste ne soit visible que par moi et par la personne qui m'a tiré, afin de garder un élément de surprise et de discrétion.

### Sécurité et confidentialité

55. En tant qu'utilisateur, je veux que seuls les membres d'un groupe puissent en voir le contenu.
56. En tant qu'utilisateur, je veux que seules les actions d'organisation soient accessibles à l'organisateur du groupe.
57. En tant qu'utilisateur, je veux que les envois d'e-mails (invitations, réinitialisation) soient limités en fréquence, afin d'éviter les abus.

## Implementation Decisions

- **Stack** : Next.js (App Router) en TypeScript avec Tailwind. Drizzle ORM avec PostgreSQL partout : via Docker en développement, et un Postgres hébergé (Neon, Supabase…) en production. Resend pour les e-mails. Interface uniquement en français.
- **Module domaine « Secret Santa »** : un module profond unique, indépendant de Next.js et de la session HTTP, qui expose les cas d'usage : créer, modifier et supprimer un groupe ; générer ou régénérer le lien d'invitation ; inviter par e-mail ou annuler une invitation ; rejoindre ou quitter un groupe ; retirer un participant ; ajouter ou supprimer une exclusion ; lancer le tirage ; voir son tirage ; gérer sa liste de souhaits ; consulter la liste de la personne tirée. Chaque opération reçoit l'identifiant de l'utilisateur courant et applique elle-même les règles d'autorisation (membre, organisateur). La couche Next.js (routes, Server Actions) ne fait que traduire HTTP et session vers ce module.
- **Dépendances injectées dans le module domaine** : l'accès à la base, un expéditeur d'e-mails (interface), une source d'aléatoire (pour un tirage déterministe en test) et une horloge (pour l'expiration des invitations).
- **Algorithme de tirage** : interne au module domaine. Il produit une permutation sans point fixe qui respecte les exclusions orientées (A ne tire pas B). Il procède par backtracking sur un ordre mélangé aléatoirement, ce qui garantit de trouver une solution si elle existe et de détecter l'impossibilité. Le résultat est soit une liste d'attributions, soit une erreur « tirage impossible ».
- **Schéma de données (concepts)** :
  - **Utilisateur** : e-mail unique, hash du mot de passe, nom d'affichage.
  - **Groupe** : nom, date d'échange, budget indicatif, organisateur, indicateur « l'organisateur participe », statut ouvert ou tiré, jeton d'invitation.
  - **Participation** : utilisateur et groupe, unique par couple.
  - **Invitation par e-mail** : groupe, e-mail, jeton, expiration, statut.
  - **Exclusion** : groupe, participant qui tire, participant exclu.
  - **Attribution** : groupe, donneur, receveur, unique par donneur et par receveur.
  - **Idée de souhait** : participation, titre, lien facultatif, note facultative, position.
- **Authentification** : e-mail et mot de passe via la bibliothèque d'auth (Auth.js ou Better Auth). Mots de passe hachés (Argon2 ou bcrypt). Jetons de réinitialisation à usage unique, avec expiration.
- **Jetons** : jetons d'invitation et de réinitialisation aléatoires d'au moins 128 bits, jamais dérivés d'identifiants prévisibles.
- **Confidentialité du tirage** : aucune opération ne renvoie les attributions d'un autre participant, organisateur compris. L'organisateur ne dispose d'aucune vue d'ensemble des attributions.
- **Verrouillage** : après le tirage, le groupe passe au statut « tiré ». Les ajouts, retraits, exclusions et invitations sont alors refusés. Les listes de souhaits restent modifiables.

## Testing Decisions

- **Un bon test** vérifie uniquement le comportement observable via l'interface publique du module domaine (entrées, sorties, erreurs, effets visibles par d'autres cas d'usage). Il ne teste jamais les détails internes : ni les requêtes SQL, ni l'algorithme de tirage pris isolément.
- **Seam principal** : le module domaine « Secret Santa ». Les tests d'intégration tournent contre un vrai Postgres en mémoire (PGlite), avec migrations appliquées, sans mock de la base.
- **Aléatoire** : une source seedée est injectée pour reproduire les tirages. Les propriétés du tirage (pas d'auto-tirage, exclusions respectées, bijection, impossibilité détectée) sont vérifiées sur de nombreuses graines et configurations.
- **E-mails** : un faux expéditeur enregistre les messages. Les tests vérifient les destinataires et la présence des liens, sans détailler la mise en forme.
- **Autorisations** : elles sont testées au niveau du seam (un non-membre ne voit rien, un non-organisateur ne peut pas lancer le tirage, un participant ne voit que son attribution).
- **Hors tests unitaires** : l'authentification, déléguée à la bibliothèque, et l'interface Next.js. Quelques tests de bout en bout pourront être ajoutés plus tard.
- **Prior art** : aucun, le projet part de zéro. Vitest est l'outil retenu.

## Out of Scope

- Connexion via Google ou lien magique.
- Interface en d'autres langues que le français.
- Application mobile native.
- Historique annuel (éviter de retirer la même personne qu'une année précédente).
- Messagerie anonyme entre donneur et receveur.
- Rappels automatiques avant la date d'échange.
- Relancer le tirage ou ajouter ou retirer des participants après le tirage.
- Co-organisateurs et transfert de l'organisation.
- Vue des attributions par l'organisateur (mode « organisateur voit tout »).
- Réservation d'idées de souhaits, paiement ou intégration avec des boutiques.

## Further Notes

- PostgreSQL est utilisé dans tous les environnements, et PGlite pour les tests : le même dialecte SQL est vérifié partout.
- Le seuil de trois participants minimum évite qu'avec deux personnes chacune connaisse le tirage de l'autre.
- Pour la conformité RGPD, il faudra prévoir à terme la suppression de compte et la purge des groupes anciens. Ce point n'est pas bloquant pour le MVP.
