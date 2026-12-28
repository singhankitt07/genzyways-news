# GenzyWays News

<p align="center">
  <img src="./public/brand/png/genzywaynews-icon-512.png" alt="GenzyWays News logo" width="160">
</p>

<p align="center">
  <strong>A modern multilingual news platform for current affairs, technology, AI, business, culture, cricket, and India news.</strong>
</p>

<p align="center">
  <a href="https://genzyway-news-alpha-seven.vercel.app">Live Website</a>
  ·
  <a href="https://github.com/singhankitt07/genzyways-news">GitHub Repository</a>
</p>

---

## Project overview

**GenzyWays News** is a full-stack digital newsroom built for both readers and editorial teams. It combines a responsive public news website with a secure staff dashboard, multilingual publishing tools, reader accounts, media management, newsletters, and optional AI-assisted newsroom automation.

The platform is designed to help a newsroom:

- Publish and organize stories across multiple categories.
- Manage English and Hindi content from one workspace.
- Review, edit, schedule, publish, or unpublish articles.
- Import source feeds and keep human approval in the publishing workflow.
- Manage media, guides, eBooks, staff permissions, comments, and newsletters.
- Offer readers search, bookmarks, reactions, comments, profiles, and reading preferences.
- Deliver SEO-friendly pages, RSS feeds, and Google News sitemap support.

---

## Live product previews

### Reader homepage

The public homepage presents breaking news, category navigation, featured stories, trending stories, editorial opinions, and newsletter signup in a responsive layout.

![GenzyWays News homepage](./public/screenshots/homepage.png)

### Newsroom dashboard

The protected dashboard gives staff a single place to monitor publishing activity, review article status, import feed stories, create articles, and manage the newsroom.

![GenzyWays News newsroom dashboard](./public/screenshots/dashboard.png)

> The dashboard is available only to authenticated staff. Login credentials are not stored in this README.

---

## What readers can do

- Browse the latest stories by category.
- Read current affairs, technology, AI, business, opinion, cricket, India, world, entertainment, and lifestyle news.
- Switch between English and Hindi editions.
- Search the newsroom.
- Open author pages and related stories.
- See source attribution and publication/update timestamps.
- Create a reader account and manage a profile.
- Save bookmarks and follow preferred topics or authors.
- React to stories and participate in comments.
- Choose light, sepia, dark, or automatic themes.
- Use reading tools such as adjustable text size and reading preferences.
- Explore Shorts, full videos, guides, and eBooks.
- Subscribe to the newsletter.
- Use the public RSS feed and sitemap endpoints.

---

## What the newsroom dashboard provides

The dashboard is the central editorial workspace for administrators and editors.

### Publishing overview

- Total article count.
- Published and draft article counts.
- Breaking-story count.
- Category count.
- Recent publishing activity.
- Searchable article table with status filters.
- Pagination for large article collections.

### Article management

- Create, edit, and delete articles.
- Publish or move articles back to draft.
- Mark stories as breaking.
- Control live-story and subscriber-only states.
- Manage article category, language, SEO metadata, images, and media.
- Review article status from one table.

### Editorial tools

- **New Article:** Create and edit full stories.
- **AI News:** Manage automated source ingestion and review AI-assisted drafts.
- **Media Library:** Upload and manage Shorts and videos.
- **Guides & eBooks:** Create and manage downloadable publications.
- **Staff & roles:** Manage administrator, editor, and moderator access.
- **Newsletter:** Manage audience campaigns and newsletter content.
- **Comment Reports:** Review reported comments and moderate unsafe or abusive content.

---

## AI-assisted newsroom workflow

AI features are designed as an editorial assistance layer—not as an automatic publisher.

```text
Trusted sources
      ↓
Feed/API ingestion
      ↓
Deduplication and story grouping
      ↓
Research and claim verification
      ↓
English/Hindi draft generation
      ↓
Human editorial review
      ↓
Approved publishing
```

Supported workflow features include:

- Official RSS and Atom feeds.
- NewsAPI.org ingestion using a server-only API key.
- Source category, credibility, polling, and status controls.
- SSRF-safe fetching, redirect validation, request timeouts, response limits, and rate-limit handling.
- Story clustering and freshness/importance scoring.
- Duplicate detection.
- Claim-level verification states such as supported, single-source, or conflicting.
- Grounded English and Hindi draft generation.
- Ordered AI provider failover and retry handling.
- Human approval gates.
- High-risk story review requirements.
- Idempotent jobs that avoid duplicate work during repeated cron runs.

Nothing generated by AI is published automatically. Staff must review and approve the draft before publication.

---

## Platform features

| Area | Included capabilities |
| --- | --- |
| Public website | Responsive homepage, category pages, search, article pages, author pages, related stories, Hindi edition |
| Reader experience | Accounts, profiles, bookmarks, follows, reactions, comments, reading preferences, themes |
| Editorial workspace | Dashboard, article editor, publishing controls, draft review, article search and filters |
| AI newsroom | Feed ingestion, source management, clustering, verification, drafting, approval workflow |
| Media | Shorts, videos, media library, optional Vercel Blob storage |
| Publications | Guides and eBooks with publish/draft controls |
| Audience | Newsletter signup and campaign management |
| Access control | Administrator, editor, and moderator roles |
| Discovery | RSS, sitemap, 48-hour Google News sitemap, canonical URLs, Open Graph metadata |
| Integrations | PostgreSQL, Prisma, NextAuth, Vercel Blob, NewsAPI, AI providers, email, analytics, advertising |
| Payments | Optional Cashfree subscription/payment integration |

