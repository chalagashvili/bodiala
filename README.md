# Bodiala Travel

Georgian-first travel catalog and agency workspace. Built with Astro SSR, React, Tailwind CSS, and Node's built-in SQLite. Use Node 24 and npm.

## Development

```sh
npm ci
npm run dev
```

The public catalog runs without credentials. To enable the admin area, set `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `ADMIN_SECRET` in the server environment. Use a separate random signing secret. The server reads the values from `process.env` at runtime. Keep credentials out of version control and client builds.

## Production

```sh
npm run check
npm run build
npm start
```

The Docker image listens on port 4321. Mount a persistent volume at `/app/data` for `bodiala.db` and uploaded photos. Rotate `ADMIN_SECRET` to invalidate existing sessions. The optional `GEMINI_API_KEY` enables external search assistance. The local Georgian and English parser works without an API key.

## Pages

- `/` opens with the Positano arch, featured tour cards, flight globe, rail itineraries, group fares, and daily postcards. Scrolling is native. Smaller landscape screens and reduced-motion users get manual card controls.
- `/explore` supports shareable filters, Georgian and English search, saved tours, price comparison, and a map view.
- `/tours/[slug]` shows accommodation, departure options, group pricing, and a booking inquiry form.
- `/admin` manages tours, Novatour imports, social posts, inquiries, photos, and agency settings. Imports require active offers with a price. See the [operator guide](docs/admin.md) for inbox behavior and local regression checks.

Flight geography uses [D3](https://d3js.org/d3-geo/azimuthal#geoOrthographic) and the [World Atlas](https://github.com/topojson/world-atlas) distribution of Natural Earth data. The globe uses local SVG paths. The [Lake Como illustration](public/images/lake-como.webp) was generated for the four-city Italian itinerary.

## Responsive images and cold loads

Use Node 24. `npm run images` generates AVIF and WebP variants from the JPEG, WebP and AVIF originals under `public/images`. Development, checks and production builds run it automatically. Generated files are ignored by Git. Uploaded photos keep the original and add WebP sizes in the persistent volume. Existing uploads without variants still work.

To measure every published page and the admin sign-in page, install dependencies with `npm ci` and run the following against a production build. Set `CHROME_PATH` if Google Chrome is installed elsewhere.

```sh
node scripts/cold-load.mjs http://localhost:4321 > runs.jsonl
```

The script uses fresh Chrome contexts, disables browser caching and repeats each route three times in desktop and mobile profiles. It fails on page errors, incomplete timing data or document overflow.

Run `node scripts/check-layout.mjs http://localhost:4321` to check both language settings at 14 viewport sizes from 320 × 568 through 1366 × 768. This covers every published tour, the homepage, Explore and the sign-in screen. It also opens the traveler dropdown using desktop keyboard and mobile touch controls. See the [cold-load results](docs/cold-load.md) for the benchmark method and per-page measurements.
