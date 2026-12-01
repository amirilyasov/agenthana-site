#!/usr/bin/env node
/**
 * generate-placeholders.mjs
 * Creates 6 high-resolution editorial starter placeholders (plus 1 "before" image)
 * in src/assets/masters/ so the responsive AVIF/WebP pipeline, LQIP placeholders,
 * masonry aspect ratios, lightbox, OG 1200x630 image, and before/after slider can
 * be verified immediately before real photography arrives.
 *
 * Safe to re-run: skips any file that already exists unless --force is passed.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const MASTERS_DIR = path.join(ROOT, 'src', 'assets', 'masters');
const FORCE = process.argv.includes('--force');

const SPECS = [
  {
    file: 'places-01-laundromat.png',
    width: 2400,
    height: 1600,
    bgA: '#0f1016',
    bgB: '#261822',
    glowA: '#e0a458',
    glowB: '#c85b7c',
    glowAX: '28%',
    glowAY: '44%',
    glowBX: '76%',
    glowBY: '36%',
    label: 'PLACES · 3:2',
    title: 'Laundromat, 2 a.m.',
  },
  {
    file: 'people-01-window-light.png',
    width: 1920,
    height: 2400,
    bgA: '#111110',
    bgB: '#26201a',
    glowA: '#e0a458',
    glowB: '#6a5640',
    glowAX: '62%',
    glowAY: '32%',
    glowBX: '34%',
    glowBY: '72%',
    label: 'PEOPLE · 4:5',
    title: 'Morning Window, Astoria',
  },
  {
    file: 'things-01-espresso-bar.png',
    width: 1600,
    height: 2400,
    bgA: '#0e0c0a',
    bgB: '#291c11',
    glowA: '#e0a458',
    glowB: '#8c5a2b',
    glowAX: '48%',
    glowAY: '42%',
    glowBX: '56%',
    glowBY: '78%',
    label: 'THINGS · 2:3',
    title: 'First Pull',
  },
  {
    file: 'places-02-rain-avenue.png',
    width: 2400,
    height: 1350,
    bgA: '#0b0e12',
    bgB: '#1d2229',
    glowA: '#e0a458',
    glowB: '#4f7396',
    glowAX: '70%',
    glowAY: '45%',
    glowBX: '24%',
    glowBY: '55%',
    label: 'PLACES · 16:9',
    title: 'Northern Blvd After Rain',
  },
  {
    file: 'people-02-gym-shadow.png',
    width: 1920,
    height: 2400,
    bgA: '#0c0c0c',
    bgB: '#201e1c',
    glowA: '#d49a52',
    glowB: '#595550',
    glowAX: '35%',
    glowAY: '30%',
    glowBX: '68%',
    glowBY: '66%',
    label: 'PEOPLE · 4:5',
    title: 'Chalk & Iron',
  },
  {
    file: 'upgrades-01-bayside-bistro.png',
    width: 2400,
    height: 1600,
    bgA: '#120e0b',
    bgB: '#332214',
    glowA: '#ebb671',
    glowB: '#a86432',
    glowAX: '58%',
    glowAY: '40%',
    glowBX: '30%',
    glowBY: '65%',
    label: 'AFTER · AGENT HANA',
    title: 'Bayside Bistro — Upgraded Light',
  },
  {
    file: 'upgrades-01-bayside-bistro-before.png',
    width: 2400,
    height: 1600,
    bgA: '#23282a',
    bgB: '#3b4244',
    glowA: '#9fb0b2',
    glowB: '#6d787a',
    glowAX: '50%',
    glowAY: '32%',
    glowBX: '30%',
    glowBY: '70%',
    label: 'BEFORE · PHONE SNAPSHOT',
    title: 'Bayside Bistro — Raw Fluorescent',
  },
];

function escapeXml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function buildSvg(spec) {
  const { width, height, bgA, bgB, glowA, glowB, glowAX, glowAY, glowBX, glowBY } = spec;
  const label = escapeXml(spec.label);
  const title = escapeXml(spec.title);
  const cx = Math.round(width * 0.5);
  const cy = Math.round(height * 0.5);
  const framePad = Math.round(Math.min(width, height) * 0.06);
  const fontSizeTitle = Math.round(Math.min(width, height) * 0.038);
  const fontSizeLabel = Math.round(Math.min(width, height) * 0.017);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bgA}"/>
      <stop offset="100%" stop-color="${bgB}"/>
    </linearGradient>
    <radialGradient id="g1" cx="${glowAX}" cy="${glowAY}" r="52%">
      <stop offset="0%" stop-color="${glowA}" stop-opacity="0.52"/>
      <stop offset="55%" stop-color="${glowA}" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="${glowA}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="g2" cx="${glowBX}" cy="${glowBY}" r="48%">
      <stop offset="0%" stop-color="${glowB}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="${glowB}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="floor" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.62"/>
    </linearGradient>
    <filter id="grain">
      <feTurbulence type="fractalNoise" baseFrequency="0.68" numOctaves="3" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
      <feComponentTransfer>
        <feFuncA type="linear" slope="0.065"/>
      </feComponentTransfer>
    </filter>
  </defs>

  <rect width="${width}" height="${height}" fill="url(#bg)"/>
  <rect width="${width}" height="${height}" fill="url(#g1)"/>
  <rect width="${width}" height="${height}" fill="url(#g2)"/>

  <!-- Subtle architectural horizon & key-light beams -->
  <line x1="${framePad}" y1="${Math.round(height * 0.64)}" x2="${width - framePad}" y2="${Math.round(height * 0.64)}" stroke="#ffffff" stroke-opacity="0.07" stroke-width="2"/>
  <circle cx="${cx}" cy="${Math.round(height * 0.45)}" r="${Math.round(Math.min(width, height) * 0.22)}" fill="none" stroke="#ffffff" stroke-opacity="0.08" stroke-width="2"/>
  <rect x="${framePad}" y="${framePad}" width="${width - framePad * 2}" height="${height - framePad * 2}" fill="none" stroke="#ffffff" stroke-opacity="0.1" stroke-width="2"/>

  <rect y="${Math.round(height * 0.45)}" width="${width}" height="${Math.round(height * 0.55)}" fill="url(#floor)"/>
  <rect width="${width}" height="${height}" filter="url(#grain)"/>

  <text x="${cx}" y="${cy - Math.round(fontSizeTitle * 0.55)}" text-anchor="middle" fill="#e0a458" fill-opacity="0.88" font-family="Segoe UI, Arial, sans-serif" font-size="${fontSizeLabel}" letter-spacing="8">${label}</text>
  <text x="${cx}" y="${cy + Math.round(fontSizeTitle * 0.6)}" text-anchor="middle" fill="#f2f2ee" fill-opacity="0.92" font-family="Segoe UI, Arial, sans-serif" font-weight="300" font-size="${fontSizeTitle}" letter-spacing="1.5">${title}</text>
  <text x="${cx}" y="${height - framePad - Math.round(fontSizeLabel * 1.4)}" text-anchor="middle" fill="#f2f2ee" fill-opacity="0.42" font-family="Segoe UI, Arial, sans-serif" font-size="${Math.round(fontSizeLabel * 0.85)}" letter-spacing="4">REPLACE MASTER IN SRC/ASSETS/MASTERS/</text>
</svg>`;
}

await fs.mkdir(MASTERS_DIR, { recursive: true });

let created = 0;
for (const spec of SPECS) {
  const outPath = path.join(MASTERS_DIR, spec.file);
  if (!FORCE) {
    try {
      await fs.access(outPath);
      console.log(`skip (exists): ${spec.file}`);
      continue;
    } catch {
      // file does not exist; generate it
    }
  }
  const svg = Buffer.from(buildSvg(spec), 'utf8');
  await sharp(svg).png({ compressionLevel: 9 }).toFile(outPath);
  created++;
  console.log(`created: ${spec.file} (${spec.width}x${spec.height})`);
}

console.log(`Placeholder masters ready (${created} created, ${SPECS.length - created} kept).`);
