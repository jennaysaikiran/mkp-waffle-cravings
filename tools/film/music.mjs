// Original cafe music for the videos, synthesised here (no samples, no licences), then added to the MP4s.
// Run: node tools/film/music.mjs        Safe to repeat: the picture is copied untouched, only the sound is replaced.
import { writeFileSync, renameSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import ffmpeg from 'ffmpeg-static';

const SR = 48000, TAU = Math.PI * 2, LUFS = -16;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1; };

const CH = { // chord voicing and bass root
  D: [[54, 57, 61, 64], 38], Bm: [[57, 61, 62, 66], 35], Em: [[55, 59, 62, 66], 40], A: [[55, 59, 61, 66], 33],
  Fm: [[57, 61, 64, 66], 42], G: [[54, 57, 59, 62], 43],
};
const TUNE = [ // [beat, note], swung
  [[0, 78], [1, 81], [1.67, 83], [3, 81]], [[.67, 78], [1, 76], [2, 74]], [[0, 79], [1, 83], [1.67, 86], [3, 83]], [[.67, 81], [1.67, 78], [2.67, 76]],
  [[0, 81], [.67, 85], [2, 88], [3, 85]], [[.67, 86], [1.67, 85], [2.67, 81]], [[0, 83], [1, 79], [1.67, 78], [3, 76]], [[0, 78], [1.67, 76], [2.67, 73]],
  [[0, 83], [1.67, 86], [3, 78]],
];

function mix(len) {
  const n = Math.round(len * SR), dry = [new Float32Array(n), new Float32Array(n)], wet = [new Float32Array(n), new Float32Array(n)];
  const add = (t, dur, pan, send, fn) => {
    const s0 = Math.round(t * SR), c = Math.min(n - s0, Math.round(dur * SR)), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4);
    for (let i = Math.max(0, -s0); i < c; i++) { const x = fn(i / SR, i); dry[0][s0 + i] += x * l; dry[1][s0 + i] += x * r; wet[0][s0 + i] += x * l * send; wet[1][s0 + i] += x * r * send; }
  };
  const rel = (t, dur, k) => (t > dur ? Math.exp(-(t - dur) * k) : 1);
  const keys = (t, m, dur, v, pan) => { const f = hz(m); add(t, dur + .5, pan, .28, (x) => { const e = Math.min(1, x / .006) * Math.exp(-x * 1.1) * rel(x, dur, 12); return v * e * (Math.sin(TAU * f * x + 1.1 * Math.exp(-x * 5) * Math.sin(TAU * f * x)) + .1 * Math.exp(-x * 14) * Math.sin(TAU * f * 7 * x)) * (1 + .12 * Math.sin(TAU * 4.6 * x)); }); };
  const vibes = (t, m, v, pan) => { const f = hz(m); add(t, 2.4, pan, .5, (x) => Math.min(1, x / .003) * v * (Math.exp(-x * 2.2) * Math.sin(TAU * f * x) * (1 + .18 * Math.sin(TAU * 5.2 * x)) + .22 * Math.exp(-x * 9) * Math.sin(TAU * f * 4 * x))); };
  const bass = (t, m, dur, v) => { const f = hz(m); add(t, dur + .15, 0, .03, (x) => v * Math.min(1, x / .008) * Math.exp(-x * 1.8) * rel(x, dur, 30) * (Math.sin(TAU * f * x) + .45 * Math.exp(-x * 4) * Math.sin(TAU * 2 * f * x) + .2 * Math.exp(-x * 7) * Math.sin(TAU * 3 * f * x))); };
  const noise = (t, dur, v, f, q, pan, send, env, seed) => { // band-passed noise; f may move over time
    const r = rng(seed); let lo = 0, bp = 0;
    add(t, dur, pan, send, (x) => { const g = 2 * Math.sin(Math.PI * Math.min(9000, typeof f === 'function' ? f(x) : f) / SR); lo += g * bp; bp += g * (r() - lo - bp / q); return v * env(x) * bp; });
  };
  const kick = (t, v) => add(t, .3, 0, .02, (x) => v * Math.min(1, x / .003) * Math.exp(-x * 14) * Math.sin(TAU * (48 * x + 2.2 * (1 - Math.exp(-x * 30)))));
  return { n, dry, wet, keys, vibes, bass, noise, kick };
}

function band(m, t0, bar, chords, { drumsFrom = 0, tuneFrom = 0, tune }) {
  const b = bar / 4;
  chords.forEach((name, i) => {
    const [v, root] = CH[name], t = t0 + i * bar, next = CH[chords[(i + 1) % chords.length]][1];
    for (const [beat, dur, vol] of [[0, 1.5, .085], [1.67, .4, .05], [2.67, 1.1, .062]]) v.forEach((k, j) => m.keys(t + beat * b + j * .009, k, dur * b, vol, -.35 + j * .22));
    m.bass(t, root, 1.4 * b, .3); m.bass(t + 1.67 * b, root + 12, .3 * b, .13); m.bass(t + 2 * b, root + 7, 1.3 * b, .24);
    m.bass(t + 3.67 * b, next + (next > root ? -1 : 1), .3 * b, .2);
    if (i >= drumsFrom) {
      m.kick(t, .3); m.kick(t + 2.67 * b, .16);
      for (const q of [1, 3]) { m.noise(t + q * b, .16, .3, 1900, 3, .15, .35, (x) => Math.exp(-x * 45), 100 + i * 8 + q); m.noise(t + q * b, .3, .11, 4200, .9, -.2, .2, (x) => Math.min(1, x / .02) * Math.exp(-x * 14), 300 + i * 8 + q); }
      for (let q = 0; q < 4; q++) for (const [o, vol] of [[0, .06], [.67, .035]]) m.noise(t + (q + o) * b, .08, vol, 7800, 1.2, .35, .1, (x) => Math.exp(-x * 60), 500 + i * 16 + q * 2 + (o ? 1 : 0));
    }
    if (i >= tuneFrom) for (const [beat, note] of TUNE[tune[i]]) m.vibes(t + beat * b, note, .1, .2);
  });
}

