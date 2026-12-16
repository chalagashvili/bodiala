<img src="assets/icon.svg" width="64" height="64" alt="Bodiala Travel">

# Bodiala Travel — "Solar Portal" Web App

Full-stack **Astro 5** web platform for **Bodiala Travel Agency (`ბოდიალა თრეველი`)** in Tbilisi, Georgia — fusing **Solar Editorial** warmth & lifted modern shadows with a **Kinetic Portal** 3D inside-scroll fly-through, an interactive Three.js 3D flight globe + mechanical Solari departure board, bilingual **Georgian + English AI Tour Search**, and an **Admin Studio** with a **1-Click Novatour.ge Research Link Importer**.

## Running Locally

```bash
npm install
npm run dev       # http://localhost:4321
```

## Production Build & Server

```bash
npm run check     # astro check && tsc --noEmit
npm run build     # builds standalone SSR server to ./dist/server/entry.mjs
npm run start     # node ./dist/server/entry.mjs
```

## Key Routes

- `/` — Fused **Solar Editorial × Kinetic Portal** 7-act landing page
- `/explore` — **AI Trip Studio** with natural-language Georgian/English search, GEL budget histogram slider, dynamic traveler mode pricing (`1 / 2 / 4 Friends / Family 2+2`), interactive route map, and tour comparison dock
- `/tours/[slug]` — Tour detail, multi-city route breakdown, hotel tier & month selector, live price configurator & WhatsApp concierge lock
- `/admin` — **Agency Admin Studio** (Tours CRUD, 1-Click `novatour.ge/research/?...` link importer with live markup rules, Georgian Facebook post generator, Leads CRM, `#დღისფოტობოდიალასგან` daily postcard manager)

## Demo Admin Credentials

- **Email:** `mariami@bodiala.ge` (override via `ADMIN_EMAIL`)
- **Password:** `bodiala2026` (override via `ADMIN_PASSWORD`)
- **Optional Gemini AI Search Key:** `GEMINI_API_KEY` (built-in bilingual Georgian/English NLP engine runs automatically with zero external API keys required)
