# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # dev server at http://localhost:5173
npm run dev -- --open  # dev server + open browser
npm run build        # production build (also validates types via svelte-check)
npm run preview      # preview production build locally
npm run check        # type-check with svelte-check
npm run check:watch  # type-check in watch mode
```

There are no tests configured.

## Architecture

**PayMe** is an offline-first PWA for tracking personal debts and payments. All data lives in the browser via IndexedDB — there is no backend or API.

### Data layer (`src/lib/`)

`db.ts` is the single source of truth for the database schema. It exports a singleton `db` (a `Dexie` subclass named `payme-db`) with two tables:

- `debts` — a debt has a `direction` (`owed_to_me` | `i_owe`), an `isPaid` flag, and optional `dueDate`.
- `payments` — linked to a debt via `debtId`; represent partial or full payments against a debt.

**Schema migrations** are done by incrementing `this.version(N)` in `PayMeDB`. Never remove old version blocks.

`services/debts.ts` and `services/payments.ts` wrap Dexie queries. All database access in routes should go through these service functions, not directly through `db`.

### Routing (`src/routes/`)

SvelteKit file-based routing. The shared layout (`+layout.svelte`) renders the header nav (desktop) and bottom nav (mobile), and imports `app.css`.

| Route | Purpose |
|---|---|
| `/` | Dashboard — balance summary cards (owedToMe, iOwe, net) |
| `/debts` | Debt list and management |
| `/payments` | Payment registration |

### Svelte version note

The project runs **Svelte 5 with runes mode forced globally** (see `svelte.config.js` `compilerOptions.runes`). Use `$state()`, `$derived()`, `$effect()` — not the legacy `let` + reactivity model. The `$props()` rune is used in the layout for `children`.

### Styling

Tailwind CSS v4 via `@tailwindcss/vite` (no `tailwind.config.js` needed). The single import is in `src/app.css`. Dark theme: `bg-slate-900` base, `bg-slate-800` cards, `text-indigo-400` brand accent.

### PWA

`vite-plugin-pwa` generates the service worker at build time (`generateSW` mode). The web manifest is defined inline in `vite.config.ts`. PWA icons (`/icon-192.png`, `/icon-512.png`) must be placed in `static/`.
