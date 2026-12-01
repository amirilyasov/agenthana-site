# Agent Hana — `agenthana.com`

Photoreal AI-assisted imagery portfolio by Amir Ilyasov. Built with **Astro 5 (static output)**, **TypeScript**, **Tailwind CSS v4**, and a deterministic **`sharp`** responsive media pipeline.

---

## Brand & Contact Config

Edit **one file**: [`src/site.config.ts`](./src/site.config.ts)

- Brand name, wordmark (`AGENT HANA`), byline, tagline
- Contact email (`info@agenthana.com`) and Instagram handle/URL
- Analytics toggle (`analytics.enabled` is `false` by default; supports Cloudflare Web Analytics or Plausible)

---

## Adding or Replacing Images (1 File + 1 JSON Entry)

1. Drop your full-resolution master (~2,500 px on the long edge, PNG/JPG/WebP) into:
   ```
   src/assets/masters/
   ```
2. Add (or update) one entry in [`src/content/images.json`](./src/content/images.json):
   ```json
   {
     "id": "places-04-laundromat",
     "title": "Laundromat, 2 a.m.",
     "category": "places",
     "file": "places-04-laundromat.png",
     "alt": "Empty neighbourhood laundromat at night lit by pink neon",
     "aspect": "3:2",
     "featured": true,
     "before": null,
     "notes": "Seedream 5.5, 1 edit pass"
   }
   ```
   - `category`: `"people"` | `"places"` | `"things"` | `"upgrades"`
   - `aspect`: `"3:2"` | `"4:5"` | `"2:3"` | `"16:9"`
   - `featured`: `true` includes the image in the full-bleed Hero crossfade. The **first** `featured: true` image automatically becomes the `1200×630` Open Graph preview (`/og-default.jpg`).
   - `before`: set to the filename of the original photo in `src/assets/masters/` to automatically add a Before/After drag slider to the **Upgrades** section.
3. Build or push:
   ```bash
   npm run build
   git add src/assets/masters src/content/images.json
   git commit -m "feat(media): add places-04-laundromat"
   git push origin main
   ```

The `prebuild` script (`scripts/prepare-media.mjs`) automatically generates:
- **AVIF + WebP** at `640`, `1280`, and `2048` px wide in `public/media/` (gitignored; rebuilt on every deploy)
- **24 px blurred WebP LQIP** data URIs + exact `width`/`height` (zero layout shift)
- **`public/og-default.jpg`** (`1200×630` JPEG for iMessage, Instagram DMs, and social cards)

---

## Adding Short Videos Later

1. Put your MP4/WebM clip and poster image inside `public/videos/`.
2. Add an entry to [`src/content/videos.json`](./src/content/videos.json):
   ```json
   [
     {
       "id": "reel-01-espresso",
       "title": "Morning Espresso — 9:16",
       "file": "reel-01-espresso.mp4",
       "poster": "reel-01-espresso.jpg",
       "aspect": "9:16",
       "loop": true
     }
   ]
   ```
3. The **Motion** strip appears automatically as soon as `videos.json` is non-empty.

---

## Local Development

```bash
npm install
npm run dev      # runs prepare:media + starts Astro dev server
npm run build    # runs prepare:media + astro check + static build into dist/
npm run preview  # previews dist/ locally
```

To regenerate the 6 starter placeholder masters (if missing):
```bash
npm run generate:placeholders
```

---

## Deploying to Cloudflare

- **Platform:** Cloudflare Workers with Static Assets ([`cloudflare.config.ts`](./cloudflare.config.ts))
- **Build command:** `npm run build`
- **Deploy command (production `main`):** `npx cf deploy ./dist`
- **Non-production branch previews:** `npx cf workers versions create ./dist`
- **Output directory:** `dist`
- **Node version:** `22+` (verified on Node `24.11.1`)
- Every push to `main` deploys to production (`https://agenthana.com`); other branches get automatic preview URLs.
- Raw masters in `src/assets/masters/` are never copied into `dist/` — only optimized AVIF/WebP variants and `og-default.jpg` are published.
