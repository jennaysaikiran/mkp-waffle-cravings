import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

// SITE_URL: the real domain, e.g. https://example.com. Switches on canonical links, share images and the sitemap.
// BASE_PATH: only when the site lives in a sub-folder, e.g. /mkp on GitHub Pages. The deploy workflow sets both.
const site = process.env.SITE_URL || undefined;
const base = (process.env.BASE_PATH || '').replace(/\/$/, '');

/** Prefixes every root link in the finished files, so the source can keep plain "/menu" links. */
const subfolder = {
  name: 'subfolder',
  hooks: {
    'astro:build:done': ({ dir }) => {
      if (!base) return;
      const root = fileURLToPath(dir);
      const own = '(?:_astro|media|menu|story|visit|og\\.jpg|icon-512\\.png|favicon\\.png|apple-touch-icon\\.png|site\\.webmanifest)\\b';
      const local = new RegExp(`(["'\`(,=]\\s*)/(?=${own}|["'\`#])`, 'g');
      const full = site && new RegExp(`${site.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\/$/, '')}/`, 'g');
      for (const f of readdirSync(root, { recursive: true })) {
        if (!/\.(html|css|js|xml|webmanifest)$/.test(f)) continue;
        const p = join(root, f);
        let t = readFileSync(p, 'utf8');
        if (/\.(html|webmanifest)$/.test(f)) t = t.replace(local, `$1${base}/`);
        else t = t.replace(new RegExp(`(["'\`(]\\s*)/(?=${own})`, 'g'), `$1${base}/`);
        if (full) t = t.replace(full, `${site.replace(/\/$/, '')}${base}/`);
        writeFileSync(p, t);
      }
    },
  },
};

export default defineConfig({
  site,
  integrations: [...(site ? [sitemap()] : []), subfolder],
  devToolbar: { enabled: false },
});
