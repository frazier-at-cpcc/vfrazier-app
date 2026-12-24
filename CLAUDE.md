# CLAUDE.md

Guidance for Claude Code (and other AI assistants) working in this repository.

## What this is

`vfrazier.app` is the personal brand / portfolio site for **Dr. Frazier A. Smith** —
AI & IT educator, NSF co-PI, and Department Chair for Network Management,
Cybersecurity, and Cloud & Virtualization at Central Piedmont Community College.
The site serves four professional identities (speaking, writing, teaching, research)
with **speaking invitations** as the primary inbound conversion target.

- **Live domain:** https://vfrazier.app
- **Owner / contact:** frazier@vfrazier.app
- **Hosting:** Cloudflare Pages, deployed from GitHub (`frazier-at-cpcc/vfrazier-app`).
  Pushes to `main` deploy production; PRs get preview URLs.

The canonical design spec is `docs/superpowers/specs/2026-05-11-portfolio-site-design.md`
and the implementation plan is `docs/superpowers/plans/2026-05-11-portfolio-site-implementation.md`.
Read the spec before making structural or design changes — it is the source of truth
for IA, palette, typography, and component motifs.

## Tech stack

- **Framework:** Astro 6 (`output: 'static'`), MDX integration, sitemap integration.
- **Language:** TypeScript (strict), content schemas via Zod 4.
- **Styling:** Plain CSS with custom properties. No Tailwind. Global tokens/reset in
  `src/styles/`; component styles via Astro `<style>` blocks.
- **Fonts:** Self-hosted Inter via `@fontsource-variable/inter`. Font Awesome 6.5.2
  icons loaded from cdnjs in `BaseLayout.astro`.
- **Client JS:** Effectively zero at runtime except the booking form's progressive
  enhancement. Keep it that way.
- **Booking backend:** Cloudflare Pages Function at `functions/api/book.ts` (Resend
  email + Turnstile bot check). Not an Astro endpoint — Pages picks it up automatically,
  so no Astro adapter is used.
  `GET /api/book` returns `{ ok, resend, turnstile }` (booleans only): check it after any
  deploy or secret change; `ok: false` means the form will reject every submission. With
  JS on, the form posts in the background and on any failure keeps the visitor's text and
  offers a pre-filled "Email it instead" mailto, so a broken backend can't lose an inquiry.
- **Resource update emails:** `src/components/ResourceSubscribe.astro` on `/resources` posts to
  `functions/api/subscribe.ts` (Turnstile, then adds the address to the Resend audience
  "Resource updates", id in `RESOURCES_AUDIENCE_ID`). On a push to `main` that adds a file under
  `src/content/resources/`, `.github/workflows/notify-resources.yml` runs
  `scripts/notify-new-resources.mjs`, which waits until the new card appears in the live
  `/resources.json` and then sends one Resend broadcast. Edits to existing cards send nothing.
  Needs the `RESEND_API_KEY` Actions secret. `DRY_RUN=1` prints the email instead of sending.
- **Node:** >= 22.12.0.

## Commands

```sh
npm install          # install deps
npm run dev          # dev server at localhost:4321
npm run build        # production build to ./dist
npm run preview      # preview the build
npm run typecheck    # astro check (run this before committing)
npm run test         # vitest unit tests (run once)
npm run test:watch   # vitest watch mode
npm run test:e2e     # playwright smoke tests
npm run cv:pdf       # build, then regenerate public/cv.pdf from the /cv page
npm run og           # regenerate public/og-default.png
npm run cards:pdf    # regenerate print/business-cards-avery-28878.pdf (business cards)
```

Before committing changes, run `npm run typecheck`; run `npm run test` when touching
`functions/` or anything with a unit test.

## Repository layout

```
src/
  pages/            Routes: index, about, cv, speaking, speaking/thanks, talks,
                    teaching, resources, writing/index, writing/[...slug], rss.xml.ts, 404
  layouts/          BaseLayout.astro, PostLayout.astro
  components/       Astro components (Hero, Nav, Footer, SpeakingCard, etc.)
  content/          Content collections (see below) — the editable data lives here
  content.config.ts Zod schemas for every collection
  data/             Shared TS data modules imported by pages (credentials.ts)
  styles/           tokens.css, reset.css, global.css
  assets/           headshot.jpg, teaching-music.jpg (processed by Astro)
functions/
  _middleware.ts    301 redirects alternate hosts → vfrazier.app
  api/book.ts       Booking form handler (Resend + Turnstile)
  api/book.test.ts  Unit tests for the handler
public/             cv.pdf, favicon, og-default.png (served as-is)
print/              business-cards-avery-28878.pdf (print-only artifacts, not deployed)
scripts/            render-og.mjs, render-cv-pdf.mjs, render-business-cards.mjs
                    (Playwright/Chromium renderers; business-cards-template.html)
.github/workflows/  notify-resources.yml, linkedin-posts.yml (scheduled LinkedIn scrape)
docs/superpowers/   Design spec + implementation plan
```

