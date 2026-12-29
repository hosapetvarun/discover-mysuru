# Discover Mysuru

A polished, responsive vanilla HTML5, CSS3, and ES-module JavaScript tourism guide for Mysuru, Karnataka—built with zero backend and zero framework dependencies.

## Run locally

From this folder, start any static HTTP server:

```powershell
# With Node.js
npx serve .

# Or with Python
python -m http.server 4173
```

Then open `http://localhost:4173` (or the port shown by your server).

## Pages & Features

- **Home (`index.html`)** — High-contrast illuminated Mysore Palace hero, featured destinations, theme categories, highlights collage, trip-planner CTA, and practical travel tips.
- **Explore (`explore.html`)** — Search, category & duration filters, sorting, URL-synced filters, clear favourites-mode banner & toggle chip, and persistent bookmarks (`localStorage`).
- **Destination Details (`place.html?id=...`)** — Full overview, verified timings/fees/photography notes (last checked `2026-12-30`), official reference links, favourite & trip-planner toggles, Google Maps directions, JSON-LD `TouristAttraction` metadata, and related places.
- **Interactive Map (`map.html`)** — Leaflet 1.9.4 (with SHA-384 SRI hashes) + OpenStreetMap tiles, search/category filtering, accessible keyboard list navigation, tile-error & CDN fallback handling, single reusable user geolocation marker, and inline status notices.
- **Trip Planner (`trip-planner.html`)** — Add/remove/reorder stops, auto-grouped multi-day views (`One day`, `Two days`, `Weekend`), start date display, sightseeing-time totals, browse search & category filter, one-click import from saved favourites, and print-ready styles.
- **Travel Guide (`travel-guide.html`)** — How to reach, local transport, visitor guidelines, travel tips, suggested itineraries, FAQs, official tourism contact portals, and privacy/terms/browser-storage notices.
- **Error Page (`404.html`)** — Branded fallback page for unknown routes.

## Media & Attribution

- All 16 attraction photographs and the hero image are stored locally and optimized in `assets/images/`.
- Attraction photos were sourced from **Wikimedia Commons** (Creative Commons licenses) and the illuminated Mysore Palace hero from **Karnataka Tourism**.
- Inline SVG icons (`js/icons.js`) and brand mark (`assets/logo/discover-mysuru-mark.svg`, `assets/logo/favicon.svg`) remove the need for external icon libraries.

## External Dependencies

- Google Fonts (`Cormorant Garamond` and `Poppins`)
- Leaflet `1.9.4` (loaded only on `map.html`, with Subresource Integrity hashes)
- OpenStreetMap tiles (on `map.html`)

## Deployment Notes

Because no production domain is configured in this repository:
- Add `<link rel="canonical" href="...">` to each HTML page and create `sitemap.xml` with your live domain before indexing.
- The footer newsletter validates email input locally and clearly states that live email delivery requires a backend service.
- Visitor hours, fees, and photography policies change periodically; confirm on the linked official portal before travel.
