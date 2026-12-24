// Puts supplied pictures (art/supplied/<race>/*.webp) into www/pics/<race>.js in place of the painted ones.
// node tools/supplied.js, then open http://127.0.0.1:8145/?golems : the browser does the scaling, and the file is saved when it says "saved".
// art/supplied/places.json, in dots of the supplied picture: at = the middle of the building's tiles, px = dots per game unit, tip = its highest point,
// cells = pictures side by side, below = drop everything under this line, cut = rectangles to clear, fill = rectangles to paint over from their edges.
const http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), art = path.join(root, 'art/supplied');
const page = async (race) => {
  const S = 3, VZ = 0.816, places = (await (await fetch('/places.json')).json())[race], lines = {}, canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  for (const [name, p] of Object.entries(places)) {
    const im = new Image(); im.src = `/${race}/${p.file || name}.webp`; await im.decode(); const W = im.width, H = im.height, src = canvas(W, H), g = src.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    if (!p.cells) g.clearRect(W * 0.918, H - W * 0.066, W, H); if (p.below) g.clearRect(0, p.below, W, H); // the picture maker's star; loose shadows
    for (const [x, y, w, h] of p.fill || []) { const d = g.getImageData(x, y, w, h), a = d.data; for (let j = 0; j < h; j++) for (let i = 1; i < w - 1; i++) for (let k = 0; k < 4; k++) { const t = i / (w - 1), o = j * w * 4; a[o + i * 4 + k] = a[o + k] * (1 - t) + a[o + (w - 1) * 4 + k] * t; } g.putImageData(d, x, y); }
    for (const r of p.cut || []) g.clearRect(...r);
    const n = p.cells || 1, cw = W / n, q = S / p.px, f = [], cells = [], all = g.getImageData(0, 0, W, H).data;
    for (let c = 0; c < n; c++) {
      let x0 = cw, x1 = 0, y0 = H, y1 = 0; const X = Math.round(c * cw); for (let y = 0; y < H; y++) for (let x = 0; x < cw; x++) if (all[(y * W + X + x) * 4 + 3] > 12) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const w = Math.ceil((x1 - x0 + 1) * q) + 2, h = Math.ceil((y1 - y0 + 1) * q) + 2; let from = canvas(x1 - x0 + 1, y1 - y0 + 1); from.getContext('2d').drawImage(src, X + x0, y0, from.width, from.height, 0, 0, from.width, from.height); let k = 1;
      while (q / k < 0.5) { const c2 = canvas(Math.ceil(from.width / 2), Math.ceil(from.height / 2)), e = c2.getContext('2d'); e.imageSmoothingQuality = 'high'; e.drawImage(from, 0, 0, from.width / 2, from.height / 2); from = c2; k /= 2; } // halve, so no detail is skipped
      const o = canvas(w, h), e = o.getContext('2d'); e.imageSmoothingQuality = 'high'; e.drawImage(from, 1, 1, from.width * q / k, from.height * q / k); cells.push({ o, ox: Math.round((p.at[0] - x0) * q + 1), oy: Math.round((p.at[1] - y0) * q + 1) });
    }
    const sheet = canvas(cells.reduce((a, c) => a + c.o.width, 0), Math.max(...cells.map((c) => c.o.height))), s = sheet.getContext('2d'); let x = 0; for (const c of cells) { s.drawImage(c.o, x, 0); f.push(x, 0, c.o.width, c.o.height, c.ox, c.oy); x += c.o.width; }
    lines[name] = `K.PICS[${JSON.stringify(name)}] = { S: ${S}, n: ${n}, poses: 1, glow: 1, top: ${Math.round((p.at[1] - p.tip) / p.px / VZ * 0.84)}, f: ${JSON.stringify(f)}, src: '${sheet.toDataURL('image/webp', 0.92)}' };`; document.body.append(sheet);
  }
  await fetch('/save?' + race, { method: 'POST', body: JSON.stringify(lines) }); document.title = 'saved'; document.body.append('saved');
};
http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (q.method === 'POST') { const b = []; q.on('data', (c) => b.push(c)); q.on('end', () => {
    const race = u.search.slice(1); if (!/^\w+$/.test(race)) return r.end(); const file = path.join(root, `www/pics/${race}.js`), add = JSON.parse(Buffer.concat(b)), old = fs.readFileSync(file, 'utf8').split('\n').filter((l) => l && !(l.startsWith('K.PICS') && add[l.match(/\["([^"]+)"\]/)[1]]));
    fs.writeFileSync(file, [...old, ...Object.values(add)].join('\n') + '\n'); console.log(race, Object.keys(add).join(' ')); r.end('ok'); }); return; }
  if (u.pathname === '/') { r.setHeader('content-type', 'text/html'); return r.end(`<body style="background:#658c46"><script>(${page})(${JSON.stringify(u.search.slice(1))})</script>`); }
  const f = path.join(art, path.normalize(u.pathname)); if (!f.startsWith(art) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('cache-control', 'no-store'); fs.createReadStream(f).pipe(r);
}).listen(8145, '127.0.0.1');
