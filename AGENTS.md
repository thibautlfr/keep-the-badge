# AGENTS.md

Keep the Badge serves the badges of forthebadge.com (closed on 2026-12-31) at the same paths, and migrates READMEs.

Read first: [docs/brief.md](docs/brief.md) (what it is, what it refuses) and [docs/architecture.md](docs/architecture.md).

Helping someone replace their forthebadge.com badges, rather than working on this code? Follow https://badges.thibaut-lefrancois.com/llms.txt (source: `src/pages/llms.txt.ts`).

## Commands

```bash
pnpm dev                     # the site, without the function
pnpm build && pnpm preview   # everything, on localhost:8788
pnpm verify                  # Prettier, ESLint, astro check, badge files, Vitest: run before every commit
pnpm catalog                 # after adding a badge
pnpm cli:build               # bundles the npx command
```

## Rules

- It must cost nothing: no paid service, no database, no server, no new function route.
- Never rename or delete a file in `badges/`, never remove a line of `badges/served.txt`.
- Anything read from a query string goes through `src/core/spec.ts`. No string is pasted into an SVG without `escapeXml`.
- `src/core/` uses neither the DOM nor Node.
- The migration rules live in `src/core/migrate.ts`. When they change, `src/pages/llms.txt.ts` and `src/data/ai.ts` change too.
- No analytics script, no cookie, no third-party request, no inline script.
- Never present the project as For the Badge's official successor.
- English everywhere. No em dashes, no "it's not X, it's Y", no forced triads, no emoji. Conventional Commits, no attribution line.
- `main` is protected: a branch, a pull request, a squash merge.
