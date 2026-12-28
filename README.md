# AURELIA — Beyond the Ordinary

A complete, production-ready cinematic scroll-driven 3D luxury hotel experience and full-stack reservation platform built with **Next.js (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Three.js / React Three Fiber**, **GSAP ScrollTrigger**, **Framer Motion**, **Supabase PostgreSQL**, and **Stripe**.

---

## Features

- **Cinematic Scroll-Driven 3D Experience** — Drone-style `CatmullRomCurve3` camera journey through an original procedural 3D luxury hotel architecture (aerial arrival, porte-cochère entrance, grand lobby with celestial chandelier, fine dining wing, infinity swimming pool terrace, spa/events panorama, and signature suite interior), complete with dynamic lighting, floating hotspots, scene checkpoints, and a graceful WebGL fallback.
- **Full Editorial Website** — Floating adaptive navigation, mobile drawer, facilities showcase, rooms & suites collection, and dedicated room detail pages with interactive photo galleries.
- **Real-Time Booking Engine** — Multi-step reservation flow (`/booking`) with date validation, min/max stay enforcement, guest capacity checks, live database availability, optional stay enhancements, and server-side dynamic pricing (10% service charge + 12% tax).
- **Atomic Double-Booking Protection** — Serialized transactional reservation logic preventing conflicting overbookings beyond room inventory (implemented both as a PostgreSQL RPC function `create_booking_atomic` for Supabase and an async transaction lock in the local dev store).
- **Stripe Payment Architecture + Pay at Hotel** — Secure Stripe Checkout session creation (`/api/checkout/stripe`), webhook signature verification (`/api/webhooks/stripe`), and webhook idempotency tracking. When Stripe credentials are omitted, Pay at Hotel operates seamlessly.
- **Authentication & Guest Account** — Secure sign up, login, logout, password hashing (`scrypt` with salt), HMAC-SHA256 signed HttpOnly cookies, profile management, reservation history, and cancellation requests.
- **Role-Protected Admin Dashboard** — `/admin` console strictly enforced on both client and server for overview KPIs, booking search/filter/status updates, room CRUD & pricing controls, and guest summaries.

---

## Quick Start (Local Development Mode)

AURELIA runs immediately out of the box with its built-in persistent local JSON database (`.aurelia-local-db.json`) when Supabase env vars are not configured.

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template
cp .env.example .env.local

# 3. Run typecheck and automated tests
npm run typecheck
npm test

# 4. Build and start production server
npm run build
npm start
```

Open `http://localhost:3000`.

### Local Dev Demo Accounts

- **Admin**: `admin@aurelia.hotel` / `AureliaAdmin!2026`
- **Guest**: `guest@aurelia.hotel` / `AureliaGuest!2026`

> Change all passwords and `AURELIA_SESSION_SECRET` before deploying to production.

---

## Supabase Production Setup

1. Create a Supabase project.
2. Run [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql) in the SQL Editor.
3. Run [`supabase/seed.sql`](./supabase/seed.sql) to populate rooms, amenities, images, and extra services.
4. Set these environment variables in `.env.local` (or Vercel project settings):
   ```env
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...
   ```

---

## Stripe Test-Mode Setup

1. Create a Stripe account and switch to **Test Mode**.
2. Set your keys in `.env.local`:
   ```env
   STRIPE_SECRET_KEY=sk_test_...
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   ```
3. Forward webhooks locally using Stripe CLI:
   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```

---

## Automated Testing

- **Unit & Integration Tests (Vitest)**: `npm test`
- **End-to-End Tests (Playwright)**: `npm run test:e2e`
- **TypeScript Check**: `npm run typecheck`
- **Production Build**: `npm run build`

---

## Asset Attribution

Procedural 3D architecture, lighting, chandelier, pool, and suite interiors are original Three.js geometry authored specifically for AURELIA. Editorial photography URLs reference Unsplash royalty-free architectural hospitality photography.
