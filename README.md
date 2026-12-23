# Byline — Premium Editorial CMS & Social Publishing Platform

Byline is a production-ready, full-stack content management system and social blogging platform engineered with a premium, human-curated editorial aesthetic. Inspired by high-authority publications like *Medium*, *The Verge*, *Stripe*, and *Apple*, Byline features sophisticated typographic hierarchies, editorial white space, micro-animations, and responsive bento grid layouts.

---

## Key Features

### 🎨 Premium Design & Aesthetics
* **Starry Night Dark Mode:** Deep, cinematic dark mode paired with a clean, high-contrast light mode, utilizing HSL curated color palettes to prevent flash of unstyled content (FOUC).
* **High-Fidelity Typography:** Proportional line heights, Source Serif 4 headings for an elegant print publication look, and Inter for clean body copy.
* **Micro-Animations:** Fluid, staggered list entries, animated social shares, and interactive action items powered by Framer Motion.

### 💬 Social & User-to-User Interactions
* **Follow Graph:** Readers can follow their favorite journalists and authors directly, with live follower counts.
* **Personalized Timeline Feed (`/feed`):** A custom chronological feed showing only articles from followed authors.
* **@Mentions Autocomplete:** Dynamic `@` suggestions when typing in the comment box, complete with inline styled highlights.
* **Interactive Reaction Bar:** Animated emoji reactions (❤️, 🔥, 💡, 👏, 😮) utilizing persistent local storage states and backend sync.
* **Dynamic Comment Likes:** Interactive animations for liking comments and nested replies.
* **Live Reading Count Badge:** Real-time indicator showing active viewer counts on articles.

### 🛠️ CMS Admin Panel
* **Advanced Editor:** Draft, schedule, or publish articles with inline markdown parsing and previews.
* **Line-Trend Analytics:** Interactive charts showcasing unique page views and article popularity.
* **Role-Based Security:** Strict access control distinguishing Super Admins, Admins, Authors, and Registered Users.
* **Media Library:** Asset management with instant copy-to-clipboard image URLs.
* **Newsletter Broadcasts:** Inline signups, verification logs, and a markdown dispatch center to mail subscribers.
* **Audit Logging:** Detailed security trail logging all critical admin actions for Super Admins.

---

## Technology Stack

* **Core Framework:** Next.js 16 (App Router), React 19, TypeScript
* **Styling & Motion:** Tailwind CSS, Framer Motion, Lucide Icons
* **Database & BaaS:** Supabase PostgreSQL (via custom Mongoose-compatible adapter layer)
* **API Layer:** Express.js integrated directly via Next.js App Router Catch-All API route (`/api/[[...path]]`)
* **Authentication:** JWT Authentication & Password Hashing via bcryptjs

---

## Project Structure

```text
byline-blogs/
├── src/
│   ├── app/                  # Next.js App Router (pages, layouts, /api catch-all route)
│   ├── backend/              # Integrated Express API (controllers, models, middleware, routes)
│   ├── components/           # UI & Interactive components (Navbar, Footer, AdminLayout, etc.)
│   ├── context/              # Context Providers (AuthContext, ThemeContext, ToastContext)
│   ├── hooks/                # Custom React Hooks
│   ├── lib/                  # Database utilities
│   └── services/             # Axios API Client service layer
├── public/                   # Static assets & uploads directory
├── next.config.ts            # Next.js configuration
├── package.json              # Unified project dependencies & scripts
└── tsconfig.json             # TypeScript configuration
```

---

## Installation & Setup

### Prerequisites
* Node.js (v18+)
* npm (v9+)

### 1. Environment Setup
Configure `.env` in the root directory:
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_secret_key
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
JWT_SECRET=your_super_secure_jwt_secret_key
NODE_ENV=development
```

If a database credential or JWT secret was ever committed, rotate it with its provider; removing it from the current files does not remove it from Git history.

### 2. Install Dependencies
```bash
npm install
```

### 3. Optional local database reset (Destructive)

The legacy seed deletes existing users, posts, comments, categories, tags, and settings. Use it only against a disposable development database. It requires `NODE_ENV=development`, private `SEED_ADMIN_PASSWORD` and `SEED_AUTHOR_PASSWORD` values, and explicit confirmation:

```bash
npm run seed -- --confirm-reset
```

### Add Engineering Articles Safely
The additive article publisher can bring the published-post total up to 100 without deleting or replacing existing content. First validate the 52 article records:
```bash
npm run validate:engineering-articles
```

For a read-only publication preview, configure `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `ENGINEERING_ARTICLES_AUTHOR_ID` in your local, uncommitted `.env`. The author ID must belong to an existing user whose role is `Author`. Keep the service-role key private and never paste it into chat. Preview the exact number of eligible new articles:
```bash
npm run seed:engineering-articles
```

