// Local film renderer: serves index.html, takes frames from the browser and encodes them with ffmpeg.
// Run: node tools/film/server.mjs, then open http://localhost:4400/?render=hero (or mobile, film)
import http from 'node:http';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import ffmpeg from 'ffmpeg-static';
import sharp from 'sharp';
const root = decodeURIComponent(new URL('../../', import.meta.url).pathname.slice(1));
await mkdir(root + 'public/media', { recursive: true });
const items = ['classic', 'biscuit', 'waffle', 'stick', 'sandwich', 'waffle-cake', 'dora', 'bowl', 'pancakes', 'fries'];
await sharp({ create: { width: 5400, height: 2160, channels: 3, background: '#2b140b' } })
  .composite(items.map((n, i) => ({ input: `${root}src/assets/${n}.jpg`, left: (i % 5) * 1080, top: Math.floor(i / 5) * 1080 }))).jpeg({ quality: 92 }).toFile(root + 'tools/source/wall.jpg');
const crf = { hero: 27, mobile: 27, film: 25 };
const jobs = {};
const body = (req) => new Promise((r) => { const c = []; req.on('data', (d) => c.push(d)); req.on('end', () => r(Buffer.concat(c))); });
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), name = u.searchParams.get('name');
  try {
    if (req.method === 'POST') {
      if (!(name in crf)) throw Error('unknown variant');
      if (u.pathname === '/start') {
        const out = `${root}public/media/${name}.mp4`;
        const p = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'mjpeg', '-framerate', u.searchParams.get('fps') | 0 ? String(u.searchParams.get('fps') | 0) : '30', '-i', '-', '-an',
          '-vf', 'hqdn3d=1.2:1.2:4:4,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-threads', '4', '-crf', String(crf[name]), '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
        jobs[name] = { p, out, done: new Promise((r) => p.on('close', r)) }; res.end('ok');
      } else if (u.pathname === '/frame') {
        const b = await body(req), { p } = jobs[name]; if (!p.stdin.write(b)) await new Promise((r) => p.stdin.once('drain', r)); res.end('ok');
      } else { const j = jobs[name]; j.p.stdin.end(); const code = await j.done; res.end(`${name} exit ${code} ${((await stat(j.out)).size / 1e6).toFixed(2)}MB`); console.log(name, 'done'); }
      return;
    }
    const map = u.pathname === '/' ? 'tools/film/index.html' : u.pathname === '/logo.png' ? 'public/media/logo.png'
      : u.pathname === '/font/roboto-serif' ? 'node_modules/@fontsource-variable/roboto-serif/files/roboto-serif-latin-standard-normal.woff2'
      : /^\/src\/[\w-]+\.jpg$/.test(u.pathname) ? 'tools/source' + u.pathname.slice(4) : null;
    if (!map) { res.statusCode = 404; return res.end(); }
    res.setHeader('content-type', map.endsWith('html') ? 'text/html' : map.endsWith('jpg') ? 'image/jpeg' : map.endsWith('png') ? 'image/png' : 'font/woff2');
    res.end(await readFile(root + map));
  } catch (e) { res.statusCode = 500; res.end(String(e.message)); }
}).listen(4400, '127.0.0.1', () => console.log('film renderer on http://localhost:4400'));
