# Rhythm Score Tracker

Rhythm game score tracker: an offline Windows app plus a website with online accounts.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

_Populate as you build — short repo map plus pointers to the source-of-truth file for DB schema, API contracts, theme files, etc._

## Architecture decisions

- Two builds from one frontend: the Windows app (`VITE_DESKTOP=1`) keeps accounts and scores in local storage (`src/lib/store.ts`); the website uses Clerk sign-in and server-stored scores (`src/online/`). Scores move from local accounts by file export and upload.
- The desktop app can also use online accounts: browser approval at `/link` gives it a token, and `electron/main.cjs` forwards `/api` to the published site (`SERVER_URL` in the build script, default https://scoretrax.replit.app). Server changes need a republish to reach installed apps.
- Changing storage keys or the `app://local` origin would orphan users' saved scores.

## Product

Local accounts, score logging with remembered games/instruments/difficulties, search, progress graphs, practice and replay suggestions.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Rebuild the installer after app changes: `ELECTRON_VERSION=45.8.2 bash artifacts/score-tracker/electron/build-windows.sh` (output in `downloads/`, must stay under 100 MB to deliver in chat).

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
