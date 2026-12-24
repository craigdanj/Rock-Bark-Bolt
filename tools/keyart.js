// Paints the loading picture from the game's own models, seen by a low camera.
// node tools/keyart.js [width] [out.png]   Then: sips -s format jpeg -s formatOptions 72 out.png --out www/loading.jpg
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib'), K = require('../test/load.js');
const stub = new Proxy({}, { get: () => () => ({ data: [] }) }), hyp = Math.hypot, TAU = Math.PI * 2;
for (const f of ['art', 'iso', 'iso-vanguard', 'iso-mycel', 'iso-lumen', 'iso-props']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../www/js', f + '.js'), 'utf8'));
K.canvas = () => ({ getContext: () => stub });
const Mesh = K.ISO.sheet('trooper', 0).m.constructor;

const OW = +(process.argv[2] || 1800), out = process.argv[3] || 'build/keyart.png', SS = 2, OH = Math.round(OW * 0.45), W = OW * SS, H = OH * SS;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const norm = (v) => { const l = hyp(...v) || 1; return v.map((k) => k / l); }, rnd = ((s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; })(4711);
const fbm = (x, y, s, n = 4) => { let v = 0, a = 0.5, t = 0; for (let i = 0; i < n; i++) { v += K.noise(x + 500, y + 500, s + i) * a; t += a; x *= 2.03; y *= 2.03; a *= 0.5; } return v / t; };

// ---- the scene: x to the right, y away from the camera, z up ----
const CAM = [0, -34, 27], PITCH = -0.02, F = W * 0.76, HX = W / 2, cp = Math.cos(PITCH), sp = Math.sin(PITCH), HY = H * 0.5;
const project = (x, y, z) => { const a = y - CAM[1], b = z - CAM[2], w = a * cp + b * sp; return [HX + (x - CAM[0]) / w * F, HY - (b * cp - a * sp) / w * F, w]; };
const SUN = norm([-0.5, -0.42, 0.62]), RIM = norm([0.34, 0.9, 0.3]), KEY = [1.5, 1.22, 0.92], BACK = [1.5, 0.72, 0.36], SKY = [0.36, 0.42, 0.6], EARTH = [0.34, 0.2, 0.17];
const BLUE = K.TEAMS[0], RED = K.TEAMS[1], tris = [];
function put(id, x, y, a, k = 1, { z = 0, pal = BLUE, top = a, pose = 0, roll = 0, flip = -1 } = {}) {
  for (const part of [id, id + ':top']) {
    if (!K.MODELS[part]) continue; const m = new Mesh(), r = part === id ? a : top, c = Math.cos(r), s = Math.sin(r), cr = Math.cos(roll), sr = Math.sin(roll); K.MODELS[part](m, pal, pose);
    const turn = (p, i) => { const X = p[i], Y = flip * p[i + 1] * cr - p[i + 2] * sr, Z = p[i + 2] * cr + flip * p[i + 1] * sr; return [X * c - Y * s, X * s + Y * c, Z]; };
    for (let t = 0; t < m.m.length; t++) tris.push({ v: [0, 3, 6].map((o) => { const q = turn(m.p, t * 9 + o); return [x + q[0] * k, y + q[1] * k, z + q[2] * k]; }), n: [0, 3, 6].map((o) => turn(m.n, t * 9 + o)), c: m.c.slice(t * 3, t * 3 + 3), m: m.m[t] < 0 ? null : m.mats[m.m[t]] });
  }
}
const deg = Math.PI / 180;
// Vanguard on the left, facing right.
put('breaker', -40, 58, -38 * deg, 1.2, { flip: 1 }); put('trooper', -17, 74, -30 * deg, 1.15, { flip: 1 }); put('trooper', -64, 88, -14 * deg, 1.1); put('medic', -84, 112, -12 * deg, 1.05); put('trooper', -30, 118, -10 * deg, 1.05); put('trooper', -11, 122, -14 * deg, 1.05);
put('bastion', -62, 132, -16 * deg, 1.35, { top: -2 * deg }); put('scorcher', -24, 172, -18 * deg, 1.2); put('dart', -104, 160, -12 * deg, 1.2); put('trooper', -48, 185, 0); put('trooper', -10, 195, -10 * deg); put('breaker', -80, 205, -8 * deg); put('bastion', -118, 230, -8 * deg, 1.2);
put('howitzer', -165, 250, 20 * deg, 1, { top: 12 * deg }); put('barracks', -190, 330, -40 * deg); put('core', -110, 400, -35 * deg, 1.1); put('station', -265, 420, -20 * deg);
put('kestrel', -66, 112, -20 * deg, 1.1, { z: 53, roll: 0.45 }); put('kestrel', -104, 200, -14 * deg, 1.3, { z: 74, roll: 0.35 }); put('warden', -128, 270, -14 * deg, 1.4, { z: 110 });
// The Mycel swarm on the right, rushing left.
const W180 = Math.PI;
const mob = (id, x, y, a, k, o) => put(id, x, y, W180 + a * deg, k, { pal: RED, ...o });
mob('mauler', 47, 70, 32, 1.15); mob('nipper', 12, 58, 28, 1.05); mob('nipper', 74, 60, 34, 1.1); mob('spitter', 80, 98, 22, 1.25); mob('nipper', 20, 98, 14, 1.15); mob('nipper', 52, 112, 12, 1.15);
mob('webber', 34, 138, 12, 1.2); mob('mauler', 84, 152, 16, 1.25); mob('brooder', 128, 200, 20, 1.5); mob('nipper', 14, 165, 0, 1.1); mob('nipper', 36, 188, 6, 1.1); mob('lobber', 72, 222, 10, 1.3); mob('nipper', 52, 240, 0, 1.2); mob('popper', 8, 215, 0, 1.2); mob('nipper', 100, 118, 14, 1.15);
mob('leviathan', 118, 215, 28, 1.35, { z: 78 }); mob('glider', 58, 128, 30, 0.9, { z: 52, roll: -0.45 }); mob('glider', 74, 200, 16, 1, { z: 66, roll: -0.25 });
mob('lasher', 170, 290, 0, 1.1); mob('warren', 215, 380, 0, 1.2); mob('heart', 140, 440, 0, 1.3);
// Lumen far behind, coming out of the light.
const GOLD = { ...BLUE, main: '#e9b13c', light: '#ffe9a6', dark: '#93621c' };
put('arcwalker', 5, 285, -95 * deg, 2.1, { pal: GOLD }); put('sentinel', -22, 300, -80 * deg, 1.4, { pal: GOLD }); put('sentinel', 34, 305, -100 * deg, 1.4, { pal: GOLD }); put('obelisk', -36, 430, 0, 1.3, { pal: GOLD }); put('obelisk', 52, 430, 0, 1.3, { pal: GOLD });
put('solarch', 10, 340, -62 * deg, 1.4, { z: 66, pal: GOLD }); put('wisp', -44, 330, -60 * deg, 1.2, { z: 74, pal: GOLD, roll: 0.3 }); put('wisp', 58, 340, -120 * deg, 1.2, { z: 72, pal: GOLD, roll: -0.3 });
// Rocks and dead trees.
for (let i = 0; i < 60; i++) { const y = 46 + rnd() ** 1.4 * 420, x = (rnd() - 0.5) * y * 1.5; if (Math.abs(x) < y * 0.62 && y < 150) continue; put(['emberlow1', 'emberlow3', 'emberlow1', 'embertall2', 'embertall0'][i % 5], x, y, rnd() * TAU, 0.6 + rnd()); }

// ---- draw into depth, surface and light buffers ----
const n = W * H, dep = new Float32Array(n).fill(1e9), idx = new Int32Array(n).fill(-1), bu = new Float32Array(n), bv = new Float32Array(n);
function raster(p, w, h, f) {
  const [a, b, c] = p, ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(ar) < 1e-7) return;
  const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - 0.5)), x1 = Math.min(w - 1, Math.floor(Math.max(a[0], b[0], c[0]) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - 0.5)), y1 = Math.min(h - 1, Math.floor(Math.max(a[1], b[1], c[1]) - 0.5));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const X = x + 0.5, Y = y + 0.5, u = ((b[0] - X) * (c[1] - Y) - (b[1] - Y) * (c[0] - X)) / ar, v = ((c[0] - X) * (a[1] - Y) - (c[1] - Y) * (a[0] - X)) / ar; if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) f(y * w + x, u, v, 1 - u - v); }
}
tris.forEach((t, i) => {
  const p = t.v.map((v) => project(...v)); if (p.some((q) => q[2] < 8)) return;
  raster(p, W, H, (o, u, v, w) => { const a = u / p[0][2], b = v / p[1][2], c = w / p[2][2], d = 1 / (a + b + c); if (d < dep[o]) { dep[o] = d; idx[o] = i; bu[o] = a * d; bv[o] = b * d; } });
});
// Shadows from one light.
const lu = norm([SUN[1], -SUN[0], 0]), lv = [SUN[1] * lu[2] - SUN[2] * lu[1], SUN[2] * lu[0] - SUN[0] * lu[2], SUN[0] * lu[1] - SUN[1] * lu[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const maps = [[0, 110, 125, 2600], [0, 260, 420, 2600]].map(([x, y, r, s]) => { const m = { c: [x, y, 0], r, s, d: new Float32Array(s * s).fill(-1e9) }, at = (p) => { const q = [p[0] - x, p[1] - y, p[2]]; return [(dot(q, lu) / r + 1) * s / 2, (dot(q, lv) / r + 1) * s / 2, dot(q, SUN)]; }; m.at = at; for (const t of tris) { if (!t.m) continue; const p = t.v.map(at); raster(p, s, s, (o, u, v, w) => { const d = p[0][2] * u + p[1][2] * v + p[2][2] * w; if (d > m.d[o]) m.d[o] = d; }); } return m; });
const shade = (p, bias) => { for (const m of maps) { const q = m.at(p); if (q[0] < 3 || q[1] < 3 || q[0] > m.s - 4 || q[1] > m.s - 4) continue; let v = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (m.d[((q[1] | 0) + j) * m.s + (q[0] | 0) + i] > q[2] + bias) v++; return v / 9; } return 0; };

// ---- sky, hills and ground ----
const horizon = project(0, 1e6, 0)[1], GLOW = [HX + W * 0.03, horizon - H * 0.03];
const HAZE = [1.12, 0.66, 0.42];
function sky(x, y) {
  const t = clamp((horizon - y) / horizon), u = x / W, d = hyp((x - GLOW[0]) / W, (y - GLOW[1]) / W * 1.25), c = [[1.2, 0.66, 0.36], [0.86, 0.42, 0.42], [0.34, 0.27, 0.5], [0.1, 0.13, 0.33]], q = clamp(t * 1.15) ** 0.8 * 2.999, i = q | 0, f = q - i;
  let r = [0, 1, 2].map((k) => mix(c[i][k], c[i + 1][k], f));
  const px = u * 5.2, py = 1.6 / (t + 0.16), cl = step(0.5, 0.72, fbm(px * (0.5 + py * 0.18), py * 1.7, 5, 5)), edge = step(0.5, 0.9, fbm(px * (0.5 + py * 0.18) + 0.05, py * 1.7 + 0.09, 5, 5)); // clouds, lit from below
  const lit = clamp(1.05 - d * 1.5), cc = [mix(0.32, 1.45, lit), mix(0.2, 0.74, lit), mix(0.4, 0.5, lit)].map((v) => v * (1 - edge * 0.45)); r = r.map((v, k) => mix(v, cc[k], cl * 0.75 * step(0, 0.12, t)));
  const g = Math.exp(-d * 5.5) * 0.9 + Math.exp(-d * 26) * 1.6; r = [r[0] + g * 1.1, r[1] + g * 0.72, r[2] + g * 0.38];
  { const mx = (x - W * 0.735) / H, my = (y - H * 0.17) / H, R = 0.115, m = hyp(mx, my); if (m < R) { const z = Math.sqrt(R * R - m * m) / R, l = clamp(-mx / R * 0.75 + my / R * 0.6 + z * 0.3), a = step(R, R * 0.97, m) * 0.85, cr = 0.75 + 0.4 * fbm(mx * 26, my * 26, 40); const q = step(R, R * 0.97, m); r = r.map((v, e) => mix(v, v * 0.45 + [0.9, 0.72, 0.72][e] * l * cr, q)); } }
  for (let l = 0; l < 3; l++) { const s = 5 + l * 5, h = (Math.abs(fbm(u * s + l * 9, l * 7, 60 + l, 5) - 0.5) * -2 + 1) ** 3 * [0.17, 0.11, 0.06][l] * H * (0.45 + Math.abs(u - 0.5) * 1.5), e = horizon - h; if (y > e) { const k = [0.62, 0.8, 0.95][l], n1 = fbm(x / W * 40, y / W * 90, 70 + l, 3); r = [mix(HAZE[0], 0.3, k * 0.72), mix(HAZE[1], 0.17, k * 0.72), mix(HAZE[2], 0.22, k * 0.72)].map((v) => v * (0.82 + n1 * 0.36)); } }
  return r;
}
const bump = (x, y) => fbm(x / 9, y / 9, 20, 5) * 3 + fbm(x / 60, y / 60, 30, 3) * 6;
const img = new Float32Array(n * 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const o = y * W + x, dx = (x + 0.5 - HX) / F, dz = (HY - y - 0.5) / F, ray = [dx, cp - dz * sp, sp + dz * cp]; let r, w = dep[o], g = 1e9; if (ray[2] < -1e-4) g = -CAM[2] / ray[2];
  if (g < w) { // bare ground
    w = g; dep[o] = g; const X = ray[0] * g, Y = ray[1] * g, lod = Math.max(0.35, g / 300), b = bump(X, Y), N = norm([(b - bump(X + lod, Y)) / lod * 0.8, (b - bump(X, Y + lod)) / lod * 0.8, 1]), p = [X, Y, 0], s = shade(p, 0.7), l = Math.max(0, dot(N, SUN)) * (1 - s * 0.88), bk = Math.max(0, dot(N, RIM)) * (1 - s * 0.3);
    const t = fbm(X / 26, Y / 26, 12, 4), crack = 1 - 0.45 * step(0.035, 0, Math.abs(fbm(X / 13, Y / 13, 33, 3) - 0.5)) * step(260, 60, g), a = [mix(0.4, 0.66, t), mix(0.25, 0.42, t), mix(0.21, 0.29, t)].map((v) => v * crack * (0.85 + 0.3 * K.noise(X * 1.7 + 900, Y * 1.7, 8)));
    r = a.map((v, k) => v * (KEY[k] * l * 0.85 + BACK[k] * bk * 0.95 + SKY[k] * 0.5));
  } else if (idx[o] >= 0) {
    const t = tris[idx[o]], a = bu[o], b = bv[o], c = 1 - a - b, at = (q) => [0, 1, 2].map((k) => q[0][k] * a + q[1][k] * b + q[2][k] * c), p = at(t.v), col = t.c.map((v) => (v / 255) ** 1.5);
    if (!t.m) r = col.map((v) => v * 2.3);
    else {
      let N = norm(at(t.n)); const V = norm([CAM[0] - p[0], CAM[1] - p[1], CAM[2] - p[2]]); if (dot(N, V) < 0) N = N.map((v) => -v);
      const s = shade([p[0] + N[0] * 0.4, p[1] + N[1] * 0.4, p[2] + N[2] * 0.4], 0.35), l = Math.max(0, dot(N, SUN)) * (1 - s * 0.9), bk = Math.max(0, dot(N, RIM)), nv = dot(N, V), fr = (1 - nv) ** 3, h = Math.max(0, dot(N, norm([SUN[0] + V[0], SUN[1] + V[1], SUN[2] + V[2]]))), h2 = Math.max(0, dot(N, norm([RIM[0] + V[0], RIM[1] + V[1], RIM[2] + V[2]])));
      let ao = 0; const q = Math.max(2, 1.6 * F / w) | 0; for (const [i, j] of [[q, 0], [-q, 0], [0, q], [0, -q], [2 * q, 2 * q], [-2 * q, 2 * q], [2 * q, -2 * q], [-2 * q, -2 * q]]) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const e = w - dep[Y * W + X]; if (e > 0.5 && e < 9) ao += 0.075; }
      const M = t.m, up = N[2] * 0.5 + 0.5, gr = 1 + (fbm(p[0] * 0.8 + p[2], p[1] * 0.8 + p[2] * 0.7, 3, 3) - 0.5) * 2.2 * (M.grain + 0.05), foot = 0.72 + 0.28 * clamp(p[2] / 9);
      r = col.map((v, k) => (v * gr * (KEY[k] * l * 1.25 + BACK[k] * bk * 0.7 + (mix(EARTH[k], SKY[k], up)) * 0.85) * (1 - ao) * foot + v * M.em * 1.6 + M.sp * (h ** 34 * KEY[k] * (1 - s) * 1.1 + h2 ** 16 * BACK[k] * 0.5) + fr * BACK[k] * (0.16 + bk * 0.75)));
    }
  } else r = sky(x, y);
  if (w < 1e8) { const Y = CAM[2] + ray[2] * w, f = 1 - Math.exp(-Math.max(0, w - 110) / 520), k = clamp(f * (Y > 40 ? 0.72 : 1)); const d = Math.exp(-Math.abs(x - GLOW[0]) / W * 3.2), hz = [mix(0.72, HAZE[0], d), mix(0.42, HAZE[1], d), mix(0.42, HAZE[2], d)]; r = r.map((v, i) => mix(v, hz[i], k)); }
  img[o * 3] = r[0]; img[o * 3 + 1] = r[1]; img[o * 3 + 2] = r[2];
}

// ---- smoke, fire and shots ----
function blob(x, y, z, R, c, a, { add = false, seed = 0, rough = 0 } = {}) {
  const [X, Y, w] = project(x, y, z), q = R / w * F; for (let j = Math.max(0, Y - q | 0); j < Math.min(H, Y + q); j++) for (let i = Math.max(0, X - q | 0); i < Math.min(W, X + q); i++) {
    const o = j * W + i, u = (i - X) / q, v = (j - Y) / q, m = hyp(u, v); if (m >= 1) continue; let k = (1 - m) ** (add ? 2.2 : 1.1) * a * clamp((dep[o] - w) / (R * 0.5) + 0.5); let lit = 1; if (rough) { const f = fbm(u * rough + seed * 7, v * rough + seed * 3, 90 + seed, 4); k *= step(0.3, 0.62, f + (1 - m) * 0.28); lit = 0.65 + f * 0.7 - v * 0.25; } k = clamp(k, 0, add ? 9 : 0.96);
    for (let e = 0; e < 3; e++) img[o * 3 + e] = add ? img[o * 3 + e] + c[e] * k : mix(img[o * 3 + e], c[e] * lit, k);
  }
}
function beam(a, b, R, c, k = 1) {
  const p = project(...a), q = project(...b), r0 = R / p[2] * F, r1 = R / q[2] * F, r = Math.max(r0, r1) * 4, dx = q[0] - p[0], dy = q[1] - p[1], L = dx * dx + dy * dy;
  for (let j = Math.max(0, Math.min(p[1], q[1]) - r | 0); j < Math.min(H, Math.max(p[1], q[1]) + r); j++) for (let i = Math.max(0, Math.min(p[0], q[0]) - r | 0); i < Math.min(W, Math.max(p[0], q[0]) + r); i++) {
    const t = clamp(((i - p[0]) * dx + (j - p[1]) * dy) / L), m = hyp(i - p[0] - dx * t, j - p[1] - dy * t) / mix(r0, r1, t); if (m > 4) continue; const o = j * W + i, w = 1 / mix(1 / p[2], 1 / q[2], t); if (dep[o] < w - 2) continue; const core = Math.exp(-m * m * 3) * 2.2, gl = Math.exp(-m * 1.5) * 0.7; for (let e = 0; e < 3; e++) img[o * 3 + e] += (core * mix(c[e], 1.2, 0.75) + gl * c[e]) * k;
  }
}
const FIRE = [2.2, 1.0, 0.32], TRACE = [1.9, 1.0, 0.35], CYAN = [0.4, 1.5, 1.7], ACID = [0.75, 1.8, 0.3];
function boom(x, y, z, R, s) { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, q = rnd() * R * 0.8; blob(x + Math.cos(a) * q, y + 3, z + R * 0.5 + Math.abs(Math.sin(a)) * q * 1.3 + rnd() * R * 0.7, R * (0.6 + rnd() * 0.4), [0.27, 0.17, 0.17], 1.1, { rough: 2.4, seed: s + i }); } for (let i = 0; i < 7; i++) blob(x + (rnd() - 0.5) * R * 1.1, y, z + rnd() * R * 0.8, R * (0.4 + rnd() * 0.4), [1.9, 0.72, 0.2], 1.2, { rough: 2.8, seed: s + 20 + i }); blob(x, y, z + R * 0.25, R * 0.8, [2.4, 1.7, 0.8], 1, { add: true }); blob(x, y, z + R * 0.3, R * 2.6, FIRE, 0.34, { add: true }); for (let i = 0; i < 16; i++) { const a = rnd() * Math.PI, q = R * (1 + rnd() * 1.1), c = Math.cos(a), t = Math.sin(a); beam([x + c * q * 0.75, y, z + t * q * 0.75], [x + c * q, y, z + t * q], 0.22 + rnd() * 0.2, FIRE, 0.8); } }
blob(-120, 380, 40, 60, [0.3, 0.2, 0.24], 0.8, { rough: 2, seed: 3 }); blob(-108, 385, 90, 55, [0.36, 0.24, 0.28], 0.6, { rough: 2, seed: 5 });
for (let i = 0; i < 26; i++) blob((rnd() - 0.5) * 220, 90 + rnd() * 160, 2 + rnd() * 5, 12 + rnd() * 18, [0.8, 0.5, 0.36], 0.17, { rough: 2, seed: 30 + i }); // dust
boom(4, 140, 1, 13, 60); boom(-52, 240, 0, 17, 90); boom(98, 262, 6, 19, 120); boom(-66, 250, 84, 10, 150);
const fire = (a, b, c = TRACE, r = 0.3, k = 1) => { beam(a, b, r, c, k); blob(...a, 6, c, 0.9, { add: true }); };
const tip = (x, y, a, r, h) => [x + Math.cos(a * deg) * r, y + Math.sin(a * deg) * r, h];
{ const m = tip(-40, 58, -38, 23, 25); blob(...m, 11, FIRE, 1.1, { add: true }); } fire(tip(-17, 74, -30, 17, 14), [16, 96, 9]); fire(tip(-30, 118, -10, 15, 14), [24, 138, 12]); fire(tip(-64, 88, -14, 16, 14), [-28, 96, 10]);
fire(tip(-62, 132, -2, 36, 34), [82, 150, 24], TRACE, 0.55); fire([-45, 105, 50], [44, 124, 51], TRACE, 0.28); fire([-80, 194, 72], [58, 200, 67], TRACE, 0.3);
fire([20, 318, 65], [96, 226, 78], CYAN, 0.8, 1.1); fire([2, 262, 40], [40, 190, 8], CYAN, 0.7); fire([-20, 270, 26], [-46, 190, 14], CYAN, 0.6, 0.9);
for (const [x, y, z] of [[60, 92, 24], [48, 90, 27], [35, 88, 27], [21, 86, 24]]) { blob(x, y, z, 1.9, ACID, 1.6, { add: true }); blob(x, y, z, 5, ACID, 0.45, { add: true }); }
for (let i = 0; i < 170; i++) { const y = 30 + rnd() * 160; blob((rnd() - 0.5) * y * 1.35, y, rnd() * 55, 0.18 + rnd() * 0.3, FIRE, 0.7 + rnd(), { add: true }); } // embers

