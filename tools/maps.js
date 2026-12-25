// Puts supplied map pictures (art/supplied/maps/<map>-ground.webp and <map>-rock.webp) into www/pics/map-<map>.js.
// node tools/maps.js, then open http://127.0.0.1:8146/ : the browser does the work, and the files are saved when it says "saved".
// Ground: a square patch that repeats. Rock: the sheet of rock pieces, laid out as the game itself lays them out, at any size.
// If a map's walls change in www/js/map.js its rock sheet no longer fits, and needs drawing again.
const http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
// Where the picture maker's star is, as [x, y, reach], in dots of the supplied picture.
const STARS = { ground: { drift: [1890, 1890, 52], divide: [1890, 1890, 52], flats: [1890, 1890, 52], crater: [1890, 1890, 52], hollow: [1890, 1890, 52], ember: [904, 903, 27] }, rock: { divide: [1940, 510, 34], drift: [1925, 771, 34], crater: [1935, 561, 34], ember: [1509, 521, 28], hollow: [1930, 727, 34] } };
const page = async (STARS) => {
  const load = async (n) => { const im = new Image(); im.src = `/art/supplied/maps/${n}.webp`; await im.decode(); return im; }, data = (c) => c.getContext('2d').getImageData(0, 0, c.width, c.height);
  // Cover a spot with another part of the same patch, the one whose surroundings match best.
  const heal = (c, [cx, cy, r]) => {
    const im = data(c), a = im.data, W = c.width, H = c.height, r2 = Math.round(r * 1.5), ring = []; let best = null, low = Infinity;
    for (let k = 0; k < 90; k++) for (const f of [1.15, 1.35, 1.5]) ring.push([Math.round(Math.cos(k / 90 * 6.283) * r * f), Math.round(Math.sin(k / 90 * 6.283) * r * f)]);
    const at = (x, y) => (((y + H) % H) * W + ((x + W) % W)) * 4;
    for (let dy = -Math.round(H * 0.45); dy <= 0; dy += 5) for (let dx = -Math.round(W * 0.85); dx <= 0; dx += 5) { if (Math.hypot(dx, dy) < r2 * 2) continue; let s = 0; for (const [x, y] of ring) { const p = at(cx + x, cy + y), q = at(cx + dx + x, cy + dy + y); s += Math.abs(a[p] - a[q]) + Math.abs(a[p + 1] - a[q + 1]) + Math.abs(a[p + 2] - a[q + 2]); if (s > low) break; } if (s < low) { low = s; best = [dx, dy]; } }
    const from = a.slice(); for (let y = -r2; y <= r2; y++) for (let x = -r2; x <= r2; x++) { const t = Math.min(1, Math.max(0, (r2 - Math.hypot(x, y)) / (r2 - r * 1.08))), p = at(cx + x, cy + y), q = at(cx + best[0] + x, cy + best[1] + y); for (let k = 0; k < 3; k++) a[p + k] = from[p + k] * (1 - t) + from[q + k] * t; }
    c.getContext('2d').putImageData(im, 0, 0);
  };
  for (const id of Object.keys(K.MAPS)) {
    const land = K.paintGround(K.makeMap(id)), W = land.atlas.width, H = land.atlas.height;
    const im = await load(id + '-ground'), full = K.canvas(im.width, im.height); full.getContext('2d').drawImage(im, 0, 0); heal(full, STARS.ground[id]);
    const n = 1024, soil = K.canvas(n, n), s = soil.getContext('2d'); s.imageSmoothingQuality = 'high'; s.drawImage(full, 0, 0, n, n);
    const mean = (d, ok) => { const t = [0, 0, 0]; let m = 0; for (let i = 0; i < d.length; i += 4) if (ok(i)) { m++; for (let k = 0; k < 3; k++) t[k] += d[i + k]; } return t.map((v) => Math.round(v / m)); };
    const rock = K.canvas(W, H), g = rock.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(await load(id + '-rock'), 0, 0, W, H);
    const old = data(land.atlas).data, pic = data(rock), a = pic.data, src = a.slice(), out = new Uint8ClampedArray(a.length), list = [...land.rocks], star = STARS.rock[id], q = W / (await load(id + '-rock')).width;
    const hit = (r) => star && r.sx < (star[0] + star[2]) * q && r.sx + r.w > (star[0] - star[2]) * q && r.sy < (star[1] + star[2]) * q && r.sy + r.h > (star[1] - star[2]) * q;
    const dark = (e) => { let lo = 765, sum = 0, m = 0; for (let y = 2; y < e.h - 2; y++) for (let x = 2; x < e.w - 2; x++) { const p = ((e.sy + y) * W + e.sx + x) * 4; if (src[p + 3] > 235) { const v = src[p] + src[p + 1] + src[p + 2]; lo = Math.min(lo, v); sum += v; m++; } } return m ? sum / m - lo : 765; };
    const odd = (e, r) => Math.abs(e.w - r.w) + Math.abs(e.h - r.h) + dark(e) / 6;
    for (const [, r] of list) {
      // A piece under the star borrows the paint of the clean piece nearest to it in size, without dark bits of cliff in it.
      const from = hit(r) ? list.map((e) => e[1]).filter((e) => !hit(e)).sort((x, y) => odd(x, r) - odd(y, r))[0] : r, w = r.w, h = r.h, N = w * h;
      const col = new Float32Array(N * 3), know = new Uint8Array(N), al = new Uint8Array(N), take = (x, y) => ((from.sy + Math.min(from.h - 1, Math.floor(y / h * from.h))) * W + from.sx + Math.min(from.w - 1, Math.floor(x / w * from.w))) * 4;
      const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[take(x, y) + 3] > 235;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, p = take(x, y); al[i] = src[p + 3]; if (solid(x, y) && solid(x - 2, y) && solid(x + 2, y) && solid(x, y - 1) && solid(x, y + 1)) { know[i] = 1; for (let k = 0; k < 3; k++) col[i * 3 + k] = src[p + k]; } } // the outermost dots are darkened by the cut
      if (!know.some(Boolean)) for (let i = 0; i < N; i++) if (al[i] > 100) { know[i] = 1; const p = take(i % w, i / w | 0); for (let k = 0; k < 3; k++) col[i * 3 + k] = src[p + k]; }
      for (let pass = 0; pass < w + h && know.some((v) => !v); pass++) { const next = know.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (know[i]) continue; let m = 0, t = [0, 0, 0]; for (const [e, f] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + e, v = y + f, j = v * w + u; if (u >= 0 && v >= 0 && u < w && v < h && know[j]) { m++; for (let k = 0; k < 3; k++) t[k] += col[j * 3 + k]; } } if (m) { next[i] = 1; for (let k = 0; k < 3; k++) col[i * 3 + k] = t[k] / m; } } know.set(next); }
      for (let i = 0; i < N; i++) { const p = ((r.sy + (i / w | 0)) * W + r.sx + i % w) * 4, tuft = from === r ? al[i] : 0; out[p] = col[i * 3]; out[p + 1] = col[i * 3 + 1]; out[p + 2] = col[i * 3 + 2]; out[p + 3] = Math.max(old[p + 3], tuft > 60 ? tuft : 0); }
    }
    pic.data.set(out); g.putImageData(pic, 0, 0);
    const top = list.filter(([, r]) => r.h < 50).map(([, r]) => ((r.sy + (r.h >> 1)) * W + r.sx + (r.w >> 1)) * 4), pick = new Set(top);
    const body = `K.LAND[${JSON.stringify(id)}] = { ground: ${JSON.stringify(mean(data(soil).data, () => true))}, top: ${JSON.stringify(mean(out, (i) => pick.has(i)))}, at: ${JSON.stringify(list.map(([t, r]) => [t, r.sx, r.sy, r.w, r.h]).flat())}, soil: '${soil.toDataURL('image/webp', 0.86)}', rock: '${rock.toDataURL('image/webp', 0.92)}' };\n`;
    // Pieces' places on the map come from the game's own painter, so only their boxes need the exact corner.
    const X = list.map(([, r]) => [r.X, r.Y]).flat().map((v) => Math.round(v * 1000) / 1000);
    await fetch('/save?' + id, { method: 'POST', body: body.replace(', soil:', `, xy: ${JSON.stringify(X)}, soil:`) }); document.body.append(id + ' ');
  }
  document.title = 'saved'; document.body.append('saved');
};
http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (q.method === 'POST') { const b = [], id = u.search.slice(1); if (!/^\w+$/.test(id)) return r.end(); q.on('data', (c) => b.push(c)); q.on('end', () => { fs.writeFileSync(path.join(root, `www/pics/map-${id}.js`), Buffer.concat(b)); r.end('ok'); }); return; }
  if (u.pathname === '/') { r.setHeader('content-type', 'text/html'); return r.end(`<body><script>globalThis.K = globalThis.K || {};</script>${['data', 'mycel', 'lumen', 'orc', 'map', 'art', 'iso', 'scenery', 'ground'].map((f) => `<script src="/www/js/${f}.js"></script>`).join('')}<script>(${page})(${JSON.stringify(STARS)})</script>`); }
  const f = path.join(root, path.normalize(u.pathname)); if (!f.startsWith(root + '/') || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } if (f.endsWith('.js')) r.setHeader('content-type', 'text/javascript'); r.setHeader('cache-control', 'no-store'); fs.createReadStream(f).pipe(r);
}).listen(8146, '127.0.0.1');
