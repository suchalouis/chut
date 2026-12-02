# Secret Santa

Application web pour organiser des Secret Santa : groupes, invitations, exclusions, tirage au sort et listes de souhaits. Voir la spec dans [specs/secret-santa-mvp.md](specs/secret-santa-mvp.md).

## Stack

Next.js (App Router, TypeScript, Tailwind), Drizzle ORM sur PostgreSQL, Vitest avec PGlite (Postgres en mémoire) pour les tests.

## Démarrer en local

```bash
cp .env.example .env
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
