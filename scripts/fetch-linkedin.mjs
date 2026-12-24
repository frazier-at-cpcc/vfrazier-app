// Refreshes the home page "Lately on LinkedIn" section.
//
// Opens the profile's activity page in headless Chromium, signed in with the
// LINKEDIN_LI_AT session cookie, and writes the newest public posts to
// src/content/linkedin-posts/<id>.json (plus each post's first image to
// src/assets/linkedin/). Run by .github/workflows/linkedin-posts.yml.
//
// It fails without touching existing content when it cannot sign in, finds no
// posts, or cannot tell which posts are public, so a broken scrape never
// empties the section. Diagnostics are counts and URLs only: this repo is
// public, so nothing from the signed-in page is logged or uploaded.
//
// Env: LINKEDIN_LI_AT (required), LINKEDIN_PROFILE (default "fraziersmith"),
//      LINKEDIN_MAX_POSTS (default 3), LINKEDIN_PAGE_URL (test override).
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const postsDir = path.join(root, 'src/content/linkedin-posts');
const imagesDir = path.join(root, 'src/assets/linkedin');

const profile = process.env.LINKEDIN_PROFILE || 'fraziersmith';
const maxPosts = Number(process.env.LINKEDIN_MAX_POSTS || 3);
const cookie = process.env.LINKEDIN_LI_AT;
const pageUrl = process.env.LINKEDIN_PAGE_URL || `https://www.linkedin.com/in/${profile}/recent-activity/all/`;
const isLive = !process.env.LINKEDIN_PAGE_URL;
const MAX_TEXT = 600;

function fail(message) {
  console.error(`fetch-linkedin: ${message}`);
  process.exitCode = 1;
}

// An activity id's high bits are its creation time in ms since the epoch, so
// the post date does not depend on LinkedIn's relative "3d" labels.
export function activityDate(id) {
  return new Date(Number(BigInt(id) >> 22n));
}

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

// Runs in the page. Selects by data-urn and URL shape, not by class names
// alone, because LinkedIn's class names change often.
function extract() {
  const seen = new Set();
  const out = [];
  for (const el of document.querySelectorAll('[data-urn^="urn:li:activity:"]')) {
    const id = el.getAttribute('data-urn').split(':').pop();
    if (!/^\d+$/.test(id) || seen.has(id)) continue;
    seen.add(id);
    const header = el.querySelector('.update-components-header, [class*="header__text"]');
    const textEl =
      el.querySelector('.update-components-text, .feed-shared-inline-show-more-text') ||
      [...el.querySelectorAll('span[dir="ltr"]')].sort((a, b) => b.innerText.length - a.innerText.length)[0];
    const labels = [...el.querySelectorAll('[aria-label], .visually-hidden, title')]
      .map((n) => n.getAttribute('aria-label') || n.textContent || '')
      .join(' | ');
    const images = [...el.querySelectorAll('img')]
      .map((img) => ({ src: img.currentSrc || img.src || img.getAttribute('data-delayed-url') || '', alt: img.alt || '' }))
      .filter((i) => /licdn\.com\/dms\/image/.test(i.src) && /feedshare|articleshare|videocover|image-shrink/.test(i.src));
    out.push({
      id,
      repost: /\brepost(ed)?\b/i.test(header ? header.innerText : ''),
      text: textEl ? textEl.innerText : '',
      hasVisibility: /visib/i.test(labels),
      isPublic: /visible to anyone|anyone on or off linkedin/i.test(labels),
      image: images[0] || null,
    });
  }
  return out;
}