## Content model — where to edit site content

Almost all "bring the site up to date" work is **editing files under `src/content/`**,
not touching components. Each collection is defined in `src/content.config.ts`; any new
file must satisfy that collection's Zod schema or the build fails.

| Collection | Path | Format | Purpose |
|---|---|---|---|
| `posts` | `src/content/posts/` | `.mdx` | Blog / writing posts |
| `speakingTopics` | `src/content/speaking-topics/` | `.md` | Talk topics offered (shown on `/speaking`) |
| `talksGiven` | `src/content/talks-given/` | `.yaml` | Past + upcoming appearances (`/talks`) |
| `courses` | `src/content/courses/` | `.md` | Courses taught, by institution (`/teaching`) |
| `testimonials` | `src/content/testimonials/` | `.yaml` | Curated testimonials |
| `press` | `src/content/press/` | `.yaml` | Featured-in strip |
| `career` | `src/content/career/` | `.yaml` | Career history rows (`/about`, `/cv`) |
| `resources` | `src/content/resources/` | `.yaml` | Public study guides/templates/tools (`/resources`) |
| `linkedinPosts` | `src/content/linkedin-posts/` | `.json` | Latest public LinkedIn posts (home §06). Machine-written, do not hand-edit |

Some resources are hosted on the site itself as standalone pages under
`src/pages/resources/*.astro` (e.g. the Stoplight AI Syllabus Kit and the
ticket-flow lab template) — their cards in the `resources` collection point at
the absolute `https://vfrazier.app/resources/<slug>` URL.

`public/network-plus-pbqs/`, `public/secai-plus-pbqs/` (30 practice simulations each), and
`public/security-plus-pbqs/` (40) are standalone browser apps with no build step. The scenarios and answers are in each
`sims.js`, the interface, scoring, and Linux shell are shared in `public/pbq-engine/`, and
`tests/pbqs.test.ts` checks everything. Run `npm run test` after any change.

Key schema notes (see `content.config.ts` for the authoritative list):

- **Posts** need `title`, `description`, `pubDate`, and a `category` from the enum
  (`Instructional Design`, `AI & Workforce`, `Teaching`, `Cloud & Infra`, `Research`,
  `Notes`). `draft: true` hides a post. Filenames follow `YYYY-MM-slug.mdx`.
- **speakingTopics** use `order` for sort, `featured`/`nsfFunded` flags, and `formats`
  from a fixed enum. `takeaways` is 1–5 items.
- **talksGiven** use `upcoming: true` for the "Upcoming" pill; `format` is an enum.
- **courses** carry `institution` and `level` enums and a `current` flag. `career`
  rows are ordered by the numeric `order` (0 = most recent) and their filename prefix.
  Optional `highlights` (string array) renders as bullets under a role on `/cv` only —
  omit it when a role has no verified specifics beyond title/org.
- **testimonials** `initials` must be 1–3 uppercase letters; `placeholder: true`
  renders the dashed empty-state card.
- **resources** need a `topic` (an id from `src/data/resource-topics.ts`, which sets the
  groups and jump bar on `/resources`) and a `summary` (one sentence, 120 characters at
  most). The full `description` opens under "Details" and goes in the update email. Quote
  or fold (`>-`) any text that contains ` #`, or YAML drops the rest. `kind` is an enum (`Study Guide`, `Guide`, `Template`, `Tool`,
  `Dataset`, `Repository`) — `Study Guide` is student exam-prep material,
  `Guide` is faculty/practitioner-facing guidance; `audience` is optional free
  text shown as "For: …" on the card. Optional `links` (label + url list) puts
  multiple artifacts on one card (e.g. a handout plus its slide deck), under "Details";
  `urlLabel` renames the primary link (default "View resource").

**LinkedIn posts** are scraped, not authored: `.github/workflows/linkedin-posts.yml` runs
`scripts/fetch-linkedin.mjs` every third day (and on manual dispatch), signed in with the
`LINKEDIN_LI_AT` repo secret (the `li_at` session cookie). It writes the newest three public,
non-repost posts to `src/content/linkedin-posts/` with each post's first image in
`src/assets/linkedin/`, then commits to `main`. A failed run changes nothing. With no posts,
`HomeLinkedIn.astro` renders nothing. The cookie expires periodically; a "not signed in"
failure means the secret needs replacing. To remove the section by hand, delete the JSON files
and their images together; if a build then fails with `ImageNotFound`, clear the stale content
cache (`rm -rf .astro node_modules/.astro`).