---

## Technology stack

| Technology | Purpose |
| --- | --- |
| Next.js 16 | Application framework, pages, layouts, API routes, and server rendering |
| React 18 | Interactive user interface |
| TypeScript | Application and API type safety |
| Tailwind CSS | Responsive styling |
| Prisma | Database access and schema management |
| PostgreSQL | Primary application database |
| NextAuth | Staff and reader authentication |
| TipTap | Rich-text article editing |
| Vercel | Production hosting and deployment |
| Vercel Blob | Optional media storage |
| Node.js | Build and server runtime |

---

## Project structure

```text
app/                 Public pages, admin dashboard, API routes, and server endpoints
components/          Reader, article, admin, editor, and AI-newsroom UI
lib/                 Authentication, database, integrations, and shared business logic
lib/newsroom/        Ingestion, providers, clustering, research, drafting, and jobs
lib/ai/              AI provider contracts, retries, sanitization, and failover
prisma/              PostgreSQL schema, migrations, and seed data
public/              Brand assets, icons, and public files
public/screenshots/  README homepage and dashboard screenshots
scripts/             Build and asset-generation scripts
tests/               Newsroom unit tests
```

---

## Local development

### Requirements

- Node.js 20.9 or newer.
- npm.
- A PostgreSQL database.
- Optional credentials for AI providers, NewsAPI, email, Vercel Blob, analytics, advertising, or payments.

### 1. Install dependencies

```bash
npm install
```

### 2. Create the local environment file

```bash
Copy-Item .env.example .env.local
```

On macOS or Linux:

```bash
cp .env.example .env.local
```

### 3. Configure the environment

At minimum, configure:

- `DATABASE_URL`
- `NEXTAUTH_SECRET`
- `NEXTAUTH_URL`
- `NEXT_PUBLIC_SITE_URL`

For the initial staff account, configure `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

Never commit real credentials or secrets to GitHub.

### 4. Prepare the database

```bash
npx prisma migrate dev
npm run seed
```

### 5. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The staff login is available at [http://localhost:3000/admin/login](http://localhost:3000/admin/login).

---

## Environment configuration

Copy `.env.example` to `.env.local` and configure only the integrations you need.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `NEXTAUTH_SECRET` | Authentication signing secret |
| `NEXTAUTH_URL` | Current application URL |
| `NEXT_PUBLIC_SITE_URL` | Public canonical site URL |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Initial administrator created by the seed |
| `CRON_SECRET` | Authenticates scheduled newsroom requests |
| `NEWS_API_KEY` | Server-only NewsAPI.org credential |
| `AI_API_KEY` / `AI_BASE_URL` / `AI_MODEL` | Legacy single-provider AI configuration |
| `AI_PROVIDERS` / `AI_<NAME>_*` | Ordered AI provider chain and failover settings |
| `RESEND_API_KEY` / `NEWSLETTER_FROM` | Optional newsletter email delivery |
| `BLOB_READ_WRITE_TOKEN` | Optional Vercel Blob media storage |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Optional Google Analytics 4 |
| `NEXT_PUBLIC_ADSENSE_CLIENT` | Optional Google AdSense configuration |
| `CASHFREE_CLIENT_ID` / `CASHFREE_CLIENT_SECRET` | Optional Cashfree payment credentials |
| `CASHFREE_ENVIRONMENT` | `sandbox` or `production` |

Provider keys and authentication secrets must remain server-side. Do not place them in browser code, source files, Git history, or this README.

---

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Run the production build workflow |
| `npm start` | Start the production server |
| `npm test` | Run newsroom unit tests |
| `npm run seed` | Seed the database |
| `npx prisma migrate dev` | Create or apply development migrations |
| `npx prisma studio` | Open the database inspection UI |
| `npx vercel --prod` | Deploy the project to Vercel production |

---

## Deployment

The project is connected to:

- **GitHub:** `singhankitt07/genzyways-news`
- **Vercel project:** `genzywaynews`
- **Production branch:** `main`
- **Live URL:** [genzyway-news-alpha-seven.vercel.app](https://genzyway-news-alpha-seven.vercel.app)

Vercel automatically deploys changes pushed to the connected branch. A production deployment can also be created manually:

```bash
npx vercel --prod
```

Before deployment:

1. Add production environment variables in Vercel Project Settings.
2. Point `DATABASE_URL` to the production PostgreSQL database.
3. Configure `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, and `NEXT_PUBLIC_SITE_URL`.
4. Configure `CRON_SECRET` for scheduled newsroom requests.
5. Add optional provider credentials only as server-side environment variables.
6. Redeploy after changing environment variables.

The build entry point is `scripts/build.mjs`. It prepares Prisma and runs the Next.js production build.

---

## Editorial and security principles

- AI must not publish directly.
- Every AI-generated draft remains reviewable by staff.
- High-risk stories require human review.
- Source URLs are validated before fetching.
- Private-network targets are blocked from server-side source requests.
- Authentication secrets and provider keys stay server-side.
- Published stories should retain clear attribution and source links.
- The platform should distinguish fact, analysis, uncertainty, and editorial opinion.
- Staff permissions should be kept to the minimum required role.

---

## Repository and content policy

This repository is private application software for GenzyWays News.

Source material belongs to its original publishers. The newsroom must use feeds and APIs according to their terms, preserve attribution, and publish original editorial wording.

---

## Support

For project questions, deployment issues, or feature requests, use the GitHub repository:

[github.com/singhankitt07/genzyways-news](https://github.com/singhankitt07/genzyways-news)
