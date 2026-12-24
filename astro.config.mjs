// @ts-check
import { readdirSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

// Pure static site. The booking handler lives in `functions/api/book.ts`,
// which Cloudflare Pages picks up as a Pages Function automatically — no
// Astro adapter required.

// Standalone pages in public/, which the sitemap integration cannot see.
const standalone = [
  ...['security', 'network', 'secai'].map((s) => `https://vfrazier.app/${s}-plus-pbqs/`),
  ...readdirSync('public/nitic-proxmox/lessons').filter((d) => !d.startsWith('.')).map((d) => `https://vfrazier.app/nitic-proxmox/lessons/${d}/`),
];

export default defineConfig({
  site: 'https://vfrazier.app',
  output: 'static',
  integrations: [mdx(), sitemap({ customPages: standalone })],
  prefetch: {
    prefetchAll: false,
    defaultStrategy: 'hover',
  },
});
