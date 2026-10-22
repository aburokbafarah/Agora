# Agora

**Be the change you want to see in the world.**

Agora is a civic engagement platform for the United States. People find issues that matter where they live, back them up with real public data, and connect with nearby people who want to act on them.

Team: Farah Aburokba, Appo Nikiema, Ray Yang, Zelalem Haile (Notre Dame, Database Concepts project).

## Scope
- **United States only.** Locations are city + state (+ optional ZIP). No countries. "World Issues" means national/federal and broad issues; "Local Issues" means city/state/county issues.
- Stack: React + TypeScript frontend on Vercel. Backend is Python with raw SQL against PostgreSQL on Supabase (built by teammates, not yet wired up).
- **Until the backend exists, the UI uses a typed mock data layer** (see Data below). Never call Supabase or fetch real APIs from components directly.

## Core features
1. **Accounts**: sign up, log in, profile (name, city, state, interests), opt-in visibility (hidden by default).
2. **Issues**: national and local issues, seeded from public datasets plus user-created. Create, edit, delete your own issues, comments, contributions.
3. **Contributions**: four kinds on any issue:
   - `pledge`: "I commit to X" (short text)
   - `volunteer`: sign up to help
   - `resource`: share a link with a title
   - `endorse`: one-tap support (toggle)
4. **Search**: by category, city, state, keyword.
5. **Local Matching & Recommendations**: issues and opted-in people near you, scored by shared interests, distance, and activity. Map view. People are shown at **city level only**, never exact location.
6. **Data Analytics**: pick a sample dataset or upload a CSV, see a short profile of it, ask a plain-language question, get a chart plus a one-paragraph answer.

## Design rules (follow strictly)
The design is **bold, very simple, interactive**. When in doubt, remove something.

- **One idea per screen.** Each page has one headline and one primary action. Everything else is secondary or hidden behind a click.
- **Big type.** Headlines are huge and heavy. Body text is short. No paragraphs longer than two sentences in the UI.
- **Few colors.** Paper background, near-black ink, one accent. Category colors only as small tags.
- **Minimal information.** Cards show at most: title, location, category, one number (e.g. supporters). No metadata walls, no stat sidebars, no "last updated" clutter.
- **Interactive.** Every clickable thing responds: hover lift, press scale, smooth page transitions, animated counters, toggles that feel physical. Motion is quick (150–300ms) and purposeful, never decorative loops.
- **Generous whitespace** and strong grid. Mobile-first; works at 375px wide.
- Empty states are friendly one-liners with one action.

### Tokens
Defined once as CSS variables and used everywhere:
- `--paper: #F6F4EE`, `--ink: #0D0D0D`, `--accent: #FF3B1F`, `--muted: #6B6B6B`, `--line: #0D0D0D1A`
- Display font: **Archivo Black** (headlines). Text font: **Inter** (everything else). Load from Google Fonts.
- Radius: 16px cards, full-round buttons. Borders: 2px ink on primary interactive elements.

## Development plan page
The existing `/devplan` page is a course artifact and will be deleted after the project. **Keep the route and its content unchanged.** It is reached only through a small, low-contrast document icon (lucide `FileText`, ~16px, muted) right next to the Agora wordmark in the top bar, with a "Dev plan" tooltip and no label text, so it reads as a utility, not a nav link. It is hidden on `/devplan` itself, not styled like the product, and lives entirely in `src/components/DevPlanLink.tsx`: removing it means deleting that component (and its one `<DevPlanLink />` line in `TopBar.tsx`) and the `/devplan` route.

## Code conventions
- `src/data/types.ts`: types that mirror the relational schema (User, Issue, Comment, Contribution, Category, Dataset).
- `src/data/mock/`: realistic US mock data (real city/state names, plausible issues).
- `src/data/api.ts`: async functions (`getIssues`, `createIssue`, `getRecommendations`, ...) that return Promises from mock data with a small fake delay. Components only import from here, so swapping to the real Python API later changes this file only.
- Mock auth state kept in a context; persist to localStorage wrapped in try/catch.
- Reusable components in `src/components/`, pages in `src/pages/`.
- No new heavy UI kits. Allowed: `react-router-dom`, `framer-motion`, `recharts`, `react-simple-maps` + `us-atlas`, `lucide-react`.

## Done means
After every change: `npm run build` passes with no TypeScript errors, and the changed pages render without console errors. Check at mobile and desktop widths.
