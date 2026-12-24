// The big pictures: node tools/pictures.js [logo] [faces] [icon] [loading] [quick]. Uses macOS sips to make the JPEG.
const { fork, execFileSync } = require('child_process'), os = require('os'), path = require('path'), fs = require('fs'), { paint, scene, kit } = require('../art/sculpt.js'), { png } = require('./png.js'), { noise, fbm, hash, step, mix, clamp } = kit;
const root = path.join(__dirname, '..'), out = path.join(root, 'www/art'), quick = process.argv.includes('quick'), W = quick ? 900 : 1700, H = Math.round(W * 0.47), SS = 2;
const sky = (u, v) => { // sunset over hills and woods
  const t = clamp(v / 0.6), a = [0.05, 0.13, 0.42], b = [0.95, 0.46, 0.2], c = [1.1, 0.82, 0.5]; let q = [0, 1, 2].map((i) => (t < 0.62 ? mix(a[i], b[i], (t / 0.62) ** 1.7) : mix(b[i], c[i], (t - 0.62) / 0.38)));
  const s = Math.exp(-(((u - 0.52) * 2.1) ** 2 + (v - 0.5) ** 2) * 9); q = q.map((k, i) => k + s * [0.75, 0.5, 0.22][i]);
  const cl = step(0.5, 0.74, fbm(u * 5 + 3, v * 13, 1)) * (1 - t * 0.5); q = q.map((k, i) => mix(k, [1.05, 0.62, 0.5][i] * (0.75 + t * 0.5), cl * 0.6));
  for (const [n, h, amp, f, col] of [[1, 0.4, 0.13, 3.1, [0.36, 0.3, 0.5]], [2, 0.46, 0.09, 4.7, [0.2, 0.27, 0.36]], [3, 0.51, 0.05, 9, [0.1, 0.22, 0.17]]]) { const e = h - (noise(u * f + n * 7, n, 1) - 0.4) * amp * 1.6 - (n === 3 ? Math.abs(((u * 60 + noise(u * 20, 2, 2) * 2) % 1) - 0.5) * 0.028 : noise(u * 40, n, 3) * 0.006); if (v > e) q = col.map((k, i) => mix(k, [1, 0.6, 0.36][i], clamp((v - e) * 3.2 * (4 - n) / 3) * 0.5)); }
  return q;
};
const floor = (x, z) => { const n = fbm(x * 0.7, z * 0.7, 1), m = noise(x * 9, z * 3, 2), p = step(0.5, 0.62, noise(x * 0.35 + 9, z * 0.35, 4)) * 0.6; return [0, 1, 2].map((i) => mix(mix([0.09, 0.2, 0.03][i], [0.3, 0.45, 0.07][i], clamp(n * 1.3 - 0.15)), [0.36, 0.22, 0.1][i], p) * (0.8 + m * 0.4)); };
const it = (n, x, z, a = 0, k = 1, p = 0, y = 0) => ({ n, x, z, a, k, p, y }), Q = Math.PI / 4;
const SCENE = { W: W * SS, H: H * SS, cam: [0, 2.3, 13.2], look: [0, 2.3, 0], fov: 1.0, sky, floor, haze: [0.95, 0.6, 0.38], items: [
  it('sentinel', -3.05, 3.1, 0.5, 1.55, 3), it('mauler', 0.05, 1.7, -0.06, 1.35, 0), it('trooper', 3.2, 3.2, -0.5, 1.7, 0, 0.1), it('scorcher', 1.72, 4.3, -0.35, 0.92, 1), it('mote', -1.62, 4.5, 0.4, 0.92, 1), it('nipper', -0.95, 4.2, 0.35, 0.9, 1), it('popper', 0.75, 4.2, -0.3, 0.8, 2),
  it('lancer', -4.6, 0.6, 0.5, 1.2, 0), it('breaker', 5.0, 0.9, -0.55, 1.25, 0), it('arcwalker', -2.4, -1.6, 0.4, 1.2, 1), it('dart', 2.75, -0.7, -0.5, 1.1, 1), it('webber', 1.0, -2.2, -0.2, 1.1, 1), it('spitter', -0.95, -1.4, 0.1, 1.1, 0),
  it('sanctum', -10, -9, -Q + 0.42, 1.25), it('heart', 0.9, -15, -Q, 1.25), it('core', 11, -9, -Q - 0.42, 1.25), it('hall', -7.4, -3.5, -Q + 0.5, 1), it('starport', 8.6, -3.2, -Q - 0.5, 1),
  it('solarch', -8.6, -7, 0.6, 1.15, 0, 5.9), it('warden', 8.8, -6, -0.8, 1.15, 0, 5.8), it('wisp', -4.6, -1, 0.7, 1.15, 0, 4.0), it('kestrel', 5.2, -1.6, -0.9, 1.25, 0, 4.3),
  it('daisies', -4.3, 5.2, 0, 1), it('toadstools', 3.6, 5.5, 0, 0.9), it('grass', -2.5, 5.7, 0, 1), it('grass', 2.4, 5.9, 0.6, 1), it('daisies', 0.3, 6.0, 1, 0.8), it('rocks', 4.7, 4.3, 0, 1), it('grass', -3.7, 5.9, 1, 1), it('oak', -6.2, -5.5, 0, 1.6), it('pine', 5.6, -6.5, 0, 1.9), it('pine', 6.6, -7.8, 0, 2.1), it('maple', -4.4, -8, 0, 1.7), it('ore', 5.6, 2.3, 0.9, 0.9),
] };
const PARTS = ['logo', 'golems', 'treants', 'robots', 'loading'], args = process.argv.slice(2), asked = args.filter((a) => a !== 'quick').flatMap((a) => (a === 'faces' ? ['golems', 'treants', 'robots'] : a === 'icon' ? ['golems'] : [a])), todo = [...new Set(asked.length ? asked : PARTS)];
if (!process.send && todo.length > 1) for (const n of todo) require('child_process').spawn(process.execPath, [__filename, n, ...(quick ? ['quick'] : [])], { stdio: 'inherit' }); // each picture in its own process
else if (process.send) { process.on('message', ([a, b]) => { process.send([a, b, Buffer.from(scene(SCENE, a, b).buffer).toString('base64')]); }); } else {
  const want = (n) => todo.includes(n); fs.mkdirSync(out, { recursive: true });
  const crop = (r, x0, y0, w, h) => { const b = Buffer.alloc(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x + x0, Y = y + y0; if (X >= 0 && Y >= 0 && X < r.w && Y < r.h) r.data.copy(b, (y * w + x) * 4, (Y * r.w + X) * 4, (Y * r.w + X) * 4 + 4); } return b; };
  const bounds = (r, min = 200) => { let a = r.w, b = r.h, c = 0, d = 0; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if (r.data[(y * r.w + x) * 4 + 3] > min) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } return [a, b, c - a + 1, d - b + 1]; };
  if (want('logo')) { const r = paint('logo', 0, 0, quick ? 0.8 : 1.15, 2), [a, b, w, h] = bounds(r, 8); fs.writeFileSync(path.join(out, 'logo.png'), png(w, h, 6, crop(r, a, b, w, h), 4)); console.log('logo', w, h); }
  for (const [n, m, d, k] of [['golems', 'sentinel', 2, 1.02], ['treants', 'mauler', 2, 1.02], ['robots', 'trooper', 2, 1.02]].filter((f) => want(f[0]))) {
    const r = paint(m, d, 0, 6, 2); for (let i = 3; i < r.data.length; i += 4) if (r.data[i] < 150 && r.data[i - 3] < 40 && r.data[i - 1] < 60) r.data[i] = 0; // no ground shadow
    const [a, b, w, h] = bounds(r), q = Math.round(Math.max(w, h) * k), x = Math.round(a + w / 2 - q / 2), px = crop(r, x, b, q, q); fs.writeFileSync(path.join(out, n + '.png'), png(q, q, 6, px, 4)); console.log(n, q);
    if (n === 'golems') { const z = 432, back = Buffer.alloc(z * z * 4); for (let Y = 0; Y < z; Y++) for (let X = 0; X < z; X++) { const o = (Y * z + X) * 4, u = Math.round((X - z / 2) / (z * 0.7) * q + q / 2), v = Math.round((Y - z / 2) / (z * 0.7) * q + q * 0.47), i = (v * q + u) * 4, al = u >= 0 && v >= 0 && u < q && v < q ? px[i + 3] / 255 : 0; for (let e = 0; e < 3; e++) back[o + e] = al ? px[i + e] : 0; back[o + 3] = al * 255; } fs.writeFileSync(path.join(root, 'android/res/drawable/icon_front.png'), png(z, z, 6, back, 4)); }
  }
  if (want('loading')) {
    const t0 = Date.now(), n = SCENE.H, step_ = 12, jobs = []; for (let y = 0; y < n; y += step_) jobs.push([y, Math.min(n, y + step_)]); const full = new Float32Array(SCENE.W * n * 4); let left = jobs.length;
    for (let i = 0; i < Math.max(2, os.cpus().length - 3); i++) { const w = fork(__filename, quick ? ['quick'] : []), next = () => { const j = jobs.shift(); if (j) w.send(j); else w.disconnect(); }; w.on('message', ([a, , b]) => { const u = Buffer.from(b, 'base64'); full.set(new Float32Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)), a * SCENE.W * 4); if (!--left) done(); next(); }); next(); }
    const done = () => {
      const w = SCENE.W, img = full, R = Math.max(1, Math.round(W / 800)), ink = new Float32Array(w * n);
      for (let y = R; y < n - R; y++) for (let x = R; x < w - R; x++) { const d = img[(y * w + x) * 4 + 3], a = Math.abs(d); let e = 0; for (const [i, j] of [[R, 0], [-R, 0], [0, R], [0, -R]]) { const q = img[((y + j) * w + x + i) * 4 + 3], b = Math.abs(q); if (q > 0 && b < a - 0.16 - a * 0.012) e = Math.max(e, d < 0 ? 0.85 : 0.7); } ink[y * w + x] = e * Math.exp(-Math.max(0, a > 90 ? 0 : a - 10) * 0.05); }
      const px = Buffer.alloc(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = [0, 0, 0]; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const o = (y * SS + j) * w + x * SS + i; for (let e = 0; e < 3; e++) c[e] += Math.min(1.5, mix(img[o * 4 + e], [0.03, 0.012, 0.03][e], ink[o])) / 4; } const o = (y * W + x) * 4, vg = 1 - ((x / W - 0.5) ** 2 + (y / H - 0.5) ** 2) * 0.55; for (let e = 0; e < 3; e++) { let v = c[e] * vg; v = v * (1 + v * 0.12) / (1 + v * 0.28) * 1.08; px[o + e] = clamp(Math.max(0, v) ** (1 / 2.2) * 255, 0, 255); } px[o + 3] = 255; }
      const tmp = path.join(root, 'build/loading.png'); fs.writeFileSync(tmp, png(W, H, 6, px, 4)); execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '84', tmp, '--out', path.join(root, quick ? 'build/loading-draft.jpg' : 'www/loading.jpg')], { stdio: 'ignore' }); console.log('loading', W, H, ((Date.now() - t0) / 1000 | 0) + ' s');
    };
  }
}
