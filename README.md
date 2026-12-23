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

### 2. Install Dependencies
```bash
npm install
```

### 3. Seed Initial Database Content (Optional)
```bash
npm run seed
```

**Default Credentials:**
* **Super Admin:** `admin@byline.com` / `adminpassword123`
* **Author Clara:** `clara@byline.com` / `authorpassword123`
* **Author Julian:** `julian@byline.com` / `authorpassword123`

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

### Licensed source library and explicit republication

Source imports stay private in `source_items` and start as `unreviewed`; importing never creates public posts. OpenAlex is CC0 metadata-only and is excluded from article publishing.

- **Common Pile News:** accepts per-record CC BY/CC BY-SA metadata. Its dataset warns that individual license metadata can be inaccurate, so verify the original source before reuse.
- **Wikimedia:** checks live edition rights, stores an attributed extract and revision link, and does not import media.
- **OpenAlex:** stores bibliographic metadata only; abstracts and full text are not copied.
- **RSS:** requires explicit reuse terms and attribution. The example feed is Global Voices CC BY 3.0; third-party media is excluded.

Use the project's Session Pooler URL and CA certificate for the migration; TLS verification remains enabled. Set `SUPABASE_DB_SSL_CA` to the local CA path, then run:

```bash
npm run setup:source-library
```

Preview sources first; `--confirm-import` is required for private staging writes. `WIKIMEDIA_USER_AGENT`, `LICENSED_RSS_FEEDS`, and an OpenAlex API key for large imports belong in the private `.env`, never in a `NEXT_PUBLIC_` variable.

```bash
npm run ingest:sources -- --source common-pile --limit 20
npm run ingest:sources -- --source wikimedia --query "software engineering" --limit 20
npm run ingest:sources -- --source openalex --query "climate adaptation" --limit 100
npm run ingest:sources -- --source rss --limit 20
```

Public republication is a separate, deliberate command. It accepts only validated source domains, licenses, attribution, and full text; it adds visible source/license credit, labels short Wikimedia extracts as reference briefs, and marks records approved only after the public posts are verified. OpenAlex metadata remains private. Preview first, then pass the exact authorized count:

```bash
npm run publish:source-items
npm run publish:source-items -- --confirm-publish --expected-count 135
```

This publishes licensed source text, not original reporting, and does not guarantee search impressions. Check source-specific exceptions; this workflow copies no images or other media. If credentials were ever committed, rotate them with their providers; changing this template does not remove historical Git data.

Run focused source checks with:

```bash
npm run test:source-library
npm run test:source-publishing
```
