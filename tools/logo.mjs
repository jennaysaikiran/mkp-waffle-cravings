// Cuts the badge out of the supplied logo screenshot (dark square) to a transparent PNG/WebP.
// Replace with the original vector logo when available.
import sharp from 'sharp';
const root = new URL('..', import.meta.url);
const p = (s) => decodeURIComponent(new URL(s, root).pathname.slice(1));

const { data, info } = await sharp(p('tools/source/1.png')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const at = (x, y) => (y * W + x) * 4;
const bg = [0, 1, 2].map((c) => data[at(20, 20) + c]);
const dist = (i) => Math.max(...[0, 1, 2].map((c) => Math.abs(data[i + c] - bg[c])));

// Flood fill from the background, so dark tones inside the artwork are never touched.
const seen = new Uint8Array(W * H);
const stack = [[20, 20], [W >> 1, H - 60], [120, 300], [W - 120, 300]];
while (stack.length) {
  const [x, y] = stack.pop();
  if (x < 0 || y < 0 || x >= W || y >= H || seen[y * W + x]) continue;
  if (dist(at(x, y)) > 14) continue;
  seen[y * W + x] = 1;
  stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}
// Soft edge: pixels touching the cleared area get alpha from their distance to the background colour.
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = at(x, y);
  if (seen[y * W + x]) { data[i + 3] = 0; continue; }
  let edge = false;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (seen[(y + dy) * W + x + dx]) edge = true;
  if (edge) {
    const a = Math.min(1, dist(i) / 70);
    data[i + 3] = Math.round(a * 255);
    if (a > 0.05) for (let c = 0; c < 3; c++) data[i + c] = Math.max(0, Math.min(255, (data[i + c] - bg[c] * (1 - a)) / a));
  }
  // Keep only the badge: drop the screenshot frame and anything outside the artwork.
  if (x < 38 || x > 542 || y < 34 || y > 542 || (x > 485 && y > 470)) data[i + 3] = 0;
}
const logo = sharp(data, { raw: { width: W, height: H, channels: 4 } }).trim();
const buf = await logo.png().toBuffer();
await sharp(buf).png({ compressionLevel: 9 }).toFile(p('public/media/logo.png'));
await sharp(buf).webp({ quality: 92 }).toFile(p('public/media/logo.webp'));
const m = await sharp(buf).metadata();
console.log('logo', m.width, m.height, 'bg', bg);
// Icon: crown and waffle only
const icon = await sharp(buf).extract({ left: Math.round(m.width * 0.17), top: 0, width: Math.round(m.width * 0.66), height: Math.round(m.height * 0.57) })
  .resize(420, 420, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#1e1e1e' } }).composite([{ input: icon }]).png().toFile(p('public/icon-512.png'));
await sharp(p('public/icon-512.png')).resize(180).toFile(p('public/apple-touch-icon.png'));
await sharp(p('public/icon-512.png')).resize(48).toFile(p('public/favicon.png'));
// Proof on a loud colour, to spot halos
await sharp({ create: { width: 1100, height: 540, channels: 3, background: '#3a1e12' } })
  .composite([{ input: buf, left: 20, top: 10 }, { input: await sharp(p('public/icon-512.png')).toBuffer(), left: 560, top: 14 }]).png().toFile(p('tools/source/proof-logo.png'));