function clean(text) {
  const t = text.replace(/…\s*(see )?more\s*$/i, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (t.length <= MAX_TEXT) return t;
  return t.slice(0, MAX_TEXT).replace(/\s+\S*$/, '') + '…';
}

async function main() {
  if (isLive && !cookie) {
    // Until the secret exists, a scheduled run is a no-op rather than a failure email every third day.
    if (process.env.GITHUB_EVENT_NAME === 'schedule') return console.log('::warning::LINKEDIN_LI_AT is not set, so no posts were fetched.');
    return fail('LINKEDIN_LI_AT is not set.');
  }

  // CHROMIUM_PATH lets a machine with its own Chromium skip `playwright install`.
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 1800 }, locale: 'en-US' });
    if (isLive) {
      await context.addCookies([
        { name: 'li_at', value: cookie, domain: '.www.linkedin.com', path: '/', httpOnly: true, secure: true },
      ]);
    }
    const page = await context.newPage();
    const response = await page.goto(pageUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    const landed = new URL(page.url());
    if (isLive && /\/(login|authwall|checkpoint|uas)\b/.test(landed.pathname)) {
      return fail(`not signed in (redirected to ${landed.pathname}). The li_at cookie has probably expired; update the LINKEDIN_LI_AT secret.`);
    }
    if (response && response.status() >= 400) {
      return fail(`activity page returned HTTP ${response.status()}. LinkedIn may be blocking this runner.`);
    }

    await page.waitForSelector('[data-urn^="urn:li:activity:"]', { timeout: 45_000 }).catch(() => {});
    // Nudge lazy-loaded images and the next batch of posts.
    for (let i = 0; i < 4; i++) {
      await page.mouse.wheel(0, 1400);
      await page.waitForTimeout(1200);
    }

    const found = await page.evaluate(extract);
    const own = found.filter((p) => !p.repost && (p.text.trim() || p.image));
    console.log(`fetch-linkedin: ${found.length} activity items, ${own.length} own posts, ${own.filter((p) => p.isPublic).length} public.`);
    if (found.length === 0) {
      return fail(`no posts found at ${landed.pathname} (title length ${(await page.title()).length}). The page markup may have changed.`);
    }
    if (!found.some((p) => p.hasVisibility)) {
      return fail('could not read any post\'s visibility, so nothing was published. The page markup may have changed.');
    }
    const posts = own.filter((p) => p.isPublic).slice(0, maxPosts);
    if (posts.length === 0) return fail('no public posts among the recent activity.');

    await fs.mkdir(postsDir, { recursive: true });
    await fs.mkdir(imagesDir, { recursive: true });
    const keepPosts = new Set(['.gitkeep']);
    const keepImages = new Set(['.gitkeep']);

    for (const p of posts) {
      const entry = {
        url: `https://www.linkedin.com/feed/update/urn:li:activity:${p.id}/`,
        date: activityDate(p.id).toISOString(),
        text: clean(p.text),
      };
      if (p.image) {
        try {
          const res = await context.request.get(p.image.src, { timeout: 30_000 });
          const type = (res.headers()['content-type'] || '').split(';')[0];
          if (res.ok() && EXT[type]) {
            const name = `${p.id}.${EXT[type]}`;
            await fs.writeFile(path.join(imagesDir, name), await res.body());
            keepImages.add(name);
            entry.image = `../../assets/linkedin/${name}`;
            if (p.image.alt && !/^no alternative text/i.test(p.image.alt)) entry.imageAlt = p.image.alt.slice(0, 300);
          } else {
            console.warn(`fetch-linkedin: image for ${p.id} skipped (HTTP ${res.status()}, ${type || 'no type'}).`);
          }
        } catch (err) {
          console.warn(`fetch-linkedin: image for ${p.id} failed to download (${err.name}).`);
        }
      }
      const name = `${p.id}.json`;
      await fs.writeFile(path.join(postsDir, name), JSON.stringify(entry, null, 2) + '\n');
      keepPosts.add(name);
    }

    // Drop posts (and their images) that fell out of the newest set.
    for (const [dir, keep] of [[postsDir, keepPosts], [imagesDir, keepImages]]) {
      for (const f of await fs.readdir(dir)) if (!keep.has(f)) await fs.rm(path.join(dir, f));
    }
    console.log(`fetch-linkedin: wrote ${posts.length} posts, ${keepImages.size - 1} with an image.`);
  } finally {
    await browser.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
