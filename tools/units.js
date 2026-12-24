// Paints every picture of a unit and packs them into www/js/pic-<unit>.js. node tools/units.js [golem treant robot]
// 16 directions across (two rows of 8), 4 poses down. Pictures sit in a script, not an image file, so the game may recolour them.
const { fork } = require('child_process'), os = require('os'), path = require('path'), fs = require('fs'), zlib = require('zlib'), { UNITS, paint } = require('../art/sculpt.js'), S = 3, COLS = 8, POSES = 4;
if (process.send) process.on('message', ([unit, dir, pose]) => { const p = paint(unit, dir, pose, S); process.send([unit, dir, pose, p.n, p.data.toString('base64')]); });
else {
  const names = process.argv.slice(2).filter((n) => UNITS[n]), list = names.length ? names : Object.keys(UNITS), jobs = [], sheets = {};
  for (const u of list) for (let p = 0; p < POSES; p++) for (let d = 0; d < 16; d++) jobs.push([u, d, p]);
  for (let i = 0; i < Math.max(2, os.cpus().length - 2); i++) {
    const w = fork(__filename), next = () => { const j = jobs.shift(); if (j) w.send(j); else w.disconnect(); };
    w.on('message', ([u, d, p, n, b]) => {
      const s = sheets[u] = sheets[u] || { n, left: 16 * POSES, W: n * COLS, H: n * 2 * POSES, px: Buffer.alloc(n * COLS * n * 2 * POSES * 4) }, src = Buffer.from(b, 'base64'), X = d % COLS * n, Y = (p * 2 + (d / COLS | 0)) * n;
      for (let y = 0; y < n; y++) src.copy(s.px, ((Y + y) * s.W + X) * 4, y * n * 4, (y + 1) * n * 4); if (!--s.left) save(u, s); next();
    }); next();
  }
}
// 256 colours with see-through edges, chosen by splitting the busiest box of colours again and again.
function palette(px) {
  const pts = []; for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 8 && (i / 4 * 7) % 5 < 2) pts.push([px[i], px[i + 1], px[i + 2], px[i + 3]]);
  const size = (b) => { let w = 0, k = 0; for (let e = 0; e < 4; e++) { let lo = 255, hi = 0; for (const p of b) { if (p[e] < lo) lo = p[e]; if (p[e] > hi) hi = p[e]; } if (hi - lo > w) { w = hi - lo; k = e; } } return { b, k, v: w * Math.sqrt(b.length) }; }, boxes = [size(pts)];
  while (boxes.length < 255) { boxes.sort((a, b) => b.v - a.v); const { b, k } = boxes.shift(); b.sort((p, q) => p[k] - q[k]); const m = b.length >> 1; boxes.push(size(b.slice(0, m)), size(b.slice(m))); }
  return [[0, 0, 0, 0], ...boxes.map(({ b }) => [0, 1, 2, 3].map((e) => Math.round(b.reduce((a, p) => a + p[e], 0) / Math.max(1, b.length))))];
}
function save(name, s) {
  const pal = palette(s.px), seen = new Map(), raw = Buffer.alloc((s.W + 1) * s.H);
  for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) { const o = (y * s.W + x) * 4, [r, g, b, a] = s.px.subarray(o, o + 4); if (a <= 8) continue; const key = (r >> 2) << 18 | (g >> 2) << 12 | (b >> 2) << 6 | a >> 2; let i = seen.get(key); if (i === undefined) { let best = 1e9; for (let k = 1; k < 256; k++) { const p = pal[k], d = (p[0] - r) ** 2 + (p[1] - g) ** 2 * 1.5 + (p[2] - b) ** 2 + (p[3] - a) ** 2 * 1.5; if (d < best) { best = d; i = k; } } seen.set(key, i); } raw[y * (s.W + 1) + 1 + x] = i; }
  const T = Array.from({ length: 256 }, (_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? 0xedb88320 ^ (i >>> 1) : i >>> 1; return i >>> 0; }), crc = (b) => { let c = ~0; for (const v of b) c = T[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; }, chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(b)); return Buffer.concat([l, b, c]); }, hd = Buffer.alloc(13); hd.writeUInt32BE(s.W, 0); hd.writeUInt32BE(s.H, 4); hd[8] = 8; hd[9] = 3;
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('PLTE', Buffer.from(pal.flatMap((p) => p.slice(0, 3)))), chunk('tRNS', Buffer.from(pal.map((p) => p[3]))), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]), u = UNITS[name];
  fs.writeFileSync(path.join(__dirname, `../build/${name}.png`), png);
  fs.writeFileSync(path.join(__dirname, `../www/js/pic-${name}.js`), `// Made by tools/units.js.\nK.PICS.${name} = { n: ${s.n}, S: ${S}, cols: ${COLS}, poses: ${POSES}, ox: ${u.cell * 0.43}, oy: ${u.cell * 0.7}, top: ${Math.round(u.size * 1.5)}, src: 'data:image/png;base64,${png.toString('base64')}' };\n`); console.log(name, s.W + 'x' + s.H, (png.length / 1024 | 0) + ' KB');
}
