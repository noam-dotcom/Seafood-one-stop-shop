# SeaHub — Global Seafood B2B Platform

The Bloomberg + Alibaba + LinkedIn of the seafood world. A B2B marketplace with live price intelligence, AI-powered purchasing tools, group buying, and supplier verification.

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19
- **Styling:** Tailwind CSS + Radix UI
- **Charts:** Recharts
- **Animations:** Framer Motion
- **Language:** TypeScript

## Local Development

```bash
npm install   # .npmrc sets legacy-peer-deps automatically
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy on Vercel

### Steps

1. Push this repo to GitHub (`github.com/noam-dotcom/Seafood-one-stop-shop`)
2. Go to [vercel.com](https://vercel.com) → **New Project** → Import the repository
3. Vercel auto-detects Next.js — no build settings need changing
4. Click **Deploy**

The `.npmrc` file at the repo root sets `legacy-peer-deps=true`, so Vercel's install step works out of the box with no extra configuration.

### Build settings (auto-detected)

| Setting | Value |
|---|---|
| Framework | Next.js |
| Build command | `npm run build` |
| Output directory | `.next` (default) |
| Install command | `npm install` |

> **Note:** Do **not** override the install command in Vercel. The `.npmrc` handles the peer-dep flag automatically.

### Environment variables

The admin panel (`/admin`) requires these variables. See `.env.example`. Set them in the Vercel dashboard under **Settings → Environment Variables**, and in `.env.local` for local development (never commit it, it is excluded by `.gitignore`).

| Variable | Description |
|---|---|
| `ADMIN_USERNAME` | Admin login username |
| `ADMIN_PASSWORD_HASH` | scrypt hash of the admin password. Generate with `npm run admin:hash -- "<password>"` |
| `ADMIN_SESSION_SECRET` | Random string (32+ chars) used to sign the admin session cookie. Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |

The login is checked on the server (`app/api/admin/login`), which sets a signed HttpOnly cookie. `proxy.ts` blocks `/admin` and `/api/admin/*` without a valid session. Changing `ADMIN_SESSION_SECRET` signs out every active session.

All variables exposed to the browser must be prefixed with `NEXT_PUBLIC_`. The admin variables must **not** be.

### Scripts

```bash
npm run dev      # Start dev server on :3000
npm run build    # Production build
npm run start    # Serve production build locally
npm run lint     # ESLint check
npm run admin:hash -- "<password>"  # Generate ADMIN_PASSWORD_HASH
```

## Project Structure

```
app/                    # Next.js App Router pages
  page.tsx              # Home / dashboard
  marketplace/
    buy/                # Buyer marketplace
    sell/               # Seller marketplace
    group-buy/          # Group buy marketplace
  prices/               # Live price intelligence
  ai-buyer/             # AI buyer assistant
  ai-packaging/         # AI packaging designer
  platform-guide/       # How-to guide
  knowledge/            # Species knowledge base
  news/                 # Industry news
  recipes/              # Seafood recipes
  register/producer/    # Producer registration
components/             # Shared React components
lib/                    # Data, utilities, i18n
public/                 # Static assets
```
