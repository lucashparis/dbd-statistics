# DBD Statistics

A match tracker for Dead by Daylight players. Log each game in one click, see your win rate per killer, follow your streaks season by season, and share a public profile with the community.

**Live:** https://dbd-statistics.vercel.app

## Features

- **One-click logging.** Record a win or a loss against a killer, or as that killer in killer mode. The grid updates before the server answers and rolls back on failure. Undo asks for confirmation.
- **Survivor and killer modes.** Each mode has its own grid, history, streaks and rank, and they never mix.
- **Seasons.** Three-month windows, with a selector for past seasons and all time. Past seasons are read-only.
- **Statistics.** Totals, win rate, longest win and loss runs, a pie chart and a ranking, overall or for one killer.
- **Crews.** Invite up to three community members and share a win streak. A match logged once counts for every member.
- **Community.** An opt-in public profile with a nick, a main killer and survivor and a channel link. Profiles appear in a carousel on the home page and in a leaderboard.
- **Accounts.** Email and password sign-in, password reset by email, and a ban list for moderators.
- **Changelog.** An in-app page listing every shipped feature.

## Stack

- Next.js 16 (App Router, Turbopack, React Compiler) and React 19
- TypeScript in strict mode
- PostgreSQL on Neon, with Prisma
- Auth.js (NextAuth v5) with credentials
- TanStack Query for server state, Zod at every API boundary
- Tailwind CSS 4, Radix UI, Recharts
- Vitest and Testing Library
- Hosted on Vercel, with rate limiting on Upstash Redis

## How it works

- **Every number comes from the match log.** Each game is one `Match` row. Wins, losses, streaks, ranks and history are all derived from that table; no counter column exists that could drift.
- **Seasons are computed, not stored.** A season is a date window over `Match.createdAt`, worked out in [`src/lib/seasons.ts`](src/lib/seasons.ts). There is no season table to keep in sync.
- **Crew matches fan out.** A shared match is stored once for the crew streak, plus one personal `Match` per member, so it also counts in each member's own statistics.
- **Public data is opt-in.** Creating a profile is the consent to appear in the community. Public pages read a whitelisted projection in [`src/lib/community.ts`](src/lib/community.ts) and never select emails.
- **Server first.** Pages render on the server. Interactive parts are client components, and heavy ones such as the chart load only when shown.

The design decisions are recorded as ADRs in [`CLAUDE.md`](CLAUDE.md).

## Project structure

```
prisma/              schema, migrations and the roster seed
public/images/       killer and survivor portraits
scripts/             admin and moderation command-line tools
src/app/             pages and API routes
src/components/      atoms, molecules, organisms and templates (Atomic Design)
src/contexts/        mode and season selection
src/hooks/           TanStack Query hooks
src/lib/             domain logic: matches, streaks, seasons, crews, community, auth
src/types/           shared TypeScript types
```

## Running locally

Requires Node.js 22 or later and a PostgreSQL database.

```bash
cp .env.example .env   # then fill in the database URL and AUTH_SECRET
npm install
npm run db:push        # create the tables
npm run db:seed        # load the killer and survivor rosters
npm run dev
```

Open http://localhost:3000 and create an account. [`.env.example`](.env.example) documents every variable. Rate limiting, email and the feature flags are optional.

## Checks

```bash
npm run lint        # ESLint
npm run typecheck   # TypeScript
npm run test        # Vitest
npm run build       # production build
```

GitHub Actions ([`ci.yml`](.github/workflows/ci.yml)) runs all four on every push and pull request to `master`. Merging to `master` deploys to production, so the check must pass first. Dependabot opens one grouped update a month.

## License

The **source code** is under the [MIT License](LICENSE).

The **images are not**. The portraits in `public/images/` are not licensed for reuse.

Dead by Daylight and its characters belong to Behaviour Interactive. This is a fan project, not affiliated with or endorsed by Behaviour Interactive.
