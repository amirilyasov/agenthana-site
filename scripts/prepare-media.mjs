#!/usr/bin/env node
/**
 * prepare-media.mjs
 * Deterministic build-time image pipeline for agenthana.com:
 * - Reads src/content/images.json and validates all entries + master files.
 * - Generates AVIF + WebP at 640, 1280, and 2048 px wide into public/media/.
 * - Generates a 24px blurred WebP LQIP base64 data URI per image.
 * - Generates public/og-default.jpg (1200x630 JPEG) from the first featured image.
 * - Writes src/generated/media-manifest.json with exact dimensions (zero CLS).
 * - Uses content-hash caching so repeated dev/build runs stay fast.
 */

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, 'src', 'content');
const MASTERS_DIR = path.join(ROOT, 'src', 'assets', 'masters');
const PUBLIC_DIR = path.join(ROOT, 'public');
const MEDIA_OUT_DIR = path.join(PUBLIC_DIR, 'media');
const GENERATED_DIR = path.join(ROOT, 'src', 'generated');
const CACHE_PATH = path.join(GENERATED_DIR, '.media-cache.json');
const MANIFEST_PATH = path.join(GENERATED_DIR, 'media-manifest.json');
const OG_OUT_PATH = path.join(PUBLIC_DIR, 'og-default.jpg');

const TARGET_WIDTHS = [640, 1280, 2048];
const VALID_CATEGORIES = new Set(['people', 'places', 'things', 'upgrades']);
const VALID_ASPECTS = new Set(['3:2', '4:5', '2:3', '16:9']);