After reviewing the preview, publish only that exact number:
```bash
npm run seed:engineering-articles -- --confirm-publish --expected-count <preview-count>
```

To preview and publish every unused article in the 52-record batch, even if that takes the published total above 100, use:
```bash
npm run seed:engineering-articles -- --publish-all
npm run seed:engineering-articles -- --confirm-publish --publish-all --expected-count <preview-count>
```

The publisher skips existing article slugs, uses existing categories only, and stops before writing if the database state differs from the approved count. It does not create categories, users, or fake engagement counts.

### Licensed source library and explicit republication

The source importer keeps material in a private `source_items` table and never publishes automatically. Imported items start as `unreviewed`. OpenAlex records are metadata-only and are never converted into article posts.

* **Common Pile News:** reads `common-pile/news_filtered` in small batches and accepts only per-record CC BY 3.0/4.0 or CC BY-SA 3.0/4.0 license metadata. The dataset maintainers note that license metadata can be inaccurate, so review the original source and terms before reuse.
* **Wikimedia:** searches the requested Wikipedia language edition, checks that edition's live rights metadata, and stores the introductory text with a revision link and contributor attribution. Only CC BY-SA 3.0/4.0 text is accepted; images and other media are not imported.
* **OpenAlex:** stores CC0 bibliographic metadata only (IDs, title, authors, venue, topics, and citation metadata). Abstracts and article text are deliberately not copied.
* **RSS:** requires a feed URL, its license and terms page, attribution instructions, and explicit confirmation of commercial reuse, redistribution, and derivative rights. The `.env.example` feed is Global Voices; its stated CC BY 3.0 terms exclude third-party images and media, which this importer does not collect. Confirm current terms and any item-level exceptions before using a feed.

Copy `.env.example` to a private `.env`, replace all placeholders, and keep `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_DB_URL` server-side only. For the migration, use the same project's Session Pooler URL and download that project's CA certificate from **Database Settings → SSL Configuration**. Save the PEM file as `.local/supabase-ca.crt`; `.local/` is git-ignored. Set `SUPABASE_DB_SSL_CA=.local/supabase-ca.crt`. The migration verifies the TLS certificate and will not disable verification. To create the private table, run:

```bash
npm run setup:source-library
```

Preview imports first; no database write happens without `--confirm-import`:

```bash
npm run ingest:sources -- --source common-pile --limit 20
npm run ingest:sources -- --source common-pile --offset 100 --limit 100
npm run ingest:sources -- --source wikimedia --query "climate adaptation" --limit 20
npm run ingest:sources -- --source openalex --query "climate adaptation" --limit 100
npm run ingest:sources -- --source rss --limit 20
```

Add `--confirm-import` only after checking the preview and the reuse terms. OpenAlex imports use cursor pagination, default to 20 records, and allow up to 100,000 per run; a private OpenAlex API key is recommended for large imports because API budgets and request limits apply. Wikimedia requires an identifiable app name and contact URL or email in `WIKIMEDIA_USER_AGENT`; RSS feed entries require an explicit license declaration in `LICENSED_RSS_FEEDS`. Never put service credentials in a `NEXT_PUBLIC_` variable or paste them into chat.

Public republication is a separate, deliberate operation. The publisher accepts only records whose source domain, license, attribution, and full text match the approved source policy; it adds visible source/license credit, uses existing Author accounts as republishers, and marks records `approved` only after the posts are verified. Short Wikimedia extracts are labeled as reference briefs. Preview first, then pass the exact approved count:

```bash
npm run publish:source-items
npm run publish:source-items -- --confirm-publish --expected-count 135
```

This command republishes licensed source text; it does not create original reporting or guarantee search impressions. Check individual source notices for exceptions such as third-party images or media, which this workflow does not copy.

Run the source-library and publishing tests with:

```bash
npm run test:source-library
npm run test:source-publishing
npm run test:feed-xml
npm run test:seed-safety
```

### 4. Run Development Server
```bash
npm run dev
```
Open `http://localhost:3000` (or `http://localhost:5000`) in your browser to view the application.

### 5. Production Build
```bash
npm run build
```

---

## License
MIT License. Created by Ahmed Saffar.
