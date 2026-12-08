# Chut.

Application web pour organiser des Secret Santa : groupes, invitations, exclusions, tirage au sort et listes de souhaits. Voir la spec dans [specs/secret-santa-mvp.md](specs/secret-santa-mvp.md).

## Stack

Next.js (App Router, TypeScript, Tailwind), Drizzle ORM sur PostgreSQL, Better Auth (e-mail et mot de passe), Gmail (SMTP) ou Resend pour les e-mails, Vitest avec PGlite (Postgres en mémoire) pour les tests.

## Démarrer en local

Copiez `.env.example` en `.env` et renseignez `NEON_AUTH_COOKIE_SECRET` (`openssl rand -base64 32`). Les comptes sont gérés par Neon Auth. Pour envoyer les e-mails, renseignez `GMAIL_USER` et `GMAIL_APP_PASSWORD` (mot de passe d'application, validation en deux étapes requise) ou, à défaut, `RESEND_API_KEY`. Sans eux, les e-mails sont affichés dans la console du serveur.

```bash
docker compose up -d
npm install
npm run db:migrate
npm run dev
```

## Commandes

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm test` | Tests (aucune base à lancer : PGlite en mémoire) |
| `npm run typecheck` | Vérification des types |
| `npm run lint` | ESLint |
| `npm run db:generate` | Générer une migration après modification de `src/db/schema.ts` |
| `npm run db:migrate` | Appliquer les migrations sur `DATABASE_URL` |