async function fileExists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function sha256File(filePath) {
  const buf = await fs.readFile(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
}

function sanitizeId(str) {
  return str.replace(/[^a-zA-Z0-9_-]/g, '-');
}

async function loadCache() {
  try {
    const raw = await fs.readFile(CACHE_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

async function processAsset(slugKey, fileName, cache) {
  const masterPath = path.join(MASTERS_DIR, fileName);
  if (!(await fileExists(masterPath))) {
    throw new Error(`Missing master image: src/assets/masters/${fileName}`);
  }

  const hash = await sha256File(masterPath);
  const meta = await sharp(masterPath).metadata();
  if (!meta.width || !meta.height) {
    throw new Error(`Unable to read image dimensions for ${fileName}`);
  }

  const baseName = `${sanitizeId(slugKey)}-${hash}`;
  const widths = TARGET_WIDTHS.filter((w) => w <= meta.width);
  if (widths.length === 0) {
    widths.push(meta.width);
  } else if (widths[widths.length - 1] < 2048 && meta.width < 2048 && !widths.includes(meta.width)) {
    widths.push(meta.width);
  }

  const cacheEntry = cache[baseName];
  let allPresent = Boolean(cacheEntry && cacheEntry.lqip);
  if (allPresent) {
    for (const w of widths) {
      const avifExists = await fileExists(path.join(MEDIA_OUT_DIR, `${baseName}-${w}.avif`));
      const webpExists = await fileExists(path.join(MEDIA_OUT_DIR, `${baseName}-${w}.webp`));
      if (!avifExists || !webpExists) {
        allPresent = false;
        break;
      }
    }
  }

  let lqip;
  if (allPresent) {
    lqip = cacheEntry.lqip;
  } else {
    for (const w of widths) {
      const resized = sharp(masterPath).rotate().resize({ width: w, withoutEnlargement: true });
      await resized
        .clone()
        .avif({ quality: w >= 2048 ? 64 : 58, effort: 4 })
        .toFile(path.join(MEDIA_OUT_DIR, `${baseName}-${w}.avif`));
      await resized
        .clone()
        .webp({ quality: w >= 2048 ? 84 : 80 })
        .toFile(path.join(MEDIA_OUT_DIR, `${baseName}-${w}.webp`));
    }

    const lqipBuf = await sharp(masterPath)
      .rotate()
      .resize({ width: 24, withoutEnlargement: true })
      .blur(1.4)
      .webp({ quality: 45 })
      .toBuffer();
    lqip = `data:image/webp;base64,${lqipBuf.toString('base64')}`;
    cache[baseName] = { lqip, widths };
  }

  const avifSrcset = widths.map((w) => `/media/${baseName}-${w}.avif ${w}w`).join(', ');
  const webpSrcset = widths.map((w) => `/media/${baseName}-${w}.webp ${w}w`).join(', ');
  const midWidth = widths.includes(1280) ? 1280 : widths[widths.length - 1];
  const maxWidth = widths[widths.length - 1];

  return {
    width: meta.width,
    height: meta.height,
    widths,
    avifSrcset,
    webpSrcset,
    fallbackSrc: `/media/${baseName}-${midWidth}.webp`,
    lightboxAvif: `/media/${baseName}-${maxWidth}.avif`,
    lightboxWebp: `/media/${baseName}-${maxWidth}.webp`,
    lqip,
    keepFiles: new Set(
      widths.flatMap((w) => [`${baseName}-${w}.avif`, `${baseName}-${w}.webp`])
    ),
  };
}

async function main() {
  await fs.mkdir(MEDIA_OUT_DIR, { recursive: true });
  await fs.mkdir(GENERATED_DIR, { recursive: true });

  const imagesRaw = await fs.readFile(path.join(CONTENT_DIR, 'images.json'), 'utf8');
  const images = JSON.parse(imagesRaw);
  if (!Array.isArray(images) || images.length === 0) {
    throw new Error('src/content/images.json must contain a non-empty array of image entries.');
  }

  // Validate videos.json syntax as well
  const videosRaw = await fs.readFile(path.join(CONTENT_DIR, 'videos.json'), 'utf8');
  const videos = JSON.parse(videosRaw);
  if (!Array.isArray(videos)) {
    throw new Error('src/content/videos.json must be a JSON array.');
  }

  const seenIds = new Set();
  const cache = await loadCache();
  const keepFiles = new Set();
  const preparedImages = [];

  for (const entry of images) {
    if (!entry.id || typeof entry.id !== 'string') {
      throw new Error(`Image entry missing string "id": ${JSON.stringify(entry)}`);
    }
    if (seenIds.has(entry.id)) {
      throw new Error(`Duplicate image id in images.json: "${entry.id}"`);
    }
    seenIds.add(entry.id);

    if (!VALID_CATEGORIES.has(entry.category)) {
      throw new Error(`Invalid category "${entry.category}" on "${entry.id}"`);
    }
    if (!VALID_ASPECTS.has(entry.aspect)) {
      throw new Error(`Invalid aspect "${entry.aspect}" on "${entry.id}"`);
    }
    if (!entry.alt || typeof entry.alt !== 'string') {
      throw new Error(`Image "${entry.id}" must include descriptive alt text.`);
    }

    const mainAsset = await processAsset(entry.id, entry.file, cache);
    mainAsset.keepFiles.forEach((f) => keepFiles.add(f));
    const { keepFiles: _k1, ...media } = mainAsset;

    let beforeMedia = null;
    if (entry.before) {
      const beforeAsset = await processAsset(`${entry.id}-before`, entry.before, cache);
      beforeAsset.keepFiles.forEach((f) => keepFiles.add(f));
      const { keepFiles: _k2, ...bMedia } = beforeAsset;
      beforeMedia = bMedia;
    }

    preparedImages.push({
      id: entry.id,
      title: entry.title,
      category: entry.category,
      file: entry.file,
      alt: entry.alt,
      aspect: entry.aspect,
      featured: Boolean(entry.featured),
      before: entry.before ?? null,
      notes: entry.notes ?? '',
      media,
      beforeMedia,
    });
  }

  // Prune stale generated files in public/media/
  const existingFiles = await fs.readdir(MEDIA_OUT_DIR);
  for (const fname of existingFiles) {
    if (!keepFiles.has(fname)) {
      await fs.unlink(path.join(MEDIA_OUT_DIR, fname));
    }
  }

  // Generate 1200x630 Open Graph JPEG from first featured image (fallback: first image)
  const ogEntry = preparedImages.find((img) => img.featured) ?? preparedImages[0];
  const ogSource = path.join(MASTERS_DIR, ogEntry.file);
  await sharp(ogSource)
    .rotate()
    .resize(1200, 630, { fit: 'cover', position: 'attention' })
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(OG_OUT_PATH);

  const manifest = {
    generatedAt: new Date().toISOString(),
    ogImage: '/og-default.jpg',
    ogWidth: 1200,
    ogHeight: 630,
    images: preparedImages,
  };

  await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  await fs.writeFile(CACHE_PATH, JSON.stringify(cache, null, 2) + '\n', 'utf8');

  console.log(
    `[prepare-media] Processed ${preparedImages.length} image(s) -> public/media/ (${keepFiles.size} variants) + public/og-default.jpg (from ${ogEntry.id}).`
  );
}

main().catch((err) => {
  console.error('[prepare-media] ERROR:', err.message);
  process.exit(1);
});
