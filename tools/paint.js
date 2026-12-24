// Paints the things in art/models/ and packs each into www/pics/<race>.js.  node tools/paint.js [names or races]
// node tools/paint.js draft <names or races>: one quick picture of them all, build/draft.png, without touching the game.
const { fork } = require('child_process'), os = require('os'), path = require('path'), fs = require('fs'), zlib = require('zlib'), { MODEL, paint } = require('../art/sculpt.js');
const RACES = ['golems', 'treants', 'robots', 'world'], owner = {}; for (const r of RACES) { const f = path.join(__dirname, `../art/models/${r}.js`); if (fs.existsSync(f)) for (const m of fs.readFileSync(f, 'utf8').matchAll(/(?:^|;)MODEL\.(\w+)=|(?:^|;)MODEL\['([^']+)'\]=/gm)) owner[m[1] || m[2]] = r; }
const dirsOf = (u) => u.fix ? 1 : 16, posesOf = (u) => u.poses || (u.fix || u.part || u.air ? 1 : 4), scale = (u) => u.S || (u.fix ? 2.4 : 2.7);
if (process.send) process.on('message', ([n, d, p, S, SS]) => { const r = paint(n, d, p, S, SS); process.send({ n, d, p, w: r.w, h: r.h, ox: r.ox, oy: r.oy, b: r.data.toString('base64') }); });
else {
  const args = process.argv.slice(2), draft = args[0] === 'draft', want = draft ? args.slice(1) : args, names = Object.keys(MODEL).filter((n) => !want.length || want.includes(n) || want.includes(owner[n])), jobs = [], got = {}, t0 = Date.now();
  for (const n of names) { const u = MODEL[n]; got[n] = []; if (draft) for (const [d, p] of u.fix ? Array.from({ length: Math.min(posesOf(u), 3) }, (_, i) => [0, i]) : u.part || u.air ? [[2, 0], [5, 0]] : [[2, 0], [4, 1], [10, 0], [1, 3]]) jobs.push([n, d, Math.min(p, posesOf(u) - 1), 2, 1]); else for (let p = 0; p < posesOf(u); p++) for (let d = 0; d < dirsOf(u); d++) jobs.push([n, d, p, scale(u), 2]); }
  jobs.sort((a, b) => MODEL[b[0]].rad - MODEL[a[0]].rad); let left = jobs.length;
  for (let i = 0; i < Math.max(2, os.cpus().length - 2); i++) {
    const w = fork(__filename), next = () => { const j = jobs.shift(); if (j) w.send(j); else w.disconnect(); };
    w.on('message', (r) => { r.px = Buffer.from(r.b, 'base64'); delete r.b; got[r.n].push(r); if (!--left) finish(); next(); }); next();
  }
  function finish() {
    if (draft) { // left to right, top to bottom
      const W = 1500, all = names.flatMap((n) => got[n].sort((a, b) => a.p - b.p || a.d - b.d)); let x = 0, y = 0, row = 0; const at = all.map((r) => { if (x + r.w > W) { x = 0; y += row; row = 0; } const q = [x, y]; x += r.w; row = Math.max(row, r.h); return q; }), H = y + row, px = Buffer.alloc(W * H * 4);
      for (let i = 0; i < W * H; i++) px.set([112, 132, 78, 255], i * 4); all.forEach((r, k) => { for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) { const s = (j * r.w + i) * 4, o = ((at[k][1] + j) * W + at[k][0] + i) * 4, a = r.px[s + 3] / 255; for (let e = 0; e < 3; e++) px[o + e] = px[o + e] * (1 - a) + r.px[s + e] * a; } });
      fs.writeFileSync(path.join(__dirname, '../build/draft.png'), png(W, H, 6, px, 4)); console.log(names.join(' '), W + 'x' + H, ((Date.now() - t0) / 1000 | 0) + ' s'); return;
    }
    const dir = path.join(__dirname, '../www/pics'); fs.mkdirSync(dir, { recursive: true });
    for (const race of RACES) {
      const mine = names.filter((n) => owner[n] === race); if (!mine.length) continue; const file = path.join(dir, race + '.js'), old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter((l) => l.startsWith('K.PICS') && owner[l.match(/\["([^"]+)"\]/)[1]] === race && !mine.includes(l.match(/\["([^"]+)"\]/)[1])) : [];
      fs.writeFileSync(file, ['// Made by tools/paint.js.', ...old, ...mine.map(pack)].join('\n') + '\n'); console.log(race, mine.length + ' things', (fs.statSync(file).size / 1024 | 0) + ' KB', ((Date.now() - t0) / 1000 | 0) + ' s');
    }
  }
  // Cut away the empty edges of each picture and fit them together in rows.
  function pack(n) {
    const u = MODEL[n], fs_ = got[n].sort((a, b) => a.p - b.p || a.d - b.d); for (const r of fs_) { let x0 = r.w, x1 = 0, y0 = r.h, y1 = 0; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if (r.px[(y * r.w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } Object.assign(r, { x0, y0, cw: Math.max(1, x1 - x0 + 1), ch: Math.max(1, y1 - y0 + 1) }); }
    const W = Math.max(...fs_.map((r) => r.cw + 1), Math.min(2048, Math.ceil(Math.sqrt(fs_.reduce((a, r) => a + (r.cw + 1) * (r.ch + 1), 0)) * 1.05))); let x = 0, y = 0, row = 0; for (const r of [...fs_].sort((a, b) => b.ch - a.ch)) { if (x + r.cw + 1 > W) { x = 0; y += row; row = 0; } r.X = x; r.Y = y; x += r.cw + 1; row = Math.max(row, r.ch + 1); }
    const H = y + row, px = Buffer.alloc(W * H * 4); for (const r of fs_) for (let j = 0; j < r.ch; j++) r.px.copy(px, ((r.Y + j) * W + r.X) * 4, ((r.y0 + j) * r.w + r.x0) * 4, ((r.y0 + j) * r.w + r.x0 + r.cw) * 4);
    const f = fs_.flatMap((r) => [r.X, r.Y, r.cw, r.ch, Math.round(r.ox - r.x0), Math.round(r.oy - r.y0)]);
    return `K.PICS[${JSON.stringify(n)}] = { S: ${scale(u)}, n: ${dirsOf(u)}, poses: ${posesOf(u)}, top: ${u.top || Math.round(u.tall * 0.86)}, f: ${JSON.stringify(f)}, src: 'data:image/png;base64,${indexed(W, H, px).toString('base64')}' };`;
  }
}
// ---- PNG files ----
function png(W, H, type, data, bpp, pal) {
  const T = png.T = png.T || Array.from({ length: 256 }, (_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? 0xedb88320 ^ (i >>> 1) : i >>> 1; return i >>> 0; }), crc = (b) => { let c = ~0; for (const v of b) c = T[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; }, chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(b)); return Buffer.concat([l, b, c]); };
  const hd = Buffer.alloc(13); hd.writeUInt32BE(W, 0); hd.writeUInt32BE(H, 4); hd[8] = 8; hd[9] = type; const raw = Buffer.alloc((W * bpp + 1) * H); for (let y = 0; y < H; y++) data.copy(raw, y * (W * bpp + 1) + 1, y * W * bpp, (y + 1) * W * bpp);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), ...(pal ? [chunk('PLTE', Buffer.from(pal.flatMap((p) => p.slice(0, 3)))), chunk('tRNS', Buffer.from(pal.map((p) => p[3])))] : []), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
// 256 colours with see-through edges, chosen by splitting the busiest box of colours again and again.
function indexed(W, H, px) {
  const pts = [], skip = Math.max(1, Math.round(px.length / 4 / 250000)); for (let i = 0; i < px.length; i += 4 * skip) if (px[i + 3] > 8) pts.push([px[i], px[i + 1], px[i + 2], px[i + 3]]);
  const size = (b) => { let w = 0, k = 0; for (let e = 0; e < 4; e++) { let lo = 255, hi = 0; for (const p of b) { if (p[e] < lo) lo = p[e]; if (p[e] > hi) hi = p[e]; } if (hi - lo > w) { w = hi - lo; k = e; } } return { b, k, v: w * Math.sqrt(b.length) }; }, boxes = [size(pts)];
  while (boxes.length < 255) { boxes.sort((a, b) => b.v - a.v); const { b, k } = boxes.shift(); b.sort((p, q) => p[k] - q[k]); const m = b.length >> 1; boxes.push(size(b.slice(0, m)), size(b.slice(m))); }
  const pal = [[0, 0, 0, 0], ...boxes.map(({ b }) => [0, 1, 2, 3].map((e) => Math.round(b.reduce((a, p) => a + p[e], 0) / Math.max(1, b.length))))], seen = new Map(), out = Buffer.alloc(W * H);
  for (let o = 0; o < W * H; o++) { const i4 = o * 4, r = px[i4], g = px[i4 + 1], b = px[i4 + 2], a = px[i4 + 3]; if (a <= 8) continue; const key = (r >> 2) << 18 | (g >> 2) << 12 | (b >> 2) << 6 | a >> 2; let i = seen.get(key); if (i === undefined) { let best = 1e9; for (let k = 1; k < 256; k++) { const p = pal[k], d = (p[0] - r) ** 2 + (p[1] - g) ** 2 * 1.5 + (p[2] - b) ** 2 + (p[3] - a) ** 2 * 1.5; if (d < best) { best = d; i = k; } } seen.set(key, i); } out[o] = i; }
  return png(W, H, 3, out, 1, pal);
}
