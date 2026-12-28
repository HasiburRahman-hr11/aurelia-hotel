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

## Zero-Env Frontend Mode (Vercel Ready)

AURELIA now runs **100% in the browser** with zero required environment variables (no Supabase or Stripe keys needed to deploy on Vercel). All rooms, bookings, availability checks, authentication sessions, guest profiles, and admin changes persist in `localStorage` via [`src/lib/client-store.ts`](./src/lib/client-store.ts), structured cleanly so you can swap it for a MongoDB / Express MERN backend later.

### Deploy to Vercel

1. Push this repo to GitHub.
2. Import it in **Vercel** (Next.js auto-detected).
3. Leave **Environment Variables empty** and click **Deploy**.

### Local Quick Start

```bash
npm install
npm run typecheck
npm test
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
   SUPABASE_URL=...
   SUPABASE_ANON_KEY=...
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
