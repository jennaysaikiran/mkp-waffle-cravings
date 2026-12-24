// Builds the web-ready stills from tools/source. Run: node tools/images.mjs
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
const src = new URL('./source/', import.meta.url), out = new URL('../src/assets/', import.meta.url);
const f = (u) => decodeURIComponent(u.pathname.slice(1));
await mkdir(out, { recursive: true });
const items = ['classic', 'biscuit', 'waffle', 'stick', 'sandwich', 'waffle-cake', 'dora', 'bowl', 'pancakes', 'fries'];
await Promise.all([
  // Dark dishes get a small lift so all ten sit at a similar brightness.
  ...items.map((n) => sharp(f(new URL(n + '.jpg', src)))
    .modulate({ brightness: { biscuit: 1.45, fries: 1.08, 'waffle-cake': 1.12, bowl: 1.1 }[n] ?? 1 })
    .jpeg({ quality: 92 }).toFile(f(new URL(n + '.jpg', out)))),
  ...[1, 2, 3, 4, 5, 6].map((n) => sharp(f(new URL(`scene-${n}.jpg`, src))).resize(2200).jpeg({ quality: 90 }).toFile(f(new URL(`scene-${n}.jpg`, out)))),
]);
const sheet = async (names, cols, w, h, file, dir) => sharp({ create: { width: cols * w, height: Math.ceil(names.length / cols) * h, channels: 3, background: '#000' } })
  .composite(await Promise.all(names.map(async (n, i) => ({ input: await sharp(f(new URL(n + '.jpg', dir))).resize(w, h).toBuffer(), left: (i % cols) * w, top: Math.floor(i / cols) * h }))))
  .jpeg({ quality: 85 }).toFile(f(new URL(file, src)));
await sheet(['scene-1', 'scene-2', 'scene-3', 'scene-4', 'scene-5', 'scene-6'], 2, 800, 450, 'proof-scenes.jpg', out);
await sheet(items, 5, 300, 300, 'proof-items.jpg', out);
console.log('ok');
