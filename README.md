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
- `/admin` manages tours, Novatour imports, social posts, inquiries, photos, and agency settings. Imports require active offers with a price.

Flight geography uses [D3](https://d3js.org/d3-geo/azimuthal#geoOrthographic) and the [World Atlas](https://github.com/topojson/world-atlas) distribution of Natural Earth data. The globe uses local SVG paths. The [Lake Como illustration](public/images/lake-como.webp) was generated for the four-city Italian itinerary.
