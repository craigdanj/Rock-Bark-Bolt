// Things that belong to the land: ore, gas vents, and scenery for each map. Scenery is only for looks.
(function (K) {
  const M = K.MODELS, TAU = Math.PI * 2, H = K.hash, stone = { sp: 0.08, grain: 0.3, size: 2.5 };
  // ---- resources ----
  // Poses: 0 to 2 full, half used, nearly gone; 3 to 5 the same with another arrangement.
  const ore = (main, dark, light) => (m, c, pose) => {
    const seed = pose > 2 ? 9 : 4, tier = pose % 3, n = [9, 6, 3][tier], col = { main, dark, light };
    m.mat(stone); for (let i = 0; i < 7; i++) m.ell((H(i, 1, seed) - 0.5) * 52, (H(i, 2, seed) - 0.5) * 20, 0, 5 + H(i, 3, seed) * 5, 4 + H(i, 4, seed) * 3, 2.5 + H(i, 5, seed) * 2.5, i % 2 ? '#5b4a50' : '#6d5a5c', 7, 5);
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 50 / n + (H(i, 6, seed) - 0.5) * 4, y = (H(i, 7, seed) - 0.5) * 15, h = (15 + H(i, 8, seed) * 20) * (1 - tier * 0.14), lx = (H(i, 9, seed) - 0.5) * 16 + x * 0.16, ly = (H(i, 10, seed) - 0.5) * 12; m.gem([x - lx * 0.2, y - ly * 0.2, -4], [x + lx, y + ly, h], 3.4 + H(i, 11, seed) * 2.6, col, { w: 0.62, em: 0.56 }); }
    for (let i = 0; i < 8; i++) { const x = (H(i, 12, seed) - 0.5) * 58, y = (H(i, 13, seed) - 0.5) * 26; m.gem([x, y, -1], [x + 2, y + 1, 3 + H(i, 14, seed) * 4], 1.3, col, { w: 0.5, em: 0.4 }); }
  };
  M.ore = ore('#4fe6dc', '#1c97a4', '#dcfffa'); M.gold = ore('#ffbd2e', '#a8641a', '#fff3bf'); K.POSES.ore = K.POSES.gold = 6;
  K.POSES.vent = 2; // 1: empty
  M.vent = (m, c, pose) => {
    m.mat({ sp: 0.15, grain: 0.34, size: 4 }); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, r = 24 + H(i, 1, 3) * 5; m.ell(Math.cos(a) * r, Math.sin(a) * r, 1, 8 + H(i, 2, 3) * 3, 8, 6 + H(i, 3, 3) * 6, i % 2 ? '#5d4550' : '#6d5059', 9, 6); }
    m.cyl(0, 0, 0, 25, 11, '#66495a', { r2: 16, cap: '#2c1629' }); m.at(0, 0, 11, 0, () => m.ring(9, (i) => m.ell(15.5, 0, 0, 4.6, 5.4, 2.6 + H(i, 5, 3) * 2, '#84616e', 8, 5)));
    if (!pose) { m.mat({ sp: 0.8, em: 0.62, grain: 0.3, size: 3 }); m.cyl(0, 0, 10.6, 12.6, 0.8, '#d158bf'); m.mat({ sp: 1, em: 0.8, grain: 0.1 }); for (const [x, y, r] of [[-4, 3, 3.4], [5, -3, 2.4], [2, 6, 1.8]]) m.ell(x, y, 11.6, r, r, r * 0.6, '#f3a7e6'); }
    for (const [a, h] of [[0.5, 9], [2.7, 12], [4.4, 8]]) m.gem([Math.cos(a) * 25, Math.sin(a) * 25, 3], [Math.cos(a) * 29, Math.sin(a) * 29, 6 + h], 2.2, { main: '#c34fb2', dark: '#6d2468', light: '#f5b8ea' }, { w: 0.6, em: 0.35 });
  };

  // ---- scenery ----
  const hex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, '0')).join('');
  const boulder = (seed, n) => (m, c, p, d) => { m.mat(stone); for (let i = 0; i < n; i++) { const r = (n - i) * 1.7 + 1.6 + H(i, 1, seed) * 2; m.at((H(i, 2, seed) - 0.5) * n * 5, (H(i, 3, seed) - 0.5) * n * 5, 0, H(i, 4, seed) * 6, () => { m.ell(0, 0, r * 0.35, r * 1.15, r * 0.9, r * 0.85, hex(d.rock.map((v) => v * 1.35)), 7, 5); m.ell(r * 0.1, 0, r * 0.75, r * 0.7, r * 0.6, r * 0.5, hex(d.top), 6, 4); }); } };
  const blades = (seed, n, h, c1, c2, w = 1) => (m) => { m.mat({ sp: 0.1, grain: 0.2, edge: 0.85, em: 0.42 }); for (let i = 0; i < n; i++) { const a = H(i, 1, seed) * TAU, r = H(i, 2, seed) * 3, q = 3 + H(i, 3, seed) * 4, z = h * (0.6 + H(i, 4, seed) * 0.6), x = Math.cos(a), y = Math.sin(a); m.face([[x * r - y * w, y * r + x * w, 0], [x * r + y * w, y * r - x * w, 0], [x * (r + q * 0.5), y * (r + q * 0.5), z * 0.8], [x * (r + q), y * (r + q), z]], i % 3 ? c1 : c2); } };
  const mush = (stem, cap, spot, glow) => (seed, n, s) => (m) => { for (let i = 0; i < n; i++) { const x = (H(i, 1, seed) - 0.5) * 7 * n * 0.6, y = (H(i, 2, seed) - 0.5) * 7 * n * 0.6, h = s * (0.5 + H(i, 3, seed)) * 7, r = h * 0.5; m.mat({ sp: 0.2, em: glow ? 0.2 : 0, grain: 0.15 }); m.limb([[x, y, 0], [x + 0.6, y, h * 0.6], [x + 1, y + 0.6, h]], r * 0.3, r * 0.22, stem); m.mat({ sp: 0.5, em: glow ? 0.45 : 0.05, grain: 0.2 }); m.ell(x + 1, y + 0.6, h, r, r, r * 0.55, cap, 12, 7); for (let k = 0; k < 4; k++) { const a = k * 1.7 + i; m.ball(x + 1 + Math.cos(a) * r * 0.55, y + 0.6 + Math.sin(a) * r * 0.55, h + r * 0.42, r * 0.14, spot, { glow }); } } };
  const pine = (seed, snow) => (m) => { m.mat({ sp: 0.05, grain: 0.3 }); m.cyl(0, 0, 0, 1.6, 7, '#5a4638'); for (let j = 0; j < 4; j++) { const r = 9 - j * 2, z = 5 + j * 5.4; m.at(0, 0, 0, seed + j, () => m.ring(7, (i) => { m.face([[0, 0, z + 7], [r, -r * 0.42, z - 0.6 + H(i, j, seed)], [r * 1.08, 0, z - 1.6], [r, r * 0.42, z - 0.6]], snow ? (i % 2 ? '#e8f1f2' : '#c4d6da') : i % 2 ? '#4f7d56' : '#3c6848'); m.face([[0, 0, z + 5.6], [r * 0.98, -r * 0.44, z - 1.8], [r * 0.98, r * 0.44, z - 1.8]], '#33524a'); })); } };
  const shards = (seed, n, h, col, em = 0.3) => (m) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + H(i, 1, seed), r = 2 + H(i, 2, seed) * 4, z = h * (0.4 + H(i, 3, seed) * 0.8); m.gem([Math.cos(a) * r, Math.sin(a) * r, -2], [Math.cos(a) * (r + z * 0.35), Math.sin(a) * (r + z * 0.35), z], 1.4 + z * 0.1, col, { w: 0.5, em, n: 5 }); } };
  const deadtree = (seed, col, tip) => (m) => { m.mat({ sp: 0.08, grain: 0.35 }); m.limb([[0, 0, 0], [1, 0.6, 8], [0, 0, 15], [2, 1, 21]], 2.4, 0.8, col); for (let i = 0; i < 6; i++) { const a = i * 2.4 + seed, z = 7 + i * 2.2, l = 9 - i * 0.7; m.limb([[0.4, 0.2, z], [Math.cos(a) * l * 0.6, Math.sin(a) * l * 0.6, z + 3], [Math.cos(a) * l, Math.sin(a) * l, z + 7]], 0.9, 0.2, col); if (tip) m.ball(Math.cos(a) * l, Math.sin(a) * l, z + 7, 0.6, tip, { glow: true }); } };
  const cactus = (m) => { m.mat({ sp: 0.15, grain: 0.25, size: 1, edge: 0.6 }); m.limb([[0, 0, 0], [0, 0, 9], [0, 0, 18]], 2.8, 2.4, '#6f8a4a'); m.ball(0, 0, 18, 2.5, '#7d9a55'); for (const [a, z, h] of [[-0.785, 7, 7], [2.356, 9, 6]]) { const x = Math.cos(a), y = Math.sin(a); m.limb([[0, 0, z], [x * 6, y * 6, z + 0.6], [x * 6.4, y * 6.4, z + h]], 1.8, 1.5, '#6f8a4a'); m.ball(x * 6.4, y * 6.4, z + h, 1.5, '#d9577a'); } };
  const bones = (m) => { const B = '#e9dfc6'; m.mat({ sp: 0.3, grain: 0.16, edge: 0.7 }); m.limb([[-14, 0, 1.4], [0, 1, 3], [12, 0, 1.6]], 1.5, 1, B); for (let i = 0; i < 6; i++) m.mir((s) => m.limb([[-11 + i * 4, 0.6, 2.4], [-10 + i * 4, 6 * s, 9 - Math.abs(i - 2.5)], [-9.4 + i * 4, 9 * s, 0.4]], 0.9, 0.4, B)); m.ell(17, 0, 3, 4.6, 3.2, 3, B); m.mir((s) => { m.ball(18.6, 1.7 * s, 4, 0.9, '#3b2c2c'); m.cone([17, 2.4 * s, 5], [13, 6 * s, 9], 0.9, B); }); };
  const ember = (seed) => (m, c, p, d) => { boulder(seed, 3)(m, c, p, d); for (let i = 0; i < 5; i++) m.ball((H(i, 7, seed) - 0.5) * 14, (H(i, 8, seed) - 0.5) * 14, 0.6, 0.8 + H(i, 9, seed), i % 2 ? '#ff8a3a' : '#ffcf6a', { glow: true }); };
  const puffs = mush('#dccfe6', '#a878e0', '#f1dcff', true), caps = mush('#e6dcc4', '#c2604a', '#f4ead0', false);
  const ICE = { main: '#a9dcef', dark: '#5f9cc0', light: '#f2fdff' }, SAND = { main: '#e0a24c', dark: '#91581f', light: '#ffe0a0' }, VIO = { main: '#8d62e0', dark: '#4c2f94', light: '#d9c2ff' };
  // [tall ones, which stand by the cliffs], [low ones, anywhere]
  const SETS = {
    ember: [[deadtree(1, '#4a3a3a', '#ff9a4a'), ember(5), boulder(3, 4), deadtree(4, '#54423e')], [boulder(8, 2), blades(3, 12, 6, '#b08a52', '#8c6a44'), boulder(12, 3), blades(9, 9, 5, '#c0995c', '#94744a')]],
    drift: [[pine(1, true), shards(5, 6, 20, ICE), boulder(3, 4), pine(4, true)], [shards(8, 4, 9, ICE), boulder(12, 2), blades(9, 9, 5, '#8fa6a4', '#c9d8d8'), boulder(16, 3)]],
    crater: [[shards(2, 6, 18, SAND, 0.2), cactus, boulder(3, 4), deadtree(6, '#6b4a34')], [boulder(8, 2), blades(3, 12, 6, '#c79a4e', '#9a7338'), shards(7, 3, 7, SAND, 0.2), boulder(14, 3)]],
    flats: [[cactus, bones, boulder(3, 4), deadtree(2, '#8a745a')], [blades(3, 14, 7, '#b5a865', '#8f8a50'), boulder(8, 2), blades(6, 10, 5, '#c9ba78', '#a39a5c'), boulder(12, 3)]],
    divide: [[pine(1), pine(5), boulder(3, 4), caps(4, 4, 1.6)], [blades(3, 16, 8, '#6fa05a', '#4c7f4c', 1.1), caps(2, 3, 0.9), boulder(8, 2), blades(7, 12, 6, '#86b266', '#5a8c50', 1)]],
    hollow: [[puffs(1, 4, 2), shards(5, 6, 20, VIO), boulder(3, 4), puffs(7, 3, 2.4)], [puffs(3, 4, 0.9), blades(3, 12, 7, '#7a66a6', '#5b86a0', 0.9), boulder(8, 2), shards(9, 4, 8, VIO)]],
  };
  for (const [id, sets] of Object.entries(SETS)) sets.forEach((l, k) => l.forEach((f, i) => { M[`${id}${k ? 'low' : 'tall'}${i}`] = (m, c, p) => f(m, c, p, K.MAPS[id]); }));

  // Where scenery stands: never on ore, gas or base sites, and tall things only beside rock.
  K.scatter = function (map) {
    const N = K.N, T = K.TILE, s = map.def.seed, out = [], wall = (x, y) => x >= 0 && y >= 0 && x < N && y < N && map.wall[y * N + x]; if (!SETS[map.id]) return out;
    const taken = (x, y) => map.bases.some((b) => (x > b.tx - 3 && x < b.tx + b.w + 2 && y > b.ty - 3 && y < b.ty + b.h + 2) || [...b.ore, ...b.gas].some((r) => x >= r.tx - 1 && x <= r.tx + r.w && y >= r.ty - 1 && y <= r.ty + r.h));
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      if (wall(x, y) || taken(x, y)) continue; const h = H(x, y, s + 40), rock = wall(x + 1, y) || wall(x - 1, y) || wall(x, y + 1) || wall(x, y - 1), edge = x < 2 || y < 2, patch = K.noise(x / 7, y / 7, s + 41), tall = (rock || edge) && h < 0.2;
      if (!tall && h > 0.2 * (patch > 0.55 ? 2.2 : patch > 0.4 ? 0.6 : 0.12) * 0.55) continue;
      const wx = (x + 0.5 + (H(x, y, s + 42) - 0.5) * 0.5) * T, wy = (y + 0.5 + (H(x, y, s + 43) - 0.5) * 0.5) * T, l = 4;
      out.push({ type: `${map.id}${tall ? 'tall' : 'low'}${H(x, y, s + 44) * l | 0}`, x: wx, y: wy, tx: x, ty: y, k: 0.8 + H(x, y, s + 45) * 0.45, X: K.ISO.x(wx, wy), Y: K.ISO.y(wx, wy) });
    }
    return out;
  };
})(globalThis.K);
