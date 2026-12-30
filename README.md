# Weavers Nation

A marketplace for Indian handloom. Shoppers find a cloth, see who wove it and where, and add it to a cart. Admins publish weavers, designers, products and categories without touching code. Built for Hack The Loom.

- Shop in English, Hindi or Telugu
- Home page woven live on a loom (WebGL), in all three languages
- Browse by category, price, craft, state, weaver and designer
- Admin with drafts, preview, publish, unpublish and archive

## Run it

You need Node 20 or newer. No database server is needed: Postgres runs inside the app through PGlite.

```bash
npm install
cp .env.example .env    # then fill in ADMIN_SECRET, ADMIN_DEFAULT_EMAIL, ADMIN_DEFAULT_PASSWORD
npm run seed
npm run dev
```

Shop: http://localhost:3000. Admin: http://localhost:3000/admin, with the email and password from your `.env`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build`, `npm start` | Production build and server |
| `npm run seed` | **Erases** the database and loads the demo catalogue. Stop the server first. |
| `npm test` | Unit and API tests, on a throwaway database |
| `npm run typecheck` | TypeScript check |

## Environment

| Name | Needed | Use |
| --- | --- | --- |
| `ADMIN_SECRET` | Yes in production | Signs admin sessions. Without it, admins are signed out at every restart. |
| `ADMIN_DEFAULT_EMAIL`, `ADMIN_DEFAULT_PASSWORD` | For seeding | The first admin account |
| `PG_DATA_DIR` | No | Database folder, default `./data/pgdata` |
| `UPLOADS_DIR` | No | Uploaded photos, default `./data/uploads` |
| `NEXT_PUBLIC_APP_URL` | In production | Address used in share links |
| `PORT` | No | Default 3000 |

## How it is built

Next.js 14 (App Router) and TypeScript, Tailwind CSS, Framer Motion, Drizzle ORM on PGlite (Postgres 18), Zod.

```
src/domain      Pure rules: slugs, money, cart, variants, validation
src/db          Tables, migration, demo data
src/server      Catalogue reads, admin writes, uploads, API errors
src/app         Pages and /api/v1 routes
src/components  loom (hero), shop, admin, ui
src/i18n        English, Hindi, Telugu
art             Blender scripts that made the textile pictures
```

More detail: [architecture](docs/ARCHITECTURE.md), [API](docs/API.md), [brand kit](docs/BRAND.md), [AI use](docs/AI-USAGE.md), [third-party work](docs/THIRD-PARTY.md).

## Deploy

PGlite keeps its data in a folder and allows **one server process**. Use a host with a persistent disk (a VPS, Railway, Render or Fly with a volume), not serverless functions.

1. Set the environment variables above. Point `PG_DATA_DIR` and `UPLOADS_DIR` at the persistent disk.
2. `npm ci && npm run build`
3. `npm run seed`, once only
4. `npm start`

Serve over HTTPS: the admin cookie is marked `Secure` in production.

## Known limits

- The cart stops at the subtotal. Payment, orders and customer accounts are outside this version.
- The cart is saved in the browser, so it does not follow a shopper to another device.
- Product and people text is in one language. The interface is translated; the catalogue is not.
- Admin is in English only, with one role.
- The sign-in limit is kept in memory and resets when the server restarts.
- People, stories and prices are samples.
