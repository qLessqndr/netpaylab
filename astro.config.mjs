import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Final site address: set SITE_URL on Cloudflare (or change the default here) if the name changes.
// Tolerant of common typos in the variable (missing https://, quotes, spaces, trailing path); falls back to the default.
const DEFAULT_SITE = 'https://netpaylab.pages.dev';
function siteUrl(raw) {
  const v = (raw || '').trim().replace(/^['"]|['"]$/g, '').trim();
  if (!v) return DEFAULT_SITE;
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    if (!u.hostname.includes('.')) throw new Error('no domain');
    return u.origin;
  } catch {
    console.warn(`SITE_URL "${raw}" is not a valid URL: using ${DEFAULT_SITE}`);
    return DEFAULT_SITE;
  }
}
const site = siteUrl(process.env.SITE_URL);

export default defineConfig({
  site,
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  integrations: [sitemap({ filter: (page) => !page.includes('/embed/') })],
});
