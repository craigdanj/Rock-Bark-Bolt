// Vanguard models: bone-white hulls, dark machinery, team-coloured panels, warm lamps.
(function (K) {
  const M = K.MODELS, HULL = '#e2dccd', HULL2 = '#b0a998', DARK = '#44444d', INK = '#2a2a31', STEEL = '#8d8c93', LAMP = '#ffd98a', GLASS = '#5fbccd', SLAB = '#857f74', SLAB2 = '#9b9589', RUST = '#8a5a3c', HOT = '#ff8f3a';
  const plates = { sp: 0.3, plate: 11, grain: 0.09, size: 5 }, plain = { sp: 0.25, grain: 0.09 }, metal = { sp: 0.7, grain: 0.12 }, stone = { sp: 0.05, plate: 14, grain: 0.16, size: 4 };
  const row = (n, f) => { for (let i = 0; i < n; i++) f(i - (n - 1) / 2, i); };
  // Small parts that turn up everywhere.
  const lamp = (m, x, y, z, r = 1.2, c = LAMP) => m.ball(x, y, z, r, c, { glow: true });
  const pipe = (m, pts, r, c = STEEL) => { m.mat(metal); m.limb(pts, r, r, c); };
  const vent = (m, x, y, z, w, d, n = 5) => { m.mat(metal); m.box(x, y, z, w, d, 1, INK); row(n, (i) => m.box(x + i * w / n, y, z + 1, w / n * 0.45, d * 0.86, 0.8, STEEL)); };
  const mast = (m, x, y, z, h, c = '#ff8d6b') => { m.mat(metal); m.tube([x, y, z], [x, y, z + h], 0.8, STEEL, { r2: 0.4 }); for (const k of [0.45, 0.7]) m.box(x, y, z + h * k, 5 * (1 - k) + 1.5, 0.6, 0.6, STEEL); lamp(m, x, y, z + h, 1.3, c); };
  const crate = (m, x, y, z, w, d, h, c) => { m.mat(plain); m.box(x, y, z, w, d, h, c, { b: 0.5 }); m.box(x, y, z + h * 0.35, w + 0.5, d + 0.5, h * 0.18, INK); };
  // Building floor: a stepped concrete pad with bolts and a painted edge.
  const pad = (m, w, d, c, r = 8) => { m.mat(stone); m.slab(0, 0, 0, w - 4, d - 4, 4, r, SLAB, { b: 1 }); m.slab(0, 0, 4, w - 9, d - 9, 2.4, r - 1, SLAB2, { b: 0.8 }); m.mat(metal); for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { m.box(x * (w / 2 - 7 - r / 2), y * (d / 2 - 5), 4, 9, 2, 2.6, c.main); m.box(x * (w / 2 - 5), y * (d / 2 - 7 - r / 2), 4, 2, 9, 2.6, c.main); } };
  const door = (m, x, y, z, w, h, side, c) => m.at(x, y, z, side, () => { m.mat(metal); m.box(0, 0, 0, 2.4, w + 4, h + 2.4, HULL2, { b: 0.6 }); m.box(0.9, 0, 0, 2, w, h, INK); row(Math.max(3, h / 3 | 0), (i, k) => m.box(1.8, 0, 0.6 + k * 3, 0.8, w - 1.4, 2.1, '#5b5a63')); m.box(1.6, 0, h + 0.4, 2.2, w + 4, 1.8, c); lamp(m, 2.6, w / 2 + 2, h, 0.9); lamp(m, 2.6, -w / 2 - 2, h, 0.9); });
  const windows = (m, x, y, z, side, n, step, w, h) => m.at(x, y, z, side, () => row(n, (i) => { m.mat(plain); m.box(0, i * step, -0.7, 1, w + 1.4, h + 1.4, DARK); m.box(0.5, i * step, 0, 1, w, h, LAMP, { glow: true }); m.box(0.7, i * step, 0, 1, 0.6, h, DARK); }));
  const RIGHT = 0, LEFT = Math.PI / 2; // the two sides facing the viewer

  // ---- infantry ----
  // Poses: 0 standing, 1 and 2 are the two halves of a stride.
  K.POSES.trooper = K.POSES.breaker = K.POSES.medic = 3;
  const body = (m, c, pose, { armor = HULL2, visor = LAMP, bulk = 1 } = {}) => {
    const st = [0, 3.4, -3.4][pose];
    m.mir((s) => { const f = st * s, y = 2.6 * s * bulk; m.mat(plain); m.limb([[0, y, 7.8], [f * 0.5 + 1, y, 4.4], [f, y, 1.6]], 2, 1.6, DARK); m.box(f * 0.6 + 1.6, y, 3.4, 1.6, 2.8, 3, armor, { b: 0.5 }); m.mat(metal); m.box(f + 0.8, y, 0, 5.4, 3.4, 1.4, INK); m.box(f + 1, y, 1.4, 4.4, 3, 1.2, STEEL, { b: 0.5 }); });
    m.mat(plain); m.box(-0.2, 0, 6.8, 5, 6.8 * bulk, 2.2, INK); m.mir((s) => m.box(0.8, 3.6 * s * bulk, 6.4, 2.6, 1.6, 2.4, RUST)); m.box(2.4, 0, 7.2, 0.8, 2, 1.4, LAMP);
    m.slab(0, 0, 8.6, 6.2, 8.2 * bulk, 6, 1.6, armor, { k: 1.1, b: 1 }); m.prism([[2.6, -2.8], [4.4, -1.6], [4.4, 1.6], [2.6, 2.8]], 9.8, 4, HULL, { k: 1.05, b: 0.6 }); m.box(4.2, 0, 11.4, 0.8, 1.6, 1.4, c.main);
    m.mat({ ...plain, sp: 0.5 }); m.mir((s) => { m.ell(0, 5.7 * s * bulk, 13.6, 3.1, 2.8, 2.9, c.main); m.box(0, 6.6 * s * bulk, 11.6, 3.6, 1.6, 1.3, c.dark); });
  };
  const head = (m, c, visor, crest = true) => { m.mat({ ...plain, sp: 0.6 }); m.cyl(0, 0, 14.2, 1.8, 1.6, INK); m.ell(0.3, 0, 17.6, 3.7, 3.4, 3.5, HULL); m.box(0.9, 0, 15.4, 4.6, 4.4, 1.6, HULL2, { b: 0.5 }); m.box(3, 0, 16.6, 1.5, 4.7, 2, visor, { glow: true }); m.box(2.7, 0, 18.7, 2, 5.4, 0.8, HULL2); m.mir((s) => m.tube([0, 3 * s, 17.4], [0, 4 * s, 17.4], 1.2, DARK)); if (crest) m.box(-0.6, 0, 20.2, 5, 1.2, 1.2, c.main); };
  M.trooper = (m, c, pose) => {
    body(m, c, pose);
    m.mat(plain); m.box(-4.7, 0, 8.8, 3.4, 6.4, 6.2, DARK, { b: 0.8 }); m.box(-6.6, 0, 9.8, 0.8, 3.6, 3.6, c.main); m.mir((s) => m.tube([-5, 2 * s, 14.6], [-5, 2 * s, 16.4], 0.8, STEEL)); m.tube([-5.2, -2.6, 15], [-6, -3, 22], 0.25, INK);
    m.limb([[0, 6.4, 12.6], [2.2, 7, 10], [5, 5, 10]], 1.5, 1.2, HULL2); m.limb([[0, -6.4, 12.6], [3.4, -4.6, 9.8], [8, 1.6, 10.6]], 1.5, 1.2, HULL2);
    m.mat(metal); m.box(3.4, 4, 9.8, 8, 2.1, 2.6, INK); m.box(4, 4, 7.6, 1.8, 1.5, 2.6, DARK); m.tube([6, 4, 11.2], [14.6, 4, 11.2], 0.7, STEEL); m.tube([12.8, 4, 11.2], [15, 4, 11.2], 1.05, INK); m.box(3, 4, 12.4, 3.4, 1, 1.2, STEEL); m.box(-1.4, 4, 9.6, 3.4, 1.7, 2.1, INK); lamp(m, 5.2, 4, 13, 0.6, '#8fe0ff');
    head(m, c, LAMP);
  };
  M.breaker = (m, c, pose) => m.at(0, 0, 0, 0, () => {
    body(m, c, pose, { bulk: 1.25 });
    m.mat({ ...plain, sp: 0.5 }); m.mir((s) => { m.ell(-0.4, 7.4 * s, 14.4, 4, 3.8, 3.6, c.main); m.box(-0.4, 7.8 * s, 16.6, 4.6, 3, 1, HULL, { b: 0.4 }); });
    m.box(-5, 0, 8, 4, 8.4, 8, DARK, { b: 1 }); m.mat(metal); m.mir((s) => { m.tube([-6.2, 2.4 * s, 8], [-6.2, 2.4 * s, 17.4], 1.7, STEEL); m.ball(-6.2, 2.4 * s, 17.4, 1.7, HOT); });
    // Shoulder cannon.
    m.tube([-6, 6.6, 19.4], [4, 6.6, 19], 2.4, INK); m.tube([4, 6.6, 19], [15, 6.6, 18.4], 1.7, STEEL); m.tube([13.6, 6.6, 18.5], [16.6, 6.6, 18.3], 2.4, INK); m.tube([16.5, 6.6, 18.3], [16.9, 6.6, 18.3], 1.4, HOT, { glow: true }); for (const x of [6, 8.4, 10.8]) m.tube([x, 6.6, 18.9], [x + 1, 6.6, 18.85], 2.1, HULL2); m.box(-1, 6.6, 21.2, 6, 2.6, 1.6, HULL, { b: 0.5 });
    m.mat(plain); m.limb([[0, 8.4, 12.6], [3, 9, 11], [6, 7, 15.6]], 1.8, 1.5, HULL2); m.limb([[0, -8.4, 12.6], [3, -8.6, 9], [6, -6.6, 8.6]], 1.8, 1.6, HULL2); m.ball(6.4, -6.4, 8.6, 1.9, DARK);
    head(m, c, '#ffb45c', false); m.mat(plain); m.box(-0.4, 0, 20.4, 5.4, 3.6, 1, c.dark);
  }, 1.12);
  M.medic = (m, c, pose) => {
    const W = '#f6f3ea', G = '#7ff0b8'; body(m, c, pose, { armor: W });
    m.mat(plain); m.box(-5.2, 0, 8, 4.6, 7.4, 8, W, { b: 1 }); m.box(-7.7, 0, 11, 0.6, 4.6, 1.5, '#d8303f'); m.box(-7.7, 0, 9.5, 0.6, 1.5, 4.6, '#d8303f'); m.box(-5.2, 0, 16.2, 3, 1.4, 0.6, '#d8303f'); m.box(-5.2, 0, 16.2, 1.4, 3, 0.62, '#d8303f'); m.mat(metal); m.mir((s) => { m.tube([-5.4, 4.6 * s, 8], [-5.4, 4.6 * s, 14.4], 1.3, G, { glow: true }); m.ball(-5.4, 4.6 * s, 14.4, 1.4, STEEL); });
    m.mat(plain); m.limb([[0, 6.4, 12.6], [3, 6.8, 10], [6.4, 4.4, 11]], 1.5, 1.2, W); m.limb([[0, -6.4, 12.6], [2.6, -7, 9.4], [5, -5.4, 8.6]], 1.5, 1.2, W); m.mat(metal); m.box(7, 4, 10, 5, 2, 2.4, INK, { b: 0.4 }); m.tube([9.4, 4, 11.2], [12, 4, 11.2], 1.3, STEEL); m.ball(12.6, 4, 11.2, 1.5, G, { glow: true }); m.box(5.6, -5.4, 6, 3, 2.4, 3, W, { b: 0.4 });
    head(m, c, G, false); m.mat(plain); m.box(0, 0, 20.6, 3.2, 1.1, 0.8, '#d8303f'); m.box(0, 0, 20.6, 1.1, 3.2, 0.82, '#d8303f');
  };

  // ---- vehicles ----
  const tracks = (m, l, y, w, h, n) => m.mir((s) => {
    m.mat({ sp: 0.1, grain: 0.18 }); m.at(0, y * s, 0, 0, () => { const p = [[-l, h * 0.55], [-l * 0.82, 0], [l * 0.8, 0], [l, h * 0.55], [l * 0.86, h], [-l * 0.88, h]]; for (const e of [-w / 2, w / 2]) m.face(p.map(([x, z]) => [x, e, z]), INK); for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; m.face([[a[0], -w / 2, a[1]], [b[0], -w / 2, b[1]], [b[0], w / 2, b[1]], [a[0], w / 2, a[1]]], INK); } });
    m.mat(metal); for (let i = 0; i < n; i++) { const x = -l * 0.74 + i * l * 1.5 / (n - 1); m.tube([x, y * s, h * 0.42], [x, (y + w / 2 + 0.7) * s, h * 0.42], h * 0.34, STEEL, { cap: HULL2 }); m.tube([x, y * s, h * 0.42], [x, (y + w / 2 + 1.2) * s, h * 0.42], h * 0.13, INK); }
    for (let x = -l * 0.84; x < l * 0.84; x += 2.6) m.box(x, y * s, h - 0.2, 1.2, w + 0.6, 0.8, '#5c5b64');
  });
  M.rigger = (m, c) => {
    tracks(m, 9.4, 6.2, 4, 5.4, 4); m.mat(plain); m.slab(-0.6, 0, 3, 16, 9.4, 4.6, 2, HULL2, { b: 0.8 }); m.slab(-4, 0, 7.4, 8.6, 9.4, 4.4, 1.4, c.main, { k: 0.92, b: 1 }); vent(m, -4.4, 0, 11.6, 5, 5.6, 4);
    m.mat({ sp: 0.9, grain: 0.03 }); m.slab(3, -1.6, 7.4, 6, 6, 5.4, 1.4, GLASS, { k: 0.8, b: 0.8 }); m.mat(plain); m.box(2.6, -1.6, 12.6, 4.4, 5, 0.9, HULL, { b: 0.3 }); m.box(6.4, -1.6, 7.4, 0.8, 6.4, 1.2, HULL);
    pipe(m, [[1, 4, 8], [6, 5, 13.4], [12.5, 4, 7.6]], 1.1, '#e0a83c'); m.mat(metal); m.ball(6, 5, 13.4, 1.7, DARK); m.tube([12.5, 4, 8.4], [13.4, 4, 4.4], 1.3, INK, { r2: 0.5 }); lamp(m, 13.5, 4, 4, 0.9, '#ffe2a0'); pipe(m, [[7, -5, 4.6], [11, -4.6, 5], [13, -2.4, 3.6]], 0.9); m.box(13.2, -2, 2.6, 2.6, 1, 2, STEEL);
    m.mir((s) => lamp(m, 7.6, 3 * s, 6.2, 0.9)); lamp(m, -7.4, 3.4, 12.4, 1.1, '#ffae42');
  };
  M.dart = (m, c) => {
    m.mir((s) => { for (const x of [-8, 7.4]) { m.mat({ sp: 0.08, grain: 0.2 }); m.tube([x, 5.6 * s, 3.7], [x, 9.6 * s, 3.7], 3.7, INK, { n: 14 }); m.mat(metal); m.tube([x, 9 * s, 3.7], [x, 10 * s, 3.7], 2, HULL2); m.tube([x, 9 * s, 3.7], [x, 10.4 * s, 3.7], 0.8, c.main); pipe(m, [[x * 0.7, 3 * s, 6], [x, 6 * s, 4]], 0.8); } m.mat(plain); m.wing([[-12, 5 * s, 8], [-4.6, 5 * s, 8.6], [-4.6, 9.4 * s, 7.4], [-12, 9.4 * s, 7]], 0.8, HULL); m.wing([[3.6, 4.6 * s, 7.6], [11.6, 3.6 * s, 6.4], [11.6, 8.8 * s, 5.8], [3.6, 9.2 * s, 7.2]], 0.8, HULL); });
    m.mat(plain); m.prism([[-12, -4.6], [3, -4.8], [13.6, -2], [13.6, 2], [3, 4.8], [-12, 4.6]], 2.6, 4.6, HULL2, { b: 1.2 }); m.wing([[-11.6, -3.6, 9.6], [-1, -3.4, 10], [-1, 3.4, 10], [-11.6, 3.6, 9.6]], 2.6, c.main); m.wing([[4.4, -2.6, 8.2], [13, -1.4, 6], [13, 1.4, 6], [4.4, 2.6, 8.2]], 1.2, c.main);
    m.mat({ sp: 1, grain: 0.02 }); m.face([[4.6, -3, 7.4], [4.6, 3, 7.4], [1.6, 2.4, 11], [1.6, -2.4, 11]], GLASS); pipe(m, [[-3, -3.4, 9], [-2.4, -3, 13], [-2.4, 3, 13], [-3, 3.4, 9]], 0.6, INK);
    vent(m, -8.4, 0, 9.6, 5, 5, 4); m.mir((s) => { m.tube([-11, 2.6 * s, 7.6], [-15, 2.6 * s, 8.6], 1.2, STEEL, { cap: HOT }); lamp(m, 12.8, 2.2 * s, 5.4, 0.8); });
    m.mat(metal); m.cyl(-1.4, 0, 11, 1.4, 3, DARK); m.box(0.4, 0, 13.4, 6, 2.6, 2.6, DARK, { b: 0.6 }); for (const y of [-0.8, 0.8]) m.tube([3, y, 14.8], [12, y, 14.8], 0.55, STEEL); m.box(-0.6, 2.2, 13, 2.8, 2, 2.4, RUST);
  };
  // Poses: 0 driving to 3 fully anchored.
  K.POSES.bastion = 4;
  M.bastion = (m, c, pose) => {
    tracks(m, 18, 11, 7.4, 8.6, 6); m.mat({ ...plates, plate: 7 });
    m.mir((s) => { m.box(-1, 12 * s, 8.8, 28, 7, 1.5, HULL2, { b: 0.4 }); m.box(-9, 14.4 * s, 10.2, 9, 3, 3, HULL, { b: 0.6 }); m.box(7, 15.2 * s, 5.2, 11, 1, 4, HULL, { b: 0.4 }); m.box(-7, 15.2 * s, 5.2, 13, 1, 4, c.main, { b: 0.4 }); });
    m.prism([[-17, -8], [12, -8], [18, -5], [18, 5], [12, 8], [-17, 8]], 3, 8, HULL2, { k: 0.96, b: 1.4 }); m.face([[11, -7.4, 11.8], [18.6, -5, 5.4], [18.6, 5, 5.4], [11, 7.4, 11.8]], HULL); m.box(14.6, 0, 8, 2, 6, 1, c.main);
    vent(m, -12, 0, 10.8, 7, 11, 6); m.mir((s) => { m.mat(metal); m.box(16.6, 6 * s, 7, 2, 2.6, 2.2, DARK); lamp(m, 17.8, 6 * s, 8.1, 1); m.tube([-16, 5 * s, 6.6], [-20, 5 * s, 8.4], 1.5, RUST, { cap: INK }); }); pipe(m, [[8, -9, 11], [2, -9, 11.6], [-4, -9, 11]], 0.5, RUST);
    if (pose) for (const a of [0.7, 2.44, 3.84, 5.58]) { const l = 13 + 4.6 * pose, x = Math.cos(a), y = Math.sin(a); m.mat(metal); m.tube([x * 9, y * 9, 8.6], [x * l, y * l, 7 - pose], 2.1, '#e0a83c'); m.tube([x * l, y * l, 8.4 - pose], [x * l, y * l, 1], 1.7, STEEL); m.cyl(x * l, y * l, 0, 3.8, 1.6, INK); m.cyl(x * l, y * l, 1.6, 2.4, 1, HULL2); }
  };
  M['bastion:top'] = (m, c) => {
    m.mat(metal); m.cyl(-2, 0, 11, 8.4, 1.8, INK); m.mat({ ...plain, sp: 0.4 }); m.prism([[-12, -5], [-8, -8.4], [3, -8.4], [8.6, -4], [8.6, 4], [3, 8.4], [-8, 8.4], [-12, 5]], 12.6, 6.8, c.main, { k: 0.84, b: 1.3 });
    m.mir((s) => { m.wing([[-6, 8.6 * s, 17.6], [4, 7.8 * s, 17.6], [6, 9 * s, 13.4], [-7, 9.6 * s, 13.4]], 1, HULL); for (const x of [-9.4, -7.4]) m.tube([x, 7.4 * s, 17], [x + 1.6, 9.6 * s, 19], 0.8, STEEL); });
    m.box(-3.6, 0, 19, 8, 7.4, 1.2, HULL, { b: 0.5 }); m.mat(metal); m.cyl(-4.4, 2, 20, 2.1, 1.3, DARK); m.cyl(-4.4, 2, 21.3, 1.7, 0.5, STEEL); m.box(2, -3.4, 19, 2.8, 2.4, 2, DARK); m.box(3.2, -3.4, 19.4, 0.8, 1.7, 1.3, GLASS, { glow: true });
    m.box(8.4, 0, 13.4, 5, 6, 4.6, HULL2, { b: 0.8 }); m.tube([9, 0, 15.8], [23, 0, 15.8], 1.7, STEEL); m.tube([11.6, 0, 15.8], [16, 0, 15.8], 2.4, HULL2); m.tube([18, 0, 15.8], [19.4, 0, 15.8], 2.1, c.dark); m.tube([22, 0, 15.8], [26.4, 0, 15.8], 2.6, INK); for (const x of [23, 24.8]) m.box(x, 0, 14.6, 0.8, 5.8, 2.4, STEEL);
    m.box(-12.4, 0, 13.4, 3.4, 9, 4, DARK, { b: 0.6 }); m.tube([-9, -5.4, 18], [-10.8, -5.6, 31], 0.3, INK);
  };
  M.hauler = (m, c) => { // a tracked truck with a covered bed
    tracks(m, 16, 8.4, 5, 6, 6); m.mat(plates); m.box(-2, 0, 4.4, 34, 13, 3, HULL2, { b: 0.8 }); m.mat(plain); m.box(11.6, 0, 7.4, 9, 12.6, 9, c.main, { b: 1.4 }); m.box(15.8, 0, 11, 1.2, 10, 3.6, GLASS, { glow: true }); m.mir((s) => lamp(m, 16.4, 4.6 * s, 8.6, 1));
    m.mat({ ...plain, sp: 0.1 }); m.box(-6.6, 0, 7.4, 24, 13.4, 7, '#a8946a', { b: 0.8 }); m.at(0, 0, 0, 0, () => m.tube([-18.4, 0, 14.2], [5.2, 0, 14.2], 6.4, '#bda87a', { cap: '#8e7b55' })); for (const x of [-15, -6.6, 2]) m.box(x, 0, 7.4, 1.2, 14, 8.6, '#8e7b55'); m.box(-6.6, 0, 20, 10, 3, 0.6, c.main);
  };
  M.scorcher = (m, c) => {
    tracks(m, 13, 8, 6, 7, 5); m.mat({ ...plates, plate: 6 }); m.prism([[-12, -6], [8, -6.4], [13, -3.6], [13, 3.6], [8, 6.4], [-12, 6]], 3.4, 7, HULL2, { k: 0.94, b: 1.2 }); m.face([[8, -5.6, 10.6], [13.4, -3.4, 5.6], [13.4, 3.4, 5.6], [8, 5.6, 10.6]], HULL);
    m.mir((s) => { m.mat(plain); m.box(0, 8.6 * s, 7.2, 21, 5, 1.2, c.main, { b: 0.4 }); m.mat(metal); m.tube([-11, 4 * s, 13], [-1, 4 * s, 13], 3.4, RUST, { cap: STEEL }); for (const x of [-9, -3.4]) m.tube([x, 4 * s, 13], [x + 1.2, 4 * s, 13], 3.7, INK); m.ball(-11, 4 * s, 13, 3.2, HULL2); lamp(m, 13.2, 3 * s, 8, 0.9); });
    m.mat({ ...plain, sp: 0.4 }); m.prism([[-1, -4.6], [6, -4], [8, 0], [6, 4], [-1, 4.6]], 10.2, 6, c.main, { k: 0.84, b: 1 }); m.box(6.4, 0, 13, 1.2, 4, 1.4, GLASS, { glow: true });
    m.mir((s) => { pipe(m, [[-1, 5 * s, 13], [5, 6.6 * s, 11], [9, 5 * s, 10]], 0.7, INK); m.mat(metal); m.tube([7, 4.6 * s, 10], [17, 4.6 * s, 9.6], 1.4, STEEL); m.tube([15.6, 4.6 * s, 9.6], [20, 4.6 * s, 9.5], 1.8, INK, { r2: 2.8, cap: HOT }); m.tube([19.8, 4.6 * s, 9.5], [20.4, 4.6 * s, 9.5], 1.9, LAMP, { glow: true }); });
  };
  // ---- aircraft ----
  M.kestrel = (m, c) => {
    m.mat({ ...plain, sp: 0.5 }); m.mir((s) => {
      m.wing([[4, 3 * s, 5], [-5, 18 * s, 3.4], [-12, 18 * s, 3.2], [-9, 3 * s, 4.6]], 1.2, HULL2, DARK); m.wing([[-5.6, 13.2 * s, 4.2], [-6.8, 18.2 * s, 3.7], [-12.4, 18.2 * s, 3.5], [-11, 13.2 * s, 4]], 1.5, c.main); m.box(-9, 18.6 * s, 2, 9, 1, 3, HULL, { b: 0.4 });
      m.wing([[-9, 2.4 * s, 7], [-14, 5.6 * s, 12.6], [-17, 5.6 * s, 12.6], [-14, 2.4 * s, 7]], 0.8, c.main); m.mat(metal); m.tube([-4, 4.6 * s, 4.4], [-14, 4.6 * s, 4.8], 2.4, DARK, { r2: 2 }); m.tube([-13.8, 4.6 * s, 4.8], [-14.6, 4.6 * s, 4.8], 1.5, '#8fd8ff', { glow: true }); m.tube([-3.6, 4.6 * s, 4.4], [-1.6, 4.6 * s, 4.4], 2.5, HULL2, { r2: 1.9, cap: INK }); m.tube([1, 9 * s, 2.6], [8, 9 * s, 2.6], 0.7, INK); m.tube([-6, 10.6 * s, 2.2], [1, 10.6 * s, 2.2], 1.1, HULL); m.cone([1, 10.6 * s, 2.2], [3.6, 10.6 * s, 2.2], 1.1, HOT); m.mat({ ...plain, sp: 0.5 });
    });
    m.prism([[-13, -3], [3, -3.6], [10, -2.6], [10, 2.6], [3, 3.6], [-13, 3]], 2.4, 5, HULL, { k: 0.8, b: 1.4 }); m.cone([9.4, 0, 4.4], [19, 0, 3.6], 2.8, HULL); m.wing([[-12, -1.6, 7.9], [1, -1.9, 7.9], [3, 0, 7.8], [1, 1.9, 7.9], [-12, 1.6, 7.9]], 0.8, c.main); m.mat({ sp: 1, grain: 0.02 }); m.ell(6, 0, 7, 4.4, 1.9, 2, GLASS);
  };
  M.tug = (m, c) => { // two lifting fans, a glass nose and a pair of repair arms
    const G = '#7ff0b8'; m.mat({ ...plain, sp: 0.4 }); m.prism([[-11, -4], [5, -4.6], [10, -2.6], [10, 2.6], [5, 4.6], [-11, 4]], 3, 6.4, '#f6f3ea', { k: 0.86, b: 1.4 }); m.mat({ sp: 1, grain: 0.02 }); m.ell(7.6, 0, 6.8, 4, 3, 2.8, GLASS); m.mat(plain); m.slab(-4.4, 0, 9, 9, 5.4, 1.8, 1, c.main, { b: 0.6 }); m.box(-4.4, 0, 10.8, 4.4, 1.4, 0.5, G, { glow: true }); m.box(-4.4, 0, 10.8, 1.4, 4.4, 0.52, G, { glow: true });
    m.mir((s) => { m.mat(metal); m.tube([-2, 4 * s, 6], [-2, 8 * s, 6.6], 1.3, DARK); m.at(-2, 13 * s, 5, 0, () => { m.mat(plain); m.arc(0, 0, 0, 5, 0, Math.PI * 2, 1.6, 3.2, c.main, { b: 0.6 }); m.mat(metal); m.cyl(0, 0, 0.6, 1.4, 2.4, STEEL); m.ring(4, () => m.wing([[1, -0.8, 1.6], [5, -1.2, 2.2], [5, 1.2, 1.4], [1, 0.8, 1.2]], 0.3, '#c9c4b8', DARK), 0.4); });
      pipe(m, [[5, 3 * s, 3], [10, 6 * s, 1.6], [14.6, 3.4 * s, 0.4]], 0.9, '#e0a83c'); m.mat(metal); m.ball(10, 6 * s, 1.6, 1.4, DARK); m.ball(15, 3.2 * s, 0.2, 1.1, G, { glow: true }); m.mat(plain); m.wing([[-9, 1.6 * s, 8], [-13, 4.6 * s, 11.6], [-15.6, 4.6 * s, 11.6], [-13, 1.6 * s, 8]], 0.7, HULL); });
  };
  M.warden = (m, c) => {
    m.mat(plates); m.mir((s) => {
      m.wing([[11, 6 * s, 9], [3, 18 * s, 7], [-15, 18 * s, 7], [-19, 7 * s, 9]], 3.4, HULL2, DARK); m.wing([[1, 9 * s, 9.4], [-3, 15 * s, 8.4], [-14, 15 * s, 8.4], [-15, 9 * s, 9.4]], 0.8, c.main);
      m.slab(-6, 18 * s, 2.6, 21, 6.4, 7, 2, HULL, { b: 1.4 }); m.mat(metal); m.box(-6, 18 * s, 9.4, 13, 3.4, 1, DARK); for (const y of [16.8, 19.2]) m.tube([4, y * s, 5.6], [12.6, y * s, 5.6], 0.9, STEEL); m.tube([4, 18 * s, 5.6], [6, 18 * s, 5.6], 2.3, INK);
      m.tube([-16, 5.4 * s, 6.6], [-26, 5.4 * s, 7], 3.6, DARK, { r2: 3 }); m.tube([-25.8, 5.4 * s, 7], [-26.8, 5.4 * s, 7], 2.3, '#8fd8ff', { glow: true }); m.tube([-17.6, 18 * s, 6], [-20, 18 * s, 6], 2, DARK); lamp(m, -6, 21.6 * s, 6, 1, s > 0 ? '#ff6a5a' : '#7ff0b8'); m.mat(plates);
    });
    m.prism([[-22, -5], [-15, -9], [16, -7.6], [28, -2], [28, 2], [16, 7.6], [-15, 9], [-22, 5]], 2.6, 9, HULL, { k: 0.86, b: 2.2 }); m.prism([[-14, -5], [5, -4.4], [9, 0], [5, 4.4], [-14, 5]], 11, 3.4, c.main, { k: 0.88, b: 0.8 });
    m.mat(plain); m.slab(-7, 0, 14, 8, 7, 5, 1.8, HULL, { k: 0.86, b: 1 }); m.box(-3.4, 0, 15.4, 1, 5, 2, GLASS, { glow: true }); mast(m, -9.4, 0, 18.6, 7); m.mat(metal); m.tube([-10, -2.6, 19], [-8, -2.4, 20.6], 2.2, HULL2, { r2: 0.8 });
    m.cyl(12, 0, 11, 4.2, 2.4, DARK); m.box(13, 0, 12.6, 6, 5, 3, c.dark, { b: 0.8 }); for (const y of [-1.4, 1.4]) m.tube([15, y, 14], [25, y, 14], 1, STEEL); m.mir((s) => { for (const x of [-8, -2, 4]) m.box(x, 8.4 * s, 7.4, 2.6, 0.8, 1.4, LAMP, { glow: true }); });
  };

  // ---- buildings, centred on their footprint ----
  M.core = (m, c) => { // 128 by 96
    pad(m, 128, 96, c, 16); m.mat(plates);
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { // corner towers
      m.slab(x * 45, y * 30, 6, 25, 23, 8, 6, HULL2, { b: 1.5 }); m.slab(x * 45, y * 30, 14, 21, 19, 17, 5, HULL, { k: 0.9, b: 2 }); m.mat(plain); m.slab(x * 45, y * 30, 31, 15, 13.6, 3.6, 3.6, c.main, { k: 0.92, b: 1.2 }); m.mat(metal); m.cyl(x * 45, y * 30, 34.6, 3.4, 1.4, DARK); lamp(m, x * 45, y * 30, 36.4, 1.4, '#ffae42');
      if (x > 0) windows(m, 54.6, y * 30, 20, RIGHT, 2, 6, 3.6, 5); if (y > 0) windows(m, x * 45, 39.4, 20, LEFT, 2, 6, 3.6, 5); m.mat(plates);
    }
    pipe(m, [[-32, 40, 9], [-22, 40, 9], [-22, 32, 14]], 2, RUST); pipe(m, [[50, 14, 9], [50, 0, 9], [42, 0, 9]], 2); pipe(m, [[50, 10, 13], [50, -14, 13]], 1.4, RUST);
    m.mat(plates); m.slab(0, 0, 6, 80, 64, 12, 10, HULL2, { b: 1.5 }); m.slab(0, 0, 18, 74, 58, 13, 10, HULL, { k: 0.92, b: 3 });
    door(m, 0, 32, 6.4, 24, 14, LEFT, c.main); m.mat(stone); m.face([[-12, 34, 8], [12, 34, 8], [14, 45, 6.6], [-14, 45, 6.6]], '#6d675f'); row(5, (i) => m.box(i * 5, 41.6, 6.6, 2.4, 6, 0.4, LAMP));
    windows(m, 36, 0, 21, RIGHT, 4, 10, 6.4, 4.6); m.mat(plain); m.box(35.4, 0, 28, 2.4, 44, 2.6, c.main); windows(m, -22, 28, 21, LEFT, 1, 9, 6, 4.4); windows(m, 22, 28, 21, LEFT, 1, 9, 6, 4.4);
    m.mat(plates); m.cyl(0, 0, 31, 27, 5, HULL2); m.mat({ ...plain, sp: 0.4 }); m.cyl(0, 0, 36, 24.6, 7, c.main, { r2: 23 }); m.mat(plates); m.cyl(0, 0, 43, 20, 3, HULL, { r2: 18 });
    m.ring(8, (i) => { m.mat(plain); m.box(24.4, 0, 33, 4.4, 4.4, 10.6, HULL, { b: 1.2 }); lamp(m, 26.8, 0, 40, 0.9); }, 0.4);
    m.mat({ sp: 1.2, grain: 0.02 }); m.ball(0, 0, 45, 15.4, GLASS, { sz: 0.76 }); m.mat(metal); m.ring(6, () => m.limb([[15.6, 0, 45], [13.6, 0, 50.6], [8.6, 0, 55], [0, 0, 57]], 0.7, 0.6, HULL2)); m.cyl(0, 0, 56, 2.6, 2, DARK); lamp(m, 0, 0, 59, 1.6);
    mast(m, -29, -20, 31, 32); m.mat(plain); m.tube([-28, -18, 48], [-24.6, -14.6, 50.4], 6, HULL, { r2: 2, cap: HULL2 }); m.tube([-26, -16.4, 49.4], [-21, -11.4, 53], 0.5, INK); vent(m, 27, -18, 31, 12, 10, 5); crate(m, -56, 6, 6.4, 7, 8, 6, RUST); crate(m, -55, -4, 6.4, 6, 6, 5, c.dark);
  };
  M.depot = (m, c) => { // 64 by 64
    pad(m, 64, 64, c, 7); m.mat({ ...plates, plate: 5 });
    for (const [x, y, h, k] of [[-14, -14, 21, HULL], [14, -14, 26, HULL], [-14, 14, 16, HULL]]) { m.box(x, y, 6.4, 24, 23, h, k, { b: 1.4 }); m.mat(plain); m.box(x, y, h + 6, 16, 23.4, 1.2, c.main); m.box(x, y + 11.6, 9, 14, 0.8, h - 6, DARK); row(4, (i, j) => m.box(x, y + 12, 10 + j * (h - 8) / 4, 13, 0.7, 1, STEEL)); m.box(x + 12, y, 9, 0.8, 13, h * 0.4, c.main); m.mat({ ...plates, plate: 5 }); }
    vent(m, 14, -14, 33.4, 11, 13, 5); m.mat(metal); m.tube([-14, -14, 27], [-14, -14, 33], 3.4, HULL2, { cap: INK }); lamp(m, -14, 14, 25, 1.6, '#ffae42'); m.box(-14, 14, 23, 3, 3, 1.4, DARK);
    crate(m, 8, 9, 6.4, 9, 9, 8, RUST); crate(m, 19, 8, 6.4, 9, 9, 7, c.dark); crate(m, 9, 8.6, 14.4, 7, 7, 6, HULL2); crate(m, 14, 20, 6.4, 11, 8, 7, '#6f7c5a'); m.mat(metal); for (const [x, y] of [[23, 18], [24, 24], [4, 23]]) { m.cyl(x, y, 6.4, 2.6, 6, c.main); m.cyl(x, y, 9, 2.8, 0.8, INK); }
  };
  M.extractor = (m, c) => { // 64 by 64
    pad(m, 64, 64, c, 12); m.mat(metal); m.cyl(0, 0, 6, 22, 5, DARK); m.cyl(0, 0, 11, 19, 3, HULL2);
    m.mat({ sp: 0.6, em: 0.55, grain: 0.1 }); m.cyl(0, 0, 14, 11, 13, '#d25fc2', { r2: 10 }); m.mat(metal); m.ring(8, () => m.box(11.4, 0, 13, 2, 2.6, 15, HULL2)); m.mat(plain); m.cyl(0, 0, 27, 13.6, 4, c.main, { r2: 12 }); m.cyl(0, 0, 31, 9, 3, HULL, { r2: 6 }); m.mat(metal); m.cyl(0, 0, 34, 3.6, 7, STEEL, { cap: INK }); lamp(m, 0, 5, 33, 1.2, '#ffae42');
    for (const a of [Math.PI / 4, 3 * Math.PI / 4, -Math.PI / 4, -3 * Math.PI / 4]) m.at(0, 0, 0, a, () => { pipe(m, [[9, 0, 29], [21, 0, 27], [27, 0, 18], [27, 0, 6]], 2.6, HULL2); m.mat(metal); m.cyl(27, 0, 5, 5, 6, c.main, { r2: 4.4 }); m.tube([20, 0, 27.4], [22.4, 0, 26.8], 3.4, INK); m.tube([27, 0, 15], [27, 0, 17], 3.3, INK); });
    m.mat(plain); m.box(0, 25, 6.4, 16, 7, 9, HULL, { b: 1 }); windows(m, 0, 28.4, 9, LEFT, 2, 7, 4.6, 3.6); m.mat(metal); m.cyl(26, 0, 6.4, 3.4, 11, HULL2, { r2: 3.2 }); m.ball(26, 0, 17.4, 3.3, HULL, { sz: 0.6 });
  };
  M.barracks = (m, c) => { // 96 by 96
    pad(m, 96, 96, c); const e = 28, r = 41, x = 44, y0 = -43, y1 = 5;
    m.mat(plates); m.box(0, -19, 6, 84, 44, 6, HULL2); m.box(0, -19, 12, 82, 42, 17, HULL); m.face([[41, 2, e], [41, -40, e], [41, -19, r - 1]], HULL); m.face([[-41, 2, e], [-41, -40, e], [-41, -19, r - 1]], HULL);
    m.mat({ ...plain, plate: 6, sp: 0.35 }); m.wing([[-x, y1, e], [x, y1, e], [x, -19, r], [-x, -19, r]], 1.6, c.main, c.dark); m.wing([[-x, y0, e], [x, y0, e], [x, -19, r], [-x, -19, r]], 1.6, c.main, c.dark);
    m.mat(plain); m.box(0, -19, r - 1, 90, 5, 2.8, HULL2, { b: 0.8 }); for (const i of [-29, 0, 29]) m.wing([[i - 3, y1 + 0.4, e + 0.8], [i + 3, y1 + 0.4, e + 0.8], [i + 3, -19, r + 0.8], [i - 3, -19, r + 0.8]], 1, HULL, HULL2); for (const [i, j] of [[-15, -7], [15, -7]]) { m.box(i, j, 33, 10, 9, 5, HULL2, { b: 0.8 }); vent(m, i, j, 38, 7, 7, 4); }
    m.mat(metal); m.cyl(34, -28, 34, 3.4, 15, STEEL, { cap: INK }); m.cyl(34, -28, 45, 4, 2, INK);
    windows(m, 41.4, -19, 16, RIGHT, 3, 11, 7, 6); m.mat(plain); m.box(41.8, -19, 25, 2, 38, 2.2, c.main); door(m, 0, 3, 6.6, 27, 15, LEFT, c.main); windows(m, -28, 2.4, 15, LEFT, 1, 1, 12, 6); windows(m, 28, 2.4, 15, LEFT, 1, 1, 12, 6);
    // Drill yard in front.
    m.mat(stone); m.box(0, 26, 6.2, 54, 33, 0.7, '#57535a'); m.mat(plain); m.face([[-7, 22, 7.2], [7, 22, 7.2], [0, 34, 7.2]], LAMP); for (const i of [-22, 22]) { m.box(i, 26, 6.9, 2, 29, 0.4, LAMP); for (const j of [13, 39]) { m.box(i, j, 6.9, 3, 3, 4, DARK); lamp(m, i, j, 11.6, 1.2); } }
    m.mat(plates); m.box(-35, 26, 6, 12, 34, 9, c.dark, { b: 1.2 }); m.mat(plain); row(4, (i) => m.box(-35, 26 + i * 8, 15, 8, 5, 1.4, HULL2, { b: 0.4 })); m.mat(plates); m.box(35, 27, 6, 15, 28, 13, HULL2, { b: 1.4 }); windows(m, 42.6, 27, 10, RIGHT, 2, 10, 6, 5); vent(m, 35, 20, 19, 9, 9, 5); m.mat(metal); m.cyl(35, 34, 19, 4.6, 3, HULL); m.cyl(35, 34, 22, 3.6, 0.8, INK); crate(m, -20, 9.6, 6.6, 6, 5, 5, RUST);
    m.tube([-37, -36, 30], [-37, -36, 60], 0.9, STEEL); m.mat(plain); m.wing([[-37, -36, 59], [-37, -36, 49], [-23, -35, 50.6], [-22, -37, 57.4]], 0.3, c.main);
  };
  M.turret = (m, c) => { m.mat(stone); m.cyl(0, 0, 0, 14.4, 4, SLAB, { n: 8 }); m.mat(plates); m.cyl(0, 0, 4, 11.6, 8, HULL2, { r2: 8.6, n: 8 }); m.mat(metal); m.ring(4, () => { m.box(11.6, 0, 1, 5, 5, 6, DARK, { b: 1 }); m.box(13, 0, 7, 2, 3, 0.8, c.main); }, Math.PI / 4); m.cyl(0, 0, 12, 7, 2, INK); windows(m, 9.6, 0, 6, RIGHT, 1, 1, 4, 2.4); };
  M['turret:top'] = (m, c) => { m.mat({ ...plain, sp: 0.4 }); m.prism([[-8, -5], [-3, -7.4], [5, -6], [7, 0], [5, 6], [-3, 7.4], [-8, 5]], 14, 7.4, c.main, { k: 0.82, b: 1.2 }); m.box(-1, 0, 21, 6, 6, 1.4, HULL, { b: 0.5 }); m.mat(metal); m.mir((s) => { m.box(4, 4.4 * s, 15.4, 6, 3, 3.6, DARK, { b: 0.5 }); m.tube([6, 4.4 * s, 17.4], [17, 4.4 * s, 17.4], 1.1, STEEL); m.tube([15, 4.4 * s, 17.4], [18, 4.4 * s, 17.4], 1.7, INK); m.box(-6, 5.6 * s, 14.4, 5, 3, 5, RUST, { b: 0.5 }); }); m.box(6, 0, 18, 1.4, 2.4, 1.6, '#ff6a5a', { glow: true }); m.tube([-4, 0, 22], [-4, 0, 27], 0.4, INK); m.tube([-5, 0, 26], [-2.6, 0, 27.4], 2.4, HULL2, { r2: 0.8 }); };
  M.howitzer = (m, c) => { // 64 by 64: a sandbagged pit with shells stacked by it
    m.mat(stone); m.cyl(0, 0, 0, 30, 4, SLAB, { n: 12 }); m.cyl(0, 0, 4, 21, 1, '#57535a', { n: 16 }); m.ring(14, (i) => { if (i === 3) return; m.mat({ sp: 0.04, grain: 0.22, size: 1.6 }); m.ell(26, 0, 6, 3.6, 6, 2.8, i % 2 ? '#b3a17c' : '#9f8d69'); m.at(25.6, 0, 0, 0, () => m.ell(0, 3, 10, 3.2, 5.4, 2.4, i % 2 ? '#a5936e' : '#bba985')); }, 0.1);
    m.mat(metal); m.cyl(0, 0, 5, 13, 3, DARK, { n: 16 }); m.cyl(0, 0, 8, 10, 2, HULL2, { n: 16 }); m.at(0, 0, 0, 1.45, () => { for (const y of [-4, 0, 4]) { m.tube([19, y, 6], [19, y, 11], 1.5, '#e0a83c'); m.cone([19, y, 11], [19, y, 14], 1.5, HOT); } }); m.mat(plain); m.box(-17, 17, 4, 9, 9, 8, c.main, { b: 0.8 }); mast(m, -17, 17, 12, 16);
  };
  M['howitzer:top'] = (m, c) => {
    m.mat(metal); m.cyl(0, 0, 10, 8.4, 2.4, INK); m.mat({ ...plain, sp: 0.4 }); m.mir((s) => m.prism([[-9, 5 * s], [5, 5 * s], [3, 8 * s], [-7, 8 * s]], 12, 11, c.main, { k: 0.86, b: 1.2 })); m.box(-9, 0, 12, 6, 12, 7, HULL2, { b: 1.2 });
    m.mat(metal); m.tube([-8, 0, 15], [3, 0, 21], 4.6, DARK); m.tube([3, 0, 21], [21, 0, 31], 3, STEEL); m.tube([5, 0, 22.2], [11, 0, 25.5], 3.9, HULL); m.tube([12.6, 0, 26.4], [14.2, 0, 27.3], 3.6, c.main); m.tube([19.4, 0, 30.1], [24, 0, 32.6], 4, INK); m.mir((s) => m.tube([-2, 3.2 * s, 15.4], [9, 2.6 * s, 22], 1, '#e0a83c')); m.box(-2, 8.6, 21, 3, 2, 3, DARK); lamp(m, -0.4, 8.6, 22.6, 0.9, '#ff6a5a');
  };
  M.station = (m, c) => { // 96 by 64: a service bay with a lift, spare parts and a repair crane
    const G = '#7ff0b8'; pad(m, 96, 64, c); m.mat(plates); m.box(-24, -12, 6, 36, 30, 20, HULL, { b: 1.6 }); m.box(-24, -12, 6, 38, 32, 6, HULL2); m.mat({ ...plain, plate: 6 }); m.wing([[-43, 4, 26], [-5, 4, 26], [-5, -12, 33], [-43, -12, 33]], 1.4, c.main, c.dark); m.wing([[-43, -28, 26], [-5, -28, 26], [-5, -12, 33], [-43, -12, 33]], 1.4, c.main, c.dark); m.face([[-6, 3, 26], [-6, -27, 26], [-6, -12, 32]], HULL);
    door(m, -24, 3, 6.6, 20, 13, LEFT, c.main); windows(m, -5.6, -12, 14, RIGHT, 2, 9, 6, 5); m.mat(plain); m.at(-34, -3, 29, 0, () => { m.box(0, 0, 0, 9, 2.6, 1.2, G, { glow: true }); m.box(0, 0, 0, 2.6, 9, 1.22, G, { glow: true }); });
    m.mat(stone); m.cyl(20, 2, 6, 23, 1.6, '#4f4c54', { n: 20 }); m.mat(plain); m.arc(20, 2, 7.6, 19, 0, 6.283, 1.6, 0.5, LAMP); m.mat(metal); m.cyl(20, 2, 7.6, 11, 3, DARK, { n: 16 }); m.at(20, 2, 10.6, 0.5, () => M.dart(m, c), 0.86);
    m.mat(metal); m.box(37, -21, 6, 8, 8, 5, DARK, { b: 0.8 }); m.tube([37, -21, 11], [37, -21, 40], 2.4, '#e0a83c'); m.tube([37, -21, 39], [18, -1, 43], 1.9, '#e0a83c'); m.tube([18, -1, 43], [18, -1, 27], 0.5, INK); m.box(18, -1, 24, 4, 4, 3, INK); m.ball(37, -21, 40, 3, DARK); lamp(m, 18, -1, 23.4, 1.3, G); m.mir((s) => lamp(m, 20 + 21 * s, 22, 8, 1.3, G));
    crate(m, -38, 18, 6.4, 8, 8, 7, RUST); crate(m, -29, 20, 6.4, 7, 7, 6, c.dark); crate(m, -37, 17.6, 13.4, 6, 6, 5, HULL2); m.mat(metal); for (const j of [0, 1, 2]) m.cyl(-14 + j * 1.2, 20, 6.4 + j * 2.4, 4.6, 2.2, INK, { cap: STEEL });
  };
  M.forge = (m, c) => { // 96 by 64
    pad(m, 96, 64, c); m.mat(plates); m.box(-20, -2, 6, 44, 46, 20, HULL2, { b: 1.6 }); m.box(-20, -4, 26, 36, 36, 6, HULL, { b: 1.4 }); m.mat({ ...plain, plate: 6 }); m.wing([[-40, 16, 32], [0, 16, 32], [-4, -4, 40], [-36, -4, 40]], 1, c.main); m.wing([[-40, -24, 32], [0, -24, 32], [-4, -4, 40], [-36, -4, 40]], 1, c.main); m.wing([[0, 16, 32], [0, -24, 32], [-4, -4, 40]], 1, c.dark);
    // The furnace mouth.
    m.mat(metal); m.box(-20, 21.4, 6, 26, 3, 19, DARK, { b: 1 }); m.box(-20, 22.6, 8, 19, 1.6, 13, '#ff6f2a', { glow: true }); m.box(-20, 23, 8, 12, 1.6, 8, '#ffd27a', { glow: true }); row(5, (i) => m.box(-20 + i * 4.6, 24, 7, 1.2, 1, 15, INK)); m.mat(stone); m.box(-20, 26, 6, 24, 5, 1.6, '#6d675f');
    m.mat(metal); for (const [a, b, h] of [[-32, -14, 28], [-22, -16, 22]]) { m.cyl(a, b, 34, 4.6, h - 6, STEEL, { r2: 3.8, cap: INK }); m.cyl(a, b, 28 + h - 8, 4.6, 2.4, c.main); m.cyl(a, b, 26 + h, 4.6, 2, INK); }
    // Smelter and cooling tank.
    m.cyl(22, -8, 6, 17, 6, DARK); m.mat(plates); m.cyl(22, -8, 12, 15, 14, HULL, { r2: 13.6 }); m.mat(plain); m.cyl(22, -8, 26, 14.4, 3, c.main); m.mat(metal); m.cyl(22, -8, 29, 10.6, 2, DARK, { cap: '#ff8f3a' }); m.cyl(22, -8, 30.4, 8, 0.8, '#ffc26a', { glow: true }); m.at(22, -8, 0, 0, () => m.ring(8, () => m.box(14.8, 0, 11, 1.6, 2, 15, HULL2)));
    pipe(m, [[22, -8, 33], [6, -8, 40], [-6, -8, 36]], 2.4, HULL2); pipe(m, [[36, -8, 14], [42, 0, 14], [42, 14, 8]], 2, RUST); m.mat(plates); m.box(24, 18, 6, 32, 14, 9, HULL2, { b: 1.2 }); windows(m, 24, 25, 8.6, LEFT, 3, 9, 6, 3.6); vent(m, 18, 17, 15, 12, 9, 5); m.mat(metal); for (const j of [0, 1, 2]) m.box(33, 14 + j * 3.6, 15, 9, 2.6, 2 + j * 0.8, j === 1 ? HOT : STEEL);
  };
  M.factory = (m, c) => { // 96 by 96
    pad(m, 96, 96, c); m.mat(plates); m.box(-6, -24, 6, 76, 34, 26, HULL, { b: 1.6 }); m.box(-6, -24, 6, 78, 36, 7, HULL2);
    // Saw-tooth roof.
    for (const i of [-32, -13, 6]) { m.mat({ ...plain, plate: 6, sp: 0.35 }); m.wing([[i - 9.4, -7, 32], [i + 9.4, -7, 43], [i + 9.4, -41, 43], [i - 9.4, -41, 32]], 1.4, c.main, c.dark); m.mat(plain); m.face([[i + 9.4, -7, 43], [i + 9.4, -41, 43], [i + 9.4, -41, 32], [i + 9.4, -7, 32]], HULL2); row(4, (j) => m.box(i + 9.6, -24 + j * 8, 34, 0.8, 5.6, 6.4, LAMP, { glow: true })); m.face([[i - 9.4, -7, 32], [i + 9.4, -7, 43], [i + 9.4, -7, 32]], HULL); }
    door(m, -14, -6, 6.6, 34, 19, LEFT, c.main); windows(m, 32.4, -24, 17, RIGHT, 3, 9, 6, 5); m.mat(metal); for (const j of [-36, -26, -16]) { m.cyl(38, j, 6, 3.8, 34, STEEL, { r2: 3.2, cap: INK }); m.cyl(38, j, 34, 4, 3, c.main); m.cyl(38, j, 12, 4.2, 2, INK); }
    // Assembly bay with a gantry crane and a half-built tank.
    m.mat(stone); m.box(-10, 22, 6.2, 60, 42, 0.8, '#4f4c54'); m.mat(plain); row(7, (i) => { for (const j of [2.6, 41.4]) m.box(-10 + i * 8.4, j, 7, 5, 2.2, 0.4, i % 1 === 0 && Math.abs(i) % 2 ? INK : LAMP); });
    m.mat(metal); for (const i of [-38, 18]) { for (const j of [6, 38]) m.box(i, j, 6.8, 4, 4, 27, '#e0a83c', { b: 0.6 }); m.box(i, 22, 33, 4.6, 40, 4, '#e0a83c', { b: 0.6 }); } m.box(-10, 25, 37, 62, 5, 4, '#e0a83c', { b: 0.6 }); m.box(-10, 25, 41, 9, 8, 4, DARK, { b: 0.8 }); m.tube([-10, 25, 37], [-10, 25, 22], 0.5, INK); m.box(-10, 25, 19, 5, 5, 3, INK);
    m.at(-10, 25, 7, 0, () => { tracks(m, 15, 9, 6, 7, 5); m.mat(plain); m.box(0, 0, 3, 26, 13, 6, HULL2, { b: 1 }); m.cyl(-1, 0, 9, 6, 2, INK); }); 
    m.mat(plates); m.box(36, 22, 6, 16, 40, 15, HULL2, { b: 1.4 }); windows(m, 44, 22, 11, RIGHT, 4, 9, 6, 4.6); m.mat(plain); m.box(36, 22, 21, 10, 34, 1.6, c.main); vent(m, 36, 32, 22.6, 9, 9, 5); m.mat(metal); m.cyl(36, 12, 22, 4.6, 5, HULL); crate(m, 24, 8, 6.8, 6, 6, 6, RUST);
  };
  M.starport = (m, c) => { // 96 by 96
    pad(m, 96, 96, c, 18); m.mat(plates); m.cyl(-4, 6, 6, 37, 7, HULL2, { r2: 35, n: 12 }); m.mat(stone); m.cyl(-4, 6, 13, 33, 1.4, '#4b4851', { n: 12 }); m.mat(plain); m.arc(-4, 6, 14.3, 24, 0, 6.283, 1.8, 0.5, LAMP); for (const a of [0, 1.571, 3.1416, 4.712]) m.at(-4, 6, 14.3, a + 0.785, () => m.box(28.6, 0, 0, 6, 2, 0.5, LAMP)); m.box(-4, 6, 14.3, 3.4, 18, 0.5, HULL); m.box(-10, 6, 14.3, 3.4, 18, 0.5, HULL); m.box(2, 6, 14.3, 3.4, 18, 0.5, HULL);
    m.at(-4, 6, 0, 0, () => m.ring(12, (i) => lamp(m, 34.4, 0, 14.6, 1.2, i % 2 ? '#8fe0ff' : LAMP), 0.26));
    // A Kestrel on the pad.
    m.at(-4, 6, 13.6, 2.2, () => M.kestrel(m, c), 0.92);
    // Control tower.
    m.mat(plates); m.slab(33, -33, 6, 24, 24, 12, 5, HULL2, { b: 1.4 }); m.cyl(33, -33, 18, 7.4, 22, HULL, { r2: 6 }); m.mat(plain); m.cyl(33, -33, 30, 7, 3, c.main); m.cyl(33, -33, 40, 9, 3, HULL2, { r2: 12, n: 10 }); m.mat({ sp: 0.8, em: 0.5, grain: 0.02 }); m.cyl(33, -33, 43, 11.6, 5, GLASS, { r2: 12.4, n: 10 }); m.mat(plain); m.cyl(33, -33, 48, 13, 2.4, c.main, { r2: 11, n: 10 }); mast(m, 33, -33, 50, 15); windows(m, 45, -33, 10, RIGHT, 2, 8, 5, 4);
    // Fuel store and hangar.
    m.mat(metal); for (const [x, y] of [[36, 26], [36, 38]]) { m.cyl(x, y, 6, 5.4, 11, HULL, { r2: 5.4 }); m.ball(x, y, 17, 5.3, HULL2, { sz: 0.5 }); m.cyl(x, y, 10, 5.7, 2, c.main); } pipe(m, [[36, 32, 9], [28, 28, 9], [24, 22, 9]], 1.3, RUST); m.mat(plates); m.box(-28, -36, 6, 30, 16, 14, HULL, { b: 1.4 }); m.mat({ ...plain, plate: 6 }); m.box(-28, -36, 20, 26, 12, 2, c.main, { b: 0.6 }); vent(m, -28, -36, 22, 12, 8, 5); crate(m, -36, 38, 6.4, 7, 7, 6, RUST); crate(m, -28, 41, 6.4, 6, 5, 5, c.dark);
  };
})(globalThis.K);
