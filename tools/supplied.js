// Puts supplied pictures (art/supplied/<race>/*.webp) into www/pics/<race>.js in place of the painted ones.
// node tools/supplied.js, then open http://127.0.0.1:8145/?golems : the browser does the scaling, and the file is saved when it says "saved".
// art/supplied/places.json, in dots of the supplied picture: at = the middle of the building's tiles, px = dots per game unit, tip = its highest point,
// cells = pictures side by side (the directions), frames = pictures side by side that are not directions (how much is left of a gem), rows = rows of them, use = how many of the rows are poses the game has, pick = which cell to take for each direction (or { "row": [cells] } for one row), back = how far the thing stands behind the point it was turned about,
// swap = { "row,cell": row } to use another row's picture for a spoilt cell, dark = a rectangle to darken behind the picture (a doorway cut off short), bare = take the painted shadow away, drop = no longer needed, below = drop everything under this line, cut = rectangles to clear, fill = rectangles to paint over from their edges.
const http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), art = path.join(root, 'art/supplied');
const page = async (race) => {
  const VZ = 0.816, places = (await (await fetch('/places.json')).json())[race], lines = {}, canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const sharpen = (c) => { const g = c.getContext('2d'), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h), a = d.data, soft = canvas(w, h), e = soft.getContext('2d'); e.filter = 'blur(1.6px)'; e.drawImage(c, 0, 0); const b = e.getImageData(0, 0, w, h).data; for (let i = 0; i < a.length; i += 4) if (a[i + 3] > 200 && b[i + 3] > 200) for (let k = 0; k < 3; k++) a[i + k] += (a[i + k] - b[i + k]) * 0.8; g.putImageData(d, 0, 0); };
  for (const [name, p] of Object.entries(places)) {
    if (p.drop) { lines[name] = null; continue; } const S = p.rows ? Math.min(4.4, Math.round(p.px * 20) / 10) : 3; // small sheets are doubled and sharpened, or they look soft on a phone; past 4.4 a phone can't show the difference
    const im = new Image(); im.src = `/${race}/${p.file || name}.webp`; await im.decode(); const W = im.width, H = im.height, src = canvas(W, H), g = src.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    if (!p.cells && !p.frames) g.clearRect(W * 0.918, H - W * 0.066, W, H); if (p.below) g.clearRect(0, p.below, W, H); // the picture maker's star; loose shadows
    for (const [x, y, w, h] of p.fill || []) { const d = g.getImageData(x, y, w, h), a = d.data; for (let j = 0; j < h; j++) for (let i = 1; i < w - 1; i++) for (let k = 0; k < 4; k++) { const t = i / (w - 1), o = j * w * 4; a[o + i * 4 + k] = a[o + k] * (1 - t) + a[o + (w - 1) * 4 + k] * t; } g.putImageData(d, x, y); }
    for (const r of p.cut || []) g.clearRect(...r);
    if (p.dark) { const [x, y, w, h] = p.dark, t = g.createLinearGradient(0, y, 0, y + h); t.addColorStop(0, 'rgba(22,15,11,1)'); t.addColorStop(0.35, 'rgba(22,15,11,.85)'); t.addColorStop(1, 'rgba(22,15,11,0)'); g.globalCompositeOperation = 'destination-over'; g.fillStyle = t; g.fillRect(x, y, w, h); g.globalCompositeOperation = 'source-over'; }
    if (p.bare) { const d = g.getImageData(0, 0, W, H), a = d.data; for (let i = 0; i < a.length; i += 4) if (a[i + 3] < 170 && Math.max(a[i], a[i + 1], a[i + 2]) < 120) a[i + 3] = 0; g.putImageData(d, 0, 0); }
    const n = p.cells || p.frames || 1, use = p.use || 1, ch = H / (p.rows || 1), cw = W / n, q = S / p.px, f = [], cells = [], all = g.getImageData(0, 0, W, H).data;
    for (let pose = 0; pose < use; pose++) for (let dir = 0; dir < n; dir++) {
      const list = Array.isArray(p.pick) ? p.pick : (p.pick || {})[pose + 1], t = dir / n * 2 * Math.PI, back = p.back || 0, mx = p.at[0] - back * (Math.cos(t) - Math.sin(t)) * 0.7071, my = p.at[1] - back * (Math.cos(t) + Math.sin(t)) * 0.408, c = list ? list[dir] - 1 : dir, from1 = (p.swap || {})[`${pose + 1},${c + 1}`] || pose + 1, Y = Math.round((from1 - 1) * ch);
      let x0 = cw, x1 = 0, y0 = H, y1 = 0; const X = Math.round(c * cw); for (let y = 0; y < Math.floor(ch); y++) for (let x = 0; x < Math.floor(cw); x++) if (all[((Y + y) * W + X + x) * 4 + 3] > 12) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const w = Math.ceil((x1 - x0 + 1) * q) + 2, h = Math.ceil((y1 - y0 + 1) * q) + 2; let from = canvas(x1 - x0 + 1, y1 - y0 + 1); from.getContext('2d').drawImage(src, X + x0, Y + y0, from.width, from.height, 0, 0, from.width, from.height); let k = 1;
      while (q / k < 0.5) { const c2 = canvas(Math.ceil(from.width / 2), Math.ceil(from.height / 2)), e = c2.getContext('2d'); e.imageSmoothingQuality = 'high'; e.drawImage(from, 0, 0, from.width / 2, from.height / 2); from = c2; k /= 2; } // halve, so no detail is skipped
      const o = canvas(w, h), e = o.getContext('2d'); e.imageSmoothingQuality = 'high'; e.drawImage(from, 1, 1, from.width * q / k, from.height * q / k); if (p.rows) sharpen(o); cells.push({ o, pose, ox: Math.round((mx - x0) * q + 1), oy: Math.round((my - y0) * q + 1) });
    }
    const tall = Math.max(...cells.map((c) => c.o.height)), sheet = canvas(Math.max(...Array.from({ length: use }, (_, k) => cells.filter((c) => c.pose === k).reduce((a, c) => a + c.o.width, 0))), tall * use), s = sheet.getContext('2d'); let x = 0, row = 0; for (const c of cells) { if (c.pose > row) { row = c.pose; x = 0; } s.drawImage(c.o, x, row * tall); f.push(x, row * tall, c.o.width, c.o.height, c.ox, c.oy); x += c.o.width; }
    lines[name] = `K.PICS[${JSON.stringify(name)}] = { S: ${S}, n: ${p.cells || 1}, poses: ${p.frames || use}, glow: 1, top: ${Math.round((p.at[1] - p.tip) / p.px / VZ * 0.84)}, f: ${JSON.stringify(f)}, src: '${sheet.toDataURL('image/webp', 0.92)}' };`; document.body.append(sheet);
  }
  await fetch('/save?' + race, { method: 'POST', body: JSON.stringify(lines) }); document.title = 'saved'; document.body.append('saved');
};
http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (q.method === 'POST') { const b = []; q.on('data', (c) => b.push(c)); q.on('end', () => {
    const race = u.search.slice(1); if (!/^\w+$/.test(race)) return r.end(); const file = path.join(root, `www/pics/${race}.js`), add = JSON.parse(Buffer.concat(b)), old = fs.readFileSync(file, 'utf8').split('\n').filter((l) => l && !(l.startsWith('K.PICS') && l.match(/\["([^"]+)"\]/)[1] in add));
    fs.writeFileSync(file, [...old, ...Object.values(add).filter(Boolean)].join('\n') + '\n'); console.log(race, Object.keys(add).join(' ')); r.end('ok'); }); return; }
  if (u.pathname === '/') { r.setHeader('content-type', 'text/html'); return r.end(`<body style="background:#658c46"><script>(${page})(${JSON.stringify(u.search.slice(1))})</script>`); }
  const f = path.join(art, path.normalize(u.pathname)); if (!f.startsWith(art) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('cache-control', 'no-store'); fs.createReadStream(f).pipe(r);
}).listen(8145, '127.0.0.1');