const soft = (dur, a, r) => (x) => Math.min(1, x / a) * Math.min(1, Math.max(0, (dur - x) / r));
/** Sounds that follow the pictures. s holds the start of each scene. */
function effects(m, o, s) {
  for (const [d, k] of [[0, 88], [.16, 84]]) m.vibes(o + s.walk + .1 + d, k, .045, -.4);                                        // door chime
  m.noise(o + s.pour + .5, 2.6, .1, 5200, .7, .1, .15, soft(2.6, .5, 1), 71);                                                     // batter sizzling
  m.noise(o + s.lift + .2, 1.8, .13, (x) => 2200 + 2600 * Math.exp(-x * 2), .8, -.1, .4, (x) => Math.min(1, x / .06) * Math.exp(-x * 2.4), 72); // steam
  m.noise(o + s.choc + .2, 2.6, .16, (x) => 260 + 180 * Math.sin(x * 2), 1.4, 0, .3, soft(2.6, .7, 1), 73);                         // chocolate
}

function reverb({ n, dry, wet }) {
  const out = [Float32Array.from(dry[0]), Float32Array.from(dry[1])];
  const lines = [1687, 1931, 2293, 2657, 3041, 3539].map((d) => ({ b: new Float32Array(d), p: 0, lp: 0 }));
  for (let i = 0; i < n; i++) {
    const y = lines.map((L) => (L.lp += .42 * (L.b[L.p] - L.lp))), sum = y.reduce((a, c) => a + c, 0) / 3;
    lines.forEach((L, k) => { L.b[L.p] = (k & 1 ? wet[1][i] : wet[0][i]) * .5 + .84 * (y[k] - sum); L.p = (L.p + 1) % L.b.length; });
    out[0][i] += (y[0] + y[2] + y[4]) * .5; out[1][i] += (y[1] + y[3] + y[5]) * .5;
  }
  return out;
}

function film() {
  const len = 37.2, bar = 2.3, m = mix(len), end = 14 * bar; // the end card starts at 32.2 s, exactly 14 bars in
  band(m, 0, bar, ['D', 'Bm', 'Em', 'A', 'Fm', 'Bm', 'Em', 'A', 'D', 'Bm', 'G', 'Fm', 'Em', 'A'], { drumsFrom: 2, tuneFrom: 2, tune: [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 8, 4, 2, 3] });
  effects(m, 0, { walk: 4.45, pour: 9.1, lift: 12.55, choc: 16 });
  [50, 57, 61, 64, 66, 69].forEach((k, j) => m.keys(end + j * .07, k, 4, .08, -.4 + j * .16));
  m.bass(end, 38, 3.5, .32); m.kick(end, .3);
  [78, 81, 85, 90].forEach((k, j) => m.vibes(end + .35 + j * .3, k, .08, .2));
  const out = reverb(m);
  for (const c of out) for (let i = 0; i < c.length; i++) { const t = i / SR; c[i] *= Math.min(1, t / .25) * Math.min(1, (len - t) / 1.6); }
  return out;
}

function hero() { // rendered twice and the second pass kept, so tails cross the loop point
  const len = 19, bar = len / 8, m = mix(len * 2);
  for (const o of [0, len]) {
    band(m, o, bar, ['D', 'Bm', 'Em', 'A', 'Fm', 'Bm', 'Em', 'A'], { tune: [0, 1, 2, 3, 4, 5, 6, 7] });
    effects(m, o, { walk: 3.85, pour: 7.9, lift: 10.55, choc: 13.2 });
  }
  return reverb(m).map((c) => c.slice(len * SR));
}

function wav(file, [l, r], gain) {
  const b = Buffer.alloc(44 + l.length * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + l.length * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(l.length * 4, 40);
  const shape = (x) => { const a = Math.abs(x *= gain); return a < .6 ? x : Math.sign(x) * (.6 + .24 * Math.tanh((a - .6) / .24)); }; // soft ceiling at -1.5 dB
  for (let i = 0; i < l.length; i++) { b.writeInt16LE(shape(l[i]) * 32767, 44 + i * 4); b.writeInt16LE(shape(r[i]) * 32767, 46 + i * 4); }
  writeFileSync(file, b);
}
const run = (...a) => { const r = spawnSync(ffmpeg, ['-hide_banner', '-y', ...a], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr.slice(-800)); return r.stderr; };
const loudness = (f) => +run('-i', f, '-af', 'ebur128', '-vn', '-f', 'null', '-').match(/I:\s+(-?[\d.]+) LUFS(?![\s\S]*I:\s)/)[1];

const tmp = mkdtempSync(join(tmpdir(), 'mkp-music-'));
for (const [make, names] of [[film, ['film']], [hero, ['hero', 'mobile']]]) {
  const pcm = make(), w = join(tmp, `${names[0]}.wav`);
  wav(w, pcm, 1); let gain = 10 ** ((LUFS - loudness(w)) / 20); wav(w, pcm, gain);
  gain *= 10 ** ((LUFS - loudness(w)) / 20); wav(w, pcm, gain);
  for (const n of names) {
    const src = `public/media/${n}.mp4`, out = `public/media/${n}.new.mp4`;
    run('-i', src, '-i', w, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', n === 'film' ? '160k' : '112k', '-movflags', '+faststart', out);
    renameSync(out, src); console.log(n, 'done', loudness(src), 'LUFS');
  }
}
rmSync(tmp, { recursive: true });
