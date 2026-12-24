// The isometric view: how the flat world maps to the screen, and a small 3D kit that bakes models into sprites.
// The match itself still runs on a flat square map and knows nothing about this.
(function (K) {
  const TAU = Math.PI * 2, A = Math.SQRT1_2, SY = 0.577, VZ = 0.816, KY = A * SY;
  // "Plane" coordinates are screen pixels before zooming and scrolling.
  const I = K.ISO = {
    A, KY, VZ, ALT: 34, // ALT: how high aircraft fly
    LIFT: VZ / (2 * KY), // moving this far along both x and y looks the same as one unit of height
    x: (x, y) => (x - y) * A, y: (x, y, z = 0) => (x + y) * KY - z * VZ,
    world: (X, Y) => ({ x: (X / A + Y / KY) / 2, y: (Y / KY - X / A) / 2 }),
    angle: (a) => Math.atan2((Math.cos(a) + Math.sin(a)) * KY, (Math.cos(a) - Math.sin(a)) * A),
  };
  const LIGHT = I.LIGHT = [-0.55, 0.25, 0.8], DIRS = 16, SS = 2; // SS: supersampling
  const DX = 0.707 * VZ, VIEW = [DX, DX, SY], SHX = -LIGHT[0] / LIGHT[2], SHY = -LIGHT[1] / LIGHT[2];
  const HALF = LIGHT.map((v, i) => v + VIEW[i]), HL = Math.hypot(...HALF); HALF.forEach((v, i) => { HALF[i] = v / HL; });
  const rgb = (c) => (Array.isArray(c) ? c : [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  K.mix = (a, b, t) => { a = rgb(a); b = rgb(b); return a.map((v, i) => v + (b[i] - v) * t); };

  // ---- shapes: x is forward, y is to the right, z is up ----
  class Mesh {
    constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.mats = []; this.f = [0, 0, 0, 1, 0, 1]; this.top = 0; this.mat({}); }
    // Surface: sp shine, em own light, grain roughness of colour, size of that grain, plate spacing of hull plates, edge brightness of outlines.
    mat(o) { this.mats.push({ sp: 0.2, em: 0, grain: 0.1, size: 2.2, plate: 0, edge: 0.36, ...o }); return this; }
    // Draw inside a moved, turned and scaled frame.
    at(x, y, z, a, fn, k = 1) { const o = this.f, [ox, oy, oz, c, s, q] = o, p = Math.cos(a), r = Math.sin(a); this.f = [ox + (x * c - y * s) * q, oy + (x * s + y * c) * q, oz + z * q, c * p - s * r, s * p + c * r, q * k]; fn(this); this.f = o; }
    mir(fn) { fn(1); fn(-1); }
    ring(n, fn, a0 = 0) { for (let i = 0; i < n; i++) this.at(0, 0, 0, a0 + i / n * TAU, () => fn(i)); }
    tri(a, b, d, na, nb, nd, col, glow) {
      const [ox, oy, oz, c, s, k] = this.f;
      for (const [x, y, z] of [a, b, d]) { const h = z * k + oz; if (h > this.top) this.top = h; this.p.push(ox + (x * c - y * s) * k, oy + (x * s + y * c) * k, h); }
      for (const [x, y, z] of [na, nb, nd]) this.n.push(x * c - y * s, x * s + y * c, z);
      this.c.push(...rgb(col)); this.m.push(glow ? -1 : this.mats.length - 1);
    }
    // A flat polygon, filled from its middle so shapes with notches work. The light treats both sides the same.
    face(p, col, glow) {
      const n = [0, 0, 0], o = [0, 0, 0]; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); for (let j = 0; j < 3; j++) o[j] += a[j] / p.length; }
      const l = Math.hypot(...n) || 1, m = n.map((v) => v / l); if (p.length === 3) { this.tri(p[0], p[1], p[2], m, m, m, col, glow); return; }
      if (p.length === 4) { this.tri(p[0], p[1], p[2], m, m, m, col, glow); this.tri(p[0], p[2], p[3], m, m, m, col, glow); return; }
      for (let i = 0; i < p.length; i++) this.tri(o, p[i], p[(i + 1) % p.length], m, m, m, col, glow);
    }
    // An upright solid from an outline. k shrinks the top; b bevels the upper edge.
    prism(pts, z, h, col, { k = 1, b = 0, top, glow } = {}) {
      const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length, R = Math.max(...pts.map((p) => Math.hypot(p[0] - cx, p[1] - cy)));
      const ring = (q, zz) => pts.map(([x, y]) => [cx + (x - cx) * q, cy + (y - cy) * q, zz]), l = [ring(1, z), ring(k, z + h - b)];
      if (b) l.push(ring(k * (1 - b * 1.3 / R), z + h));
      for (let j = 0; j < l.length - 1; j++) for (let i = 0; i < pts.length; i++) { const o = (i + 1) % pts.length; this.face([l[j][i], l[j][o], l[j + 1][o], l[j + 1][i]], col, glow); }
      this.face(l[l.length - 1], top || col, glow);
    }
    box(x, y, z, w, d, h, col, o) { this.prism([[x - w / 2, y - d / 2], [x + w / 2, y - d / 2], [x + w / 2, y + d / 2], [x - w / 2, y + d / 2]], z, h, col, o); }
    // A box with cut corners.
    slab(x, y, z, w, d, h, r, col, o) { const a = w / 2, b = d / 2; this.prism([[x - a + r, y - b], [x + a - r, y - b], [x + a, y - b + r], [x + a, y + b - r], [x + a - r, y + b], [x - a + r, y + b], [x - a, y + b - r], [x - a, y - b + r]], z, h, col, o); }
    // A plate whose corners can sit at different heights, t thick.
    wing(p, t, col, side) { const q = p.map(([x, y, z]) => [x, y, z - t]); this.face(p, col); this.face(q, side || col); for (let i = 0; i < p.length; i++) { const o = (i + 1) % p.length; this.face([p[i], p[o], q[o], q[i]], side || col); } }
    // Round solid between two points, with smooth shading and a cap at each end.
    tube(p, q, r, col, { r2 = r, n = r > 6 ? 18 : 9, cap, glow } = {}) {
      const d = q.map((v, i) => v - p[i]), l = Math.hypot(...d) || 1, w = d.map((v) => v / l), h = Math.abs(w[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], sl = (r - r2) / l;
      let u = [h[1] * w[2] - h[2] * w[1], h[2] * w[0] - h[0] * w[2], h[0] * w[1] - h[1] * w[0]]; const ul = Math.hypot(...u); u = u.map((v) => v / ul);
      const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]], N = [], a = [], b = [], nl = Math.hypot(1, sl);
      for (let i = 0; i < n; i++) { const t = i / n * TAU, m = u.map((k, j) => k * Math.cos(t) + v[j] * Math.sin(t)); N.push(m.map((k, j) => (k + w[j] * sl) / nl)); a.push(p.map((k, j) => k + m[j] * r)); b.push(q.map((k, j) => k + m[j] * r2)); }
      for (let i = 0; i < n; i++) { const o = (i + 1) % n; this.tri(a[i], a[o], b[o], N[i], N[o], N[o], col, glow); if (r2 > 0.05) this.tri(a[i], b[o], b[i], N[i], N[o], N[i], col, glow); }
      this.face(a, cap || col, glow); if (r2 > 0.05) this.face(b, cap || col, glow);
    }
    cyl(x, y, z, r, h, col, o) { this.tube([x, y, z], [x, y, z + h], r, col, { n: Math.max(10, Math.min(28, r * 2.4 | 0)), ...o }); }
    cone(p, q, r, col) { this.tube(p, q, r, col, { r2: 0, n: 7 }); }
    // A chain of tubes with rounded joints, tapering from r0 to r1.
    limb(pts, r0, r1, col) { const n = pts.length - 1; for (let i = 0; i < n; i++) { const a = r0 + (r1 - r0) * i / n, b = r0 + (r1 - r0) * (i + 1) / n; this.tube(pts[i], pts[i + 1], a, col, { r2: Math.max(0.02, b), n: 8 }); if (i) this.ell(...pts[i], a, a, a, col, 7, 5); } }
    ell(x, y, z, rx, ry, rz, col, n = rx > 8 ? 18 : 12, m = rx > 8 ? 10 : 7, glow) {
      const p = (i, j) => { const t = i / n * TAU, f = j / m * Math.PI; return [Math.sin(f) * Math.cos(t), Math.sin(f) * Math.sin(t), Math.cos(f)]; }, at = (q) => [x + q[0] * rx, y + q[1] * ry, z + q[2] * rz], no = (q) => { const v = [q[0] / rx, q[1] / ry, q[2] / rz], l = Math.hypot(...v); return v.map((k) => k / l); };
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1); if (j) this.tri(at(a), at(b), at(c), no(a), no(b), no(c), col, glow); if (j < m - 1) this.tri(at(a), at(c), at(d), no(a), no(c), no(d), col, glow); }
    }
    ball(x, y, z, r, col, { sz = 1, glow } = {}) { this.ell(x, y, z, r, r, r * sz, col, undefined, undefined, glow); }
    // A cut crystal along a line: pointed at both ends, widest at share w of its length.
    gem(p, q, r, c, { w = 0.35, n = 6, em = 0.32 } = {}) {
      this.mat({ sp: 0.9, em, grain: 0.05 }); const d = q.map((v, i) => v - p[i]), l = Math.hypot(...d), e = d.map((v) => v / l), h = Math.abs(e[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]; let u = [h[1] * e[2] - h[2] * e[1], h[2] * e[0] - h[0] * e[2], h[0] * e[1] - h[1] * e[0]]; const ul = Math.hypot(...u); u = u.map((v) => v / ul); const v = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]];
      const o = []; for (let i = 0; i < n; i++) { const t = i / n * TAU + 0.3; o.push(p.map((k, j) => k + d[j] * w + (u[j] * Math.cos(t) + v[j] * Math.sin(t)) * r)); }
      for (let i = 0; i < n; i++) { const a = o[i], b = o[(i + 1) % n]; this.face([a, b, q], i % 2 ? c.main : K.mix(c.main, c.light, 0.55)); this.face([a, b, p], i % 2 ? c.dark : c.main); } this.mats.push(this.mats[this.mats.length - 2]);
    }
    // Part of a ring lying flat: inner radius r, w wide, h high, from angle a0 to a1.
    arc(x, y, z, r, a0, a1, w, h, col, o) {
      const n = Math.max(3, Math.ceil((a1 - a0) * Math.max(3, r / 5))), pt = (q, t, zz) => [x + Math.cos(t) * q, y + Math.sin(t) * q, zz], b = (o && o.b) || 0;
      for (let i = 0; i < n; i++) { const s = a0 + (a1 - a0) * i / n, t = a0 + (a1 - a0) * (i + 1) / n, R = r + w; this.face([pt(R, s, z), pt(R, t, z), pt(R, t, z + h - b), pt(R, s, z + h - b)], col); this.face([pt(r, s, z), pt(r, t, z), pt(r, t, z + h), pt(r, s, z + h)], col); if (b) this.face([pt(R, s, z + h - b), pt(R, t, z + h - b), pt(R - b, t, z + h), pt(R - b, s, z + h)], col); this.face([pt(r, s, z + h), pt(r, t, z + h), pt(R - b, t, z + h), pt(R - b, s, z + h)], (o && o.top) || col); this.face([pt(r, s, z), pt(r, t, z), pt(R, t, z), pt(R, s, z)], col); }
      for (const t of [a0, a1]) this.face([pt(r, t, z), pt(r + w, t, z), pt(r + w, t, z + h - b), pt(r + w - b, t, z + h), pt(r, t, z + h)], col);
    }
  }

  // ---- baking ----
  // Fill one triangle; put(i, w0, w1, w2) gets each covered pixel.
  function fill(ax, ay, bx, by, cx, cy, W, H, put) {
    const ar = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(ar) < 1e-6) return;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy) - 0.5)), du = (by - cy) / ar, dv = (cy - ay) / ar;
    for (let y = y0; y <= y1; y++) {
      const py = y + 0.5; let u = ((bx - x0 - 0.5) * (cy - py) - (by - py) * (cx - x0 - 0.5)) / ar, v = ((cx - x0 - 0.5) * (ay - py) - (cy - py) * (ax - x0 - 0.5)) / ar;
      for (let x = x0; x <= x1; x++, u += du, v += dv) if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) put(y * W + x, u, v, 1 - u - v);
    }
  }
  const MODELS = K.MODELS = {}; // type (or type + ':top') -> (mesh, team colours, pose) => draws the model
  K.POSES = {}; // type -> number of poses, when more than one
  // Two sets of scratch memory: one for pictures needed at once, one for the picture being prepared in the background.
  const pools = [{}, {}], grabber = (buf) => (k, T, n, v) => { let b = buf[k]; if (!b || b.length < n) b = buf[k] = new T(Math.ceil(n * 1.2)); b.fill(v, 0, n); return b; };

  // Work out every pixel of one picture: what is there, then how it is lit. Pauses now and then, so that
  // a big building can be spread over several frames.
  function* work(s, dir, pool) {
    const grab = grabber(pools[pool]), { m, S, cw, ch, ox, oy, shadow } = s, W = cw * SS, H = ch * SS, q = S * SS, a = dir / s.n * TAU, c = Math.cos(a), sn = Math.sin(a), nt = m.m.length, P = s.P, Nn = s.N;
    const dep = grab('dep', Float32Array, W * H, -1e9), hz = grab('hz', Float32Array, W * H, 0), id = grab('id', Int32Array, W * H, -1), nx = grab('nx', Float32Array, W * H, 0), ny = grab('ny', Float32Array, W * H, 0), nz = grab('nz', Float32Array, W * H, 0);
    // Shadows: the model seen from the light. Each cell holds the highest point the light meets there.
    const sq = s.sq, G = Math.ceil(s.reach * 2 * sq) + 2, map = grab('map', Float32Array, G * G, -1), half = G / 2;
    const v = new Float32Array(9), n = new Float32Array(9);
    for (let t = 0; t < nt; t++) {
      if (t % 250 === 249) yield;
      for (let i = 0; i < 3; i++) { const o = t * 9 + i * 3, x = P[o], y = P[o + 1]; v[i * 3] = x * c - y * sn; v[i * 3 + 1] = x * sn + y * c; v[i * 3 + 2] = P[o + 2]; const nX = Nn[o], nY = Nn[o + 1]; n[i * 3] = nX * c - nY * sn; n[i * 3 + 1] = nX * sn + nY * c; n[i * 3 + 2] = Nn[o + 2]; }
      const X = (i) => ((v[i] - v[i + 1]) * A + ox) * q, Y = (i) => ((v[i] + v[i + 1]) * KY - v[i + 2] * VZ + oy) * q, D = (i) => (v[i] + v[i + 1]) * DX + v[i + 2] * SY, d0 = D(0), d1 = D(3), d2 = D(6);
      fill(X(0), Y(0), X(3), Y(3), X(6), Y(6), W, H, (i, e, f, g) => { const z = d0 * e + d1 * f + d2 * g; if (z <= dep[i]) return; dep[i] = z; id[i] = t; hz[i] = v[2] * e + v[5] * f + v[8] * g; nx[i] = n[0] * e + n[3] * f + n[6] * g; ny[i] = n[1] * e + n[4] * f + n[7] * g; nz[i] = n[2] * e + n[5] * f + n[8] * g; });
      if (m.m[t] >= 0) fill((v[0] + v[2] * SHX) * sq + half, (v[1] + v[2] * SHY) * sq + half, (v[3] + v[5] * SHX) * sq + half, (v[4] + v[5] * SHY) * sq + half, (v[6] + v[8] * SHX) * sq + half, (v[7] + v[8] * SHY) * sq + half, G, G, (i, e, f, g) => { const z = v[2] * e + v[5] * f + v[8] * g; if (z > map[i]) map[i] = z; });
    }
    const dark = (x, y, z, bias) => { const u = (x + z * SHX) * sq + half - 0.5, w = (y + z * SHY) * sq + half - 0.5, i = u | 0, j = w | 0; if (i < 0 || j < 0 || i >= G - 1 || j >= G - 1) return 0; const o = j * G + i, f = u - i, g = w - j; return ((map[o] > z + bias) * (1 - f) + (map[o + 1] > z + bias) * f) * (1 - g) + ((map[o + G] > z + bias) * (1 - f) + (map[o + G + 1] > z + bias) * f) * g; };
    const im = s.g.createImageData(cw, ch), out = im.data, D = Math.max(2, Math.round(s.line * q)), near = Math.round(1.3 * q), far = Math.round(3.4 * q), AO = [[near, 0], [-near, 0], [0, near], [0, -near], [far, far], [-far, far], [far, -far], [-far, -far]];
    for (let y = 0; y < ch; y++) { if (y % 6 === 5) yield; for (let x = 0; x < cw; x++) {
      let r = 0, g = 0, b = 0, hit = 0, sh = 0, tex = 0;
      for (let j = 0; j < SS; j++) for (let k = 0; k < SS; k++) {
        const px = x * SS + k, py = y * SS + j, i = py * W + px, dif = ((px + 0.5) / q - ox) / A;
        if (id[i] < 0) { if (shadow) { const sum = ((py + 0.5) / q - oy) / KY; sh += dark((sum + dif) / 2, (sum - dif) / 2, 0, 0.3); } continue; }
        hit++; const t = id[i], mi = m.m[t], C = m.c, o = t * 3; if (mi < 0) { r += C[o] * 1.08; g += C[o + 1] * 1.08; b += C[o + 2] * 1.08; continue; }
        const M = m.mats[mi], z = hz[i], d = dep[i], sum = (((py + 0.5) / q - oy) + z * VZ) / KY, wx = (sum + dif) / 2, wy = (sum - dif) / 2;
        let X = nx[i], Y = ny[i], Z = nz[i]; const l = Math.hypot(X, Y, Z) || 1; X /= l; Y /= l; Z /= l; let nv = X * DX + Y * DX + Z * SY; if (nv < 0) { X = -X; Y = -Y; Z = -Z; nv = -nv; }
        // Outline where the model ends or steps back; a bright rim on edges that catch the light; darker creases.
        const at = (p) => (p >= 0 && p < W * H ? dep[p] : -1e9), fz = d - 3.2, L1 = px < D ? -1e9 : dep[i - D], R1 = px >= W - D ? -1e9 : dep[i + D], U1 = at(i - D * W), B1 = at(i + D * W);
        const line = L1 < fz || R1 < fz || U1 < fz || B1 < fz ? M.edge : 1;
        let ao = 0; for (let e = 0; e < 8; e++) { const ax = px + AO[e][0], ay = py + AO[e][1]; if (ax < 0 || ay < 0 || ax >= W || ay >= H) continue; const e2 = dep[ay * W + ax] - d; if (e2 > 0.8 && e2 < 12) ao += e < 4 ? 0.085 : 0.06; }
        const ld = X * LIGHT[0] + Y * LIGHT[1] + Z * LIGHT[2], lit = Math.max(0, ld) * (1 - (ld > 0 ? dark(wx + X * 0.5, wy + Y * 0.5, z + Z * 0.5, 0.7) : 0) * 0.85);
        let tone = (0.44 + 0.12 * Z + 0.8 * lit) * (1 - ao) * (0.82 + 0.18 * Math.min(1, z / 9)), wear = 0;
        if (line === 1 && py < H - 2) { const u = i + 2 * W; if (id[u] >= 0 && Math.abs(dep[u] - d) < 2.4 && X * nx[u] + Y * ny[u] + Z * nz[u] < 0.8 && Z > nz[u] + 0.15) wear = 0.2; }
        const mx = wx * c + wy * sn, my = wy * c - wx * sn; // back in the model's own frame, so the pattern turns with it
        if (!tex) { const u = mx / M.size, w = (my + z * 0.9) / M.size; tex = 1 + (K.noise(u + 60, w + 60, 7) - 0.5) * 2 * M.grain + (K.hash((mx * 3 | 0) + 900, ((my + z) * 3 | 0) + 900, 3) - 0.5) * M.grain * 0.7; }
        let k2 = tex; if (M.plate) { const f = Math.abs(Z) > 0.7 ? [mx, my] : Math.abs(X * c + Y * sn) > 0.6 ? [my, z] : [mx, z]; for (const e of f) { const w = ((e % M.plate) + M.plate) % M.plate; if (w < 0.42) k2 *= 0.78; else if (w < 0.9) k2 *= 1.07; } }
        tone = Math.max(tone, M.em * 1.6); tone = tone * k2 * line + wear * line;
        const hx = Math.max(0, X * HALF[0] + Y * HALF[1] + Z * HALF[2]), spec = (M.sp * hx ** 26 * (lit > 0.05 ? 1 : 0.2) * 190 + (1 - nv) ** 3 * 26) * line, cool = Math.max(0, 0.8 - tone) * 0.18;
        r += C[o] * tone * (1 - cool) + spec; g += C[o + 1] * tone + spec; b += C[o + 2] * tone * (1 + cool * 1.4) + spec * 1.05;
      }
      const z = sh * 0.42, al = hit + z; if (al < 0.02) continue; const o = (y * cw + x) * 4;
      out[o] = (r + 18 * z) / al; out[o + 1] = (g + 11 * z) / al; out[o + 2] = (b + 24 * z) / al; out[o + 3] = al / (SS * SS) * 255;
    } }
    s.g.putImageData(im, (dir % s.cols) * cw, (dir / s.cols | 0) * ch); s.done[dir] = 1; if (!--s.left) s.m = s.P = s.N = null; // finished with the model
  }
  let job = null; // the picture being prepared in the background
  function shoot(s, dir) {
    if (job && job.s === s && job.dir === dir) { while (!job.w.next().done); job = null; return; }
    const w = work(s, dir, 0); while (!w.next().done);
  }

  const sheets = new Map(), queue = []; let spent = 0;
  // Every direction of one thing, as one image, filled in as needed. part: 'body' or 'top' (a turning turret).
  I.sheet = function (type, team, part = 'body', pose = 0) {
    team = team > 0 ? 1 : 0; const p = I.painted[type]; if (p) return p[team][pose];
    const key = part === 'top' ? type + ':top' : type, name = key + team + pose; let s = sheets.get(name); if (s) return s;
    const d = K.UNITS[type], turns = !!d || part === 'top', m = new Mesh(); MODELS[key](m, K.TEAMS[team], pose);
    s = { race: (d || K.BUILDINGS[type] || {}).faction, m, P: Float32Array.from(m.p), N: Float32Array.from(m.n), S: d ? 3 : 2.5, n: turns ? DIRS : 1, cols: turns ? 4 : 1, top: m.top, shadow: part === 'body' && !(d && d.air), line: d ? 0.36 : 0.5 };
    let x0 = 0, x1 = 0, y0 = 0, y1 = 0, far = 0;
    for (let i = 0; i < s.n; i++) { const c = Math.cos(i / s.n * TAU), q = Math.sin(i / s.n * TAU); for (let o = 0; o < s.P.length; o += 3) { const x = s.P[o] * c - s.P[o + 1] * q, y = s.P[o] * q + s.P[o + 1] * c, z = s.P[o + 2], X = I.x(x, y), Y = I.y(x, y, z), gx = x + z * SHX, gy = y + z * SHY; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; far = Math.max(far, Math.abs(gx), Math.abs(gy)); if (s.shadow) { const U = I.x(gx, gy), V = I.y(gx, gy); if (U < x0) x0 = U; if (U > x1) x1 = U; if (V < y0) y0 = V; if (V > y1) y1 = V; } } }
    s.reach = far + 1; s.sq = d ? 3 : 2; s.ox = 1 - x0; s.oy = 1 - y0; s.cw = Math.ceil((x1 + s.ox + 1) * s.S); s.ch = Math.ceil((y1 + s.oy + 1) * s.S);
    s.c = K.canvas(s.cw * s.cols, s.ch * (s.n / s.cols)); s.g = s.c.getContext('2d'); s.done = new Uint8Array(s.n); s.left = s.n; sheets.set(name, s); return s;
  };
  // Characters painted ahead of time (tools/units.js), used in place of a model. Red's pictures are blue's with the blue turned to red.
  I.painted = {};
  I.unpack = async function () {
    for (const [type, name] of Object.entries(K.LOOKS)) {
      if (I.painted[type]) continue; const p = K.PICS[name], im = new Image(); im.src = p.src; await im.decode(); delete p.src;
      I.painted[type] = [0, 1].map((team) => {
        const c = K.canvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0);
        if (team) {
          const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
          for (let i = 0; i < a.length; i += 4) { const r = a[i], q = a[i + 1], b = a[i + 2]; if (a[i + 3] && b > r * 1.35 && b > q * 1.12 && b > 45) { a[i] = b; a[i + 1] = r + (q - r) * 0.25; a[i + 2] = r + (q - r) * 0.4; } }
          g.putImageData(d, 0, 0);
        }
        return Array.from({ length: p.poses }, (_, k) => ({ c, S: p.S, n: 16, cols: p.cols, row: k * 2, cw: p.n, ch: p.n, ox: p.ox, oy: p.oy, top: p.top, done: new Uint8Array(16).fill(1), left: 0 }));
      });
      K.POSES[type] = p.poses;
    }
  };
  const ready = (s, i) => {
    if (s.done[i]) return i;
    if (spent > 9 && !I.whole) for (let k = 1; k <= s.n / 2; k++) { if (s.done[(i + k) % s.n]) return (i + k) % s.n; if (s.done[(i - k + s.n) % s.n]) return (i - k + s.n) % s.n; } // busy frame: a close direction will do
    const t = performance.now(); shoot(s, i); spent += performance.now() - t; return i;
  };
  // Draw it with its origin at plane position X,Y. from: hide this share of the picture from the top down.
  I.draw = function (g, s, a, X, Y, k = 1, from = 0) {
    const i = ready(s, s.n > 1 ? ((Math.round(a / TAU * s.n) % s.n) + s.n) % s.n : 0), cut = Math.round(s.ch * from), S = s.S;
    g.drawImage(s.c, (i % s.cols) * s.cw, ((s.row || 0) + (i / s.cols | 0)) * s.ch + cut, s.cw, s.ch - cut, X - s.ox * k, Y - s.oy * k + cut / S * k, s.cw / S * k, (s.ch - cut) / S * k);
  };
  // Prepare pictures ahead of time, a few milliseconds per frame.
  I.expect = function (factions) {
    // Forget the pictures of races that are not playing.
    for (const [name, s] of sheets) if (s.race && !factions.includes(s.race)) { s.c.width = s.c.height = 0; sheets.delete(name); if (job && job.s === s) job = null; }
    queue.length = 0; for (const [team, f] of factions.entries()) for (const d of [...Object.values(K.UNITS), ...Object.values(K.BUILDINGS)]) if (d.faction === f && !d.extra && !I.painted[d.id]) { for (let p = 0; p < (K.POSES[d.id] || 1); p++) queue.push([d, team, 'body', p]); if (MODELS[d.id + ':top']) queue.push([d, team, 'top', 0]); }
    queue.sort((a, b) => cost(a) - cost(b)); // cheap early things first
  };
  const cost = ([d, team, , p]) => team * 60 + d.ore + d.gas * 2 + (d.worker ? -500 : 0) + p * 5 + (d.siege && p ? 300 : 0);
  I.idle = function (ms) {
    spent = 0; const t = performance.now();
    while (performance.now() - t < ms) {
      if (job) { if (job.w.next().done) job = null; continue; }
      if (!queue.length) return; const [d, team, part, p] = queue[0], s = I.sheet(d.id, team, part, p), i = s.done.indexOf(0); if (i < 0) queue.shift(); else job = { s, dir: i, w: work(s, i, 1) };
    }
  };
  // Finish every direction of these things now. Each is [type, team]. Yields the share done.
  I.bake = function* (things) {
    const l = []; for (const [type, team] of things) { for (let p = 0; p < (K.POSES[type] || 1); p++) l.push(I.sheet(type, team, 'body', p)); if (MODELS[type + ':top']) l.push(I.sheet(type, team, 'top')); }
    const all = l.reduce((a, s) => a + s.left, 0); let n = 0; for (const s of l) for (let i = 0; i < s.n; i++) if (!s.done[i]) { shoot(s, i); yield ++n / all; }
  };
  I.whole = false; // true while loading: draw every picture properly, however long it takes
  I.tall = (type) => I.sheet(type, 0).top * (K.UNITS[type] ? K.SCALE : 1);
  I.stats = () => ({ sheets: sheets.size, mb: [...sheets.values()].reduce((a, s) => a + s.c.width * s.c.height * 4, 0) / 1e6, waiting: queue.length });
})(globalThis.K);
