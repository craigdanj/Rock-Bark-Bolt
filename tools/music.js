// Plays the menu theme into www/js/music.js: node tools/music.js
// The whole piece is written and synthesised here, so there is nothing to license. It needs macOS's afconvert to pack the sound.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), SR = 44100, BEAT = 60 / 96, BARS = 32, N = Math.round(BARS * 4 * BEAT * SR), PAD = SR / 4;
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, TAU = Math.PI * 2;
const dry = [new Float32Array(N), new Float32Array(N)], wet = [new Float32Array(N), new Float32Array(N)];
const NOTE = { C: 0, 'C#': 1, D: 2, E: 4, F: 5, G: 7, A: 9, Bb: 10 }, hz = (n) => { const m = /^([A-G][b#]?)(\d)$/.exec(n); return 440 * 2 ** ((NOTE[m[1]] + 12 * (+m[2] + 1) - 69) / 12); };
// Sound that runs past the end comes in again at the start, so the piece loops without a join.
function put(at, len, pan, send, f) {
  const a = Math.round(at * BEAT * SR), n = Math.round(len * SR), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4);
  for (let i = 0; i < n; i++) { const v = f(i / SR, i), k = (((a + i) % N) + N) % N; dry[0][k] += v * l; dry[1][k] += v * r; wet[0][k] += v * l * send; wet[1][k] += v * r * send; }
}
const swell = (t, len, a, r) => Math.min(1, t / a) * (t > len ? Math.max(0, 1 - (t - len) / r) : 1);
const lp = (c) => { let y = 0, z = 0; const k = 1 - Math.exp(-TAU * c / SR); return (x) => { y += k * (x - y); z += k * (y - z); return z; }; };

// ---- players ----
function strings(at, beats, note, v, cut = 1500) {
  const len = beats * BEAT, f = hz(note);
  for (let j = 0; j < 5; j++) {
    let p = rnd(); const d = f * (1 + (j - 2) * 0.0032) / SR, w = 4.6 + rnd(), w0 = rnd() * 6, fl = lp(cut);
    put(at, len + 0.45, (j - 2) * 0.32, 0.5, (t) => { const s = d * (1 + 0.0028 * Math.sin(TAU * w * t + w0)); p += s; if (p >= 1) p--; let x = 2 * p - 1; if (p < s) { const q = p / s; x -= q + q - q * q - 1; } else if (p > 1 - s) { const q = (p - 1) / s; x -= q * q + q + q + 1; } return fl(x) * v * 0.2 * swell(t, len, 0.16, 0.45); });
  }
}
function horn(at, beats, note, v, pan = -0.15) {
  const len = beats * BEAT * 0.96, f = hz(note);
  for (let j = 0; j < 2; j++) {
    let p = rnd(); const d = f * (1 + (j - 0.5) * 0.004) / SR;
    put(at, len + 0.22, pan + (j - 0.5) * 0.3, 0.55, (t) => { p += d * (1 + 0.003 * Math.min(1, t * 1.5) * Math.sin(TAU * 5.1 * t + j)); const e = swell(t, len, 0.07, 0.22), b = 0.42 + 0.26 * e * (1 + 0.5 * Math.exp(-t * 7)); let x = 0, a = 1; for (let k = 1; k < 13 && k * f < 7000; k++) { x += a * Math.sin(TAU * k * p); a *= Math.min(0.86, b * (k < 3 ? 1.25 : 1)); } return x * e * v * 0.24; });
  }
}
function choir(at, beats, note, v) {
  const len = beats * BEAT, f = hz(note), amp = []; for (let k = 1; k * f < 4200; k++) { const h = k * f; amp.push((Math.exp(-(((h - 640) / 260) ** 2)) + 0.6 * Math.exp(-(((h - 1080) / 220) ** 2)) + 0.16 * Math.exp(-(((h - 2700) / 420) ** 2)) + 0.12) / Math.sqrt(k)); }
  for (let j = 0; j < 4; j++) {
    let p = rnd(); const d = f * (1 + (j - 1.5) * 0.0045) / SR, w = 4.8 + rnd() * 0.9, w0 = rnd() * 6;
    put(at, len + 0.5, (j - 1.5) * 0.5, 0.75, (t) => { p += d * (1 + 0.005 * Math.sin(TAU * w * t + w0)); let x = 0; for (let k = 0; k < amp.length; k++) x += amp[k] * Math.sin(TAU * (k + 1) * p); return x * v * 0.13 * swell(t, len, 0.22, 0.5); });
  }
}
function flute(at, beats, note, v) {
  const len = beats * BEAT * 0.97, f = hz(note), br = lp(f * 2.5); let p = 0;
  put(at, len + 0.16, 0.28, 0.7, (t) => { p += f / SR * (1 + 0.006 * Math.min(1, t * 1.6) * Math.sin(TAU * 5.3 * t) - 0.025 * Math.exp(-t * 45)); const x = Math.sin(TAU * p) + 0.32 * Math.sin(TAU * 2 * p) + 0.12 * Math.sin(TAU * 3 * p); return (x + br(rnd() * 2 - 1) * (0.35 + 1.1 * Math.exp(-t * 28))) * v * 0.3 * swell(t, len, 0.05, 0.16); });
}
function lute(at, note, v, pan = -0.4) {
  const f = hz(note), n = Math.floor(SR / f - 0.5), fr = SR / f - 0.5 - n, s = new Float32Array(n + 1), soft = lp(3800); for (let i = 0; i <= n; i++) s[i] = soft(rnd() * 2 - 1) * 1.5;
  let i = 0, old = 0; put(at, 1.9, pan, 0.35, (t) => { const j = (i + 1) % (n + 1), x = s[i] * fr + s[j] * (1 - fr); s[i] = (x + old) * 0.4982; old = x; i = j; return x * v * 0.5 * Math.min(1, (1.9 - t) * 5); });
}
function bell(at, note, v, pan = 0.5) { const f = hz(note); put(at, 2.4, pan, 0.8, (t) => (Math.sin(TAU * f * t + 1.6 * Math.exp(-t * 6) * Math.sin(TAU * f * 3.51 * t)) * Math.exp(-t * 2.6) + 0.3 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t * 6)) * v * 0.22 * Math.min(1, t * 400)); }
function drum(at, v, f = 58, pan = 0) { const sk = lp(900); let p = 0; put(at, 0.9, pan, 0.4, (t) => { p += f * (1 + 1.5 * Math.exp(-t * 26)) / SR; return (Math.sin(TAU * p) * Math.exp(-t * 5.5) + sk(rnd() * 2 - 1) * 1.6 * Math.exp(-t * 34)) * v * 0.8; }); }
function stone(at, v, pan = 0.35) { const f = 760 + rnd() * 120, a = lp(5200); put(at, 0.16, pan, 0.5, (t) => (Math.sin(TAU * f * t) * 0.5 + Math.sin(TAU * f * 2.33 * t) * 0.35 + a(rnd() * 2 - 1) * 0.7) * Math.exp(-t * 48) * v * 0.4); }
function shake(at, v) { let o = 0; put(at, 0.09, -0.5, 0.25, (t) => { const x = rnd() * 2 - 1, y = x - o; o = x; return y * v * 0.1 * Math.sin(Math.PI * t / 0.09); }); }

// ---- the piece: D minor, four parts of eight bars ----
const CH = { Dm: ['D', 'F', 'A'], Bb: ['Bb', 'D', 'F'], C: ['C', 'E', 'G'], F: ['F', 'A', 'C'], Gm: ['G', 'Bb', 'D'], A: ['A', 'C#', 'E'] };
const CHORDS = ('Dm Dm Bb C Dm F Gm A ' + 'Dm Bb F C Dm Bb Gm A ' + 'Bb C Dm F Bb C A A ' + 'Dm Bb F C Gm Bb A Dm').split(' ');
const tune = (bar, s, f) => { let b = bar * 4; for (const w of s.split(' ')) { const [n, l] = w.split(':'); if (n !== '-') f(b, +l, n); b += +l; } return b / 4; };
const up = (n, o) => n.replace(/\d/, (d) => +d + o);
const THEME = 'D4:1.5 E4:.5 F4:1 A4:1 Bb4:1.5 A4:.5 F4:2 C5:1.5 Bb4:.5 A4:1 F4:1 G4:3 E4:.5 F4:.5';
const chk = (got, want) => { if (got !== want) throw new Error(`a tune ends at bar ${got}, not ${want}`); };
// Bark: a wooden flute over the lute
chk(tune(0, '-:4 A4:1.5 C5:.5 D5:2 D5:1 C5:.5 Bb4:.5 F4:2 G4:3 A4:.5 Bb4:.5 A4:1.5 F4:.5 D4:2 A4:1 C5:1 F5:2 D5:1.5 C5:.5 Bb4:2 A4:4', (b, l, n) => flute(b, l, n, 0.62)), 8);
// Rock: the horns bring the theme
chk(tune(8, THEME + ' D4:1.5 E4:.5 F4:1 A4:1 D5:2 C5:1 Bb4:1 Bb4:1.5 A4:.5 G4:1 Bb4:1 A4:2 C#5:2', (b, l, n) => { horn(b, l, n, 0.62); horn(b, l, up(n, -1), 0.34, 0.25); }), 16);
// Bolt: choir and crystal bells
chk(tune(16, 'D5:3 F5:1 E5:3 G5:1 F5:2 E5:1 D5:1 C5:4 D5:2 F5:2 G5:2 E5:2 D5:4 C#5:4', (b, l, n) => { choir(b, l, n, 0.62); strings(b, l, n, 0.34, 2600); }), 24);
// All three together
chk(tune(24, THEME + ' Bb4:1.5 C5:.5 D5:2 F5:2 D5:2 E5:1.5 D5:.5 C#5:2 D5:4', (b, l, n) => { horn(b, l, n, 0.62); strings(b, l, up(n, 1), 0.3, 3000); choir(b, l, n, 0.3); }), 32);
CHORDS.forEach((c, bar) => {
  const [r, th, fi] = CH[c], b = bar * 4, part = bar >> 3, low = /[AB]|G/.test(r) ? 1 : 2, sus = bar === 22; // bar 23 holds back its third
  strings(b, 4, r + low, part ? 0.62 : 0.4, 700); if (part) strings(b, 4, r + (low + 1), 0.3, 900);
  const mid = [r + 3, (sus ? 'D' : th) + (sus || NOTE[th] < NOTE[r] ? 4 : 3), fi + (NOTE[fi] < NOTE[r] ? 4 : 3)]; for (const n of mid) strings(b, 4, n, [0.2, 0.3, 0.34, 0.36][part], [900, 1300, 1500, 1800][part]);
  if (part >= 2) for (const n of mid) choir(b, 4, n, 0.2);
  if (part === 0 || part === 2) [0, 1, 2, 3, 2, 1, 2, 1].forEach((k, i) => lute(b + i / 2 + rnd() * 0.012, k === 3 ? up(mid[0], 1) : mid[k], (part ? 0.42 : 0.62) * (i % 4 ? 0.8 : 1)));
  else [0, 2, 3, 2].forEach((k, i) => lute(b + i, k === 3 ? up(mid[0], 1) : mid[k], 0.4));
  if (part >= 2) [0, 1.5, 3].forEach((t, i) => bell(b + t, up(mid[[2, 0, 1][i]], part === 2 ? 2 : 1), part === 2 ? 0.5 : 0.36, i % 2 ? -0.55 : 0.55));
  // drums
  if (part === 0) { drum(b, 0.5); if (bar % 2) { drum(b + 2.5, 0.3); drum(b + 3, 0.36); } if (bar > 3) stone(b + 2, 0.4); }
  else if (part === 2 && bar < 20) { drum(b, 0.62); drum(b + 2, 0.4); stone(b + 3, 0.35); }
  else { for (const [t, v] of [[0, 0.8], [1.5, 0.48], [2, 0.62], [3.5, 0.42]]) drum(b + t, v); stone(b + 1, 0.55); stone(b + 3, 0.6); stone(b + 2.75, 0.25, -0.3); for (let i = 0; i < 8; i++) shake(b + i / 2, i % 2 ? 0.8 : 0.45); }
  if (bar % 8 === 7 && bar < 31 || bar === 27) for (let i = 0; i < 6; i++) drum(b + 2.5 + i / 4, 0.3 + i * 0.07, 96 - i * 5, (i % 3 - 1) * 0.5);
});

// ---- the hall: a Schroeder reverb, run twice round the loop so that its tail is there at the start ----
function hall(x, off) {
  const y = new Float32Array(N), hp = lp(180), cs = [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116].map((n) => ({ b: new Float32Array(n + off), i: 0, l: 0 })), as = [225, 556, 441, 341].map((n) => ({ b: new Float32Array(n + off), i: 0 }));
  for (let k = 0; k < N * 2; k++) {
    let v = x[k % N]; v = (v - hp(v)) * 0.03; let o = 0;
    for (const c of cs) { const u = c.b[c.i]; o += u; c.l = u * 0.72 + c.l * 0.28; c.b[c.i] = v + c.l * 0.86; if (++c.i === c.b.length) c.i = 0; }
    for (const a of as) { const u = a.b[a.i]; a.b[a.i] = o + u * 0.5; o = u - o; if (++a.i === a.b.length) a.i = 0; }
    if (k >= N) y[k - N] = o;
  }
  return y;
}
const mix = dry.map((d, c) => { const h = hall(wet[c], c * 23); return d.map((v, i) => v + h[i]); });
let rms = 0; for (const c of mix) for (const v of c) rms += v * v; rms = Math.sqrt(rms / N / 2);
let top = 0; for (const c of mix) for (let i = 0; i < N; i++) top = Math.max(top, Math.abs(c[i] = Math.tanh(c[i] * 0.16 / rms)));
for (const c of mix) for (let i = 0; i < N; i++) c[i] *= 0.84 / top;

// The file holds a quarter second more at each end, taken from the other end: the packer shifts the sound a little, and this keeps the loop exact.
const len = N + PAD * 2, wav = Buffer.alloc(44 + len * 4); wav.write('RIFF'); wav.writeUInt32LE(36 + len * 4, 4); wav.write('WAVEfmt ', 8); [[16, 4], [1, 2], [2, 2], [SR, 4], [SR * 4, 4], [4, 2], [16, 2]].reduce((o, [v, n]) => (n === 4 ? wav.writeUInt32LE(v, o) : wav.writeUInt16LE(v, o)), 16); wav.write('data', 36); wav.writeUInt32LE(len * 4, 40);
for (let i = 0; i < len; i++) for (let c = 0; c < 2; c++) wav.writeInt16LE(Math.round(mix[c][(i - PAD + N) % N] * 32767), 44 + i * 4 + c * 2);
const out = path.join(ROOT, 'build'); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'theme.wav'), wav);
execFileSync('/usr/bin/afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '112000', path.join(out, 'theme.wav'), path.join(out, 'theme.m4a')]);
const m4a = fs.readFileSync(path.join(out, 'theme.m4a')); fs.writeFileSync(path.join(ROOT, 'www/js/music.js'), `// Made by tools/music.js.\nK.audio.song(${N / SR}, '${m4a.toString('base64')}');\n`);
const q = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += mix[0][i] ** 2 + mix[1][i] ** 2; return (10 * Math.log10(s / (b - a) / 2)).toFixed(1); };
console.log(`${N / SR} s, ${m4a.length >> 10} KB, loudness by part ${[0, 1, 2, 3].map((p) => q(p * N / 4, (p + 1) * N / 4)).join(' ')} dB, step at the join ${Math.abs(mix[0][0] - mix[0][N - 1]).toFixed(4)}`);