Empty collections render fallback empty-state UI — the site never blank-errors on
missing content. When adding content, mirror the shape of an existing sibling file.

**Résumé facts not in a collection:** education, certifications, awards, and
service are a shared module, `src/data/credentials.ts`, rendered by both `/cv`
and `/about` — edit them once there. Service entries have an optional `detail`
that renders only on `/cv`. Career history is the `career` collection. The
remaining CV-only sections (current roles, sponsored research, grants under
review, curriculum development) are inline arrays/markup in `src/pages/cv.astro`.

## Design system quick reference

Tokens live in `src/styles/tokens.css`. The look is **colorblock** (adopted 2026-11-15; the
full rules, palette, and contrast table are in
`docs/superpowers/specs/2026-11-15-colorblock-rebrand.md`, which replaces §3 of the original spec):

- Four identities, four colors: speaking `--violet #5b21b6`, writing `--coral #ff7a59`,
  teaching `--teal #3ccfa9`, research/about `--sun #ffd60a`; neutrals `--ink #15110d` and
  `--paper #f6f1e8`. `BaseLayout` sets `data-identity` on `<body>` from the nav key, and
  `.cb-band` page headers take their color from it.
- Each identity also has a shape, drawn in the corner of its header band: arcs for speaking,
  angular stripes for writing, steps for teaching, points for research (spec §4, `global.css`).
- Full-bleed color bands and edge-to-edge block mosaics. No outlines, no drop shadows,
  square corners (the `--shadow-*` and `--radius-*` tokens are none/0).
- Coral and teal carry ink text only; violet carries white/paper only.
- Archivo Variable (wide, 800–900) for `h1`–`h3`; Inter for body. No dark mode (spec §9).
- Diagrams follow §8 of the colorblock spec: a concept keeps one fill for a whole course, each
  course binds its concepts in a concept ledger, and a script checks the ledger.
- Logo: `src/assets/logo.svg` (rendered by `BrandMark.astro`, copied to
  `public/favicon.svg`). Re-run `npm run og` if it changes.

Accessibility targets: every text/background pairing ≥ 7:1 (sun-on-violet, 6.36:1, is for
large text and labels only), focus ring is a 3px ink outline over a sun halo, skip link,
respects `prefers-reduced-motion`. Preserve these when editing.

## Conventions & guardrails

- **Match surrounding style.** New content files should copy the frontmatter/field
  shape of the nearest existing file in the same collection.
- **Names & facts:** the site subject is "Dr. Frazier A. Smith" (`frazier@vfrazier.app`).
  Person/JSON-LD identity is hardcoded in `src/pages/index.astro` and the default
  description in `BaseLayout.astro` — update both if biographical facts change.
- **No new runtime JS frameworks.** Astro components + minimal progressive enhancement.
- **CV PDF:** `public/cv.pdf` is generated from the `/cv` page — after any CV/about
  content change, run `npm run cv:pdf` and commit the refreshed PDF. It prints the
  page's own `@media print` styles (site chrome hidden via `:global()` rules), so it
  stays in sync with the site; there is no separate PDF source to edit.
- **OG image:** if branding/text changes, regenerate `public/og-default.png` with
  `npm run og` (uses the pre-installed Chromium).
- **Secrets** (`RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`) live only in the Cloudflare
  Pages dashboard — never commit them. `PUBLIC_TURNSTILE_SITE_KEY` also lives there
  (Production + Preview) — it's not sensitive, but it's a **build-time** var for a
  static site: if it's unset, `BookingForm.astro` silently falls back to Cloudflare's
  public test sitekey, which always shows a "For testing only" banner and won't pass
  real verification. Setting it requires a fresh deploy to take effect.
- **Analytics:** Google Analytics 4 (tag `G-C7R1E4FYGX`) is loaded `is:inline` in
  `BaseLayout.astro` — added at the owner's request, superseding spec §9's original
  "no third-party analytics" stance. It is the one exception to the zero-runtime-JS rule.
- **Out of scope** (per spec §9): CMS/admin UI, blog comments, search, i18n, dark mode,
  live newsletter wiring. Don't add these without being asked.

## Workflow for this branch

Development happens on `claude/site-content-updates-en7p3n`. Commit with clear messages,
run `npm run typecheck`, push with `git push -u origin <branch>`, and open a draft PR.