// ---- finish: glow, tone and grain, then shrink to size ----
const sm = new Float32Array(OW * OH * 3); for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) for (let e = 0; e < 3; e++) { let v = 0; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) v += Math.min(3, img[((y * SS + j) * W + x * SS + i) * 3 + e]); sm[(y * OW + x) * 3 + e] = v / SS / SS; }
const blur = (src, r) => { let a = src; for (let pass = 0; pass < 3; pass++) for (const [st, len, other, os] of [[3, OW, OH, OW * 3], [OW * 3, OH, OW, 3]]) { const b = new Float32Array(a.length); for (let l = 0; l < other; l++) for (let e = 0; e < 3; e++) { const o = l * os + e; let s = 0; for (let i = -r; i <= r; i++) s += a[o + clamp(i, 0, len - 1) * st]; for (let i = 0; i < len; i++) { b[o + i * st] = s / (2 * r + 1); s += a[o + Math.min(len - 1, i + r + 1) * st] - a[o + Math.max(0, i - r) * st]; } } a = b; } return a; };
const hot = sm.map((v) => Math.max(0, v - 1.05)), g1 = blur(hot, Math.max(1, OW / 300 | 0)), g2 = blur(hot, Math.max(2, OW / 60 | 0)), raw = Buffer.alloc((OW * 3 + 1) * OH), tone = (v) => { v *= 0.92; return (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14); };
for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) {
  const o = (y * OW + x) * 3, vx = x / OW - 0.5, vy = y / OH - 0.5, vg = 1 - step(0.32, 0.85, hyp(vx * 1.15, vy)) * 0.62; let c = [0, 1, 2].map((e) => tone((sm[o + e] + g1[o + e] * 0.7 + g2[o + e] * 0.75) * vg)); const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; c = c.map((v) => clamp(mix(l, v, 1.18)) ** 0.88 * 255 + (rnd() - 0.5) * 3);
  for (let e = 0; e < 3; e++) raw[y * (OW * 3 + 1) + 1 + x * 3 + e] = clamp(c[e], 0, 255);
}
const crcT = Array.from({ length: 256 }, (_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? 0xedb88320 ^ (i >>> 1) : i >>> 1; return i >>> 0; }), crc = (b) => { let c = ~0; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; };
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(b)); return Buffer.concat([l, b, c]); }, hd = Buffer.alloc(13); hd.writeUInt32BE(OW, 0); hd.writeUInt32BE(OH, 4); hd[8] = 8; hd[9] = 2;
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])); console.log(out, OW, OH, tris.length, 'triangles');
