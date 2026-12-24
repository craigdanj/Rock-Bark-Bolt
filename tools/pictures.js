// Race portraits and the app icon: node tools/pictures.js [faces] [icon].
const path = require('path'), fs = require('fs'), { paint } = require('../art/sculpt.js'), { png } = require('./png.js');
const root = path.join(__dirname, '..'), out = path.join(root, 'www/art');
const PARTS = ['golems', 'treants', 'robots'], args = process.argv.slice(2), asked = args.flatMap((a) => (a === 'faces' ? ['golems', 'treants', 'robots'] : a === 'icon' ? ['golems'] : [a])), todo = [...new Set(asked.length ? asked : PARTS)];
if (todo.length > 1) for (const n of todo) require('child_process').spawn(process.execPath, [__filename, n], { stdio: 'inherit' }); // each picture in its own process
else {
  const want = (n) => todo.includes(n); fs.mkdirSync(out, { recursive: true });
  const crop = (r, x0, y0, w, h) => { const b = Buffer.alloc(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x + x0, Y = y + y0; if (X >= 0 && Y >= 0 && X < r.w && Y < r.h) r.data.copy(b, (y * w + x) * 4, (Y * r.w + X) * 4, (Y * r.w + X) * 4 + 4); } return b; };
  const bounds = (r, min = 200) => { let a = r.w, b = r.h, c = 0, d = 0; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if (r.data[(y * r.w + x) * 4 + 3] > min) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } return [a, b, c - a + 1, d - b + 1]; };
  for (const [n, m, d, k] of [['golems', 'sentinel', 2, 1.02], ['treants', 'mauler', 2, 1.02], ['robots', 'trooper', 2, 1.02]].filter((f) => want(f[0]))) {
    const r = paint(m, d, 0, 6, 2); for (let i = 3; i < r.data.length; i += 4) if (r.data[i] < 150 && r.data[i - 3] < 40 && r.data[i - 1] < 60) r.data[i] = 0; // no ground shadow
    const [a, b, w, h] = bounds(r), q = Math.round(Math.max(w, h) * k), x = Math.round(a + w / 2 - q / 2), px = crop(r, x, b, q, q); fs.writeFileSync(path.join(out, n + '.png'), png(q, q, 6, px, 4)); console.log(n, q);
    if (n === 'golems') { const z = 432, back = Buffer.alloc(z * z * 4); for (let Y = 0; Y < z; Y++) for (let X = 0; X < z; X++) { const o = (Y * z + X) * 4, u = Math.round((X - z / 2) / (z * 0.7) * q + q / 2), v = Math.round((Y - z / 2) / (z * 0.7) * q + q * 0.47), i = (v * q + u) * 4, al = u >= 0 && v >= 0 && u < q && v < q ? px[i + 3] / 255 : 0; for (let e = 0; e < 3; e++) back[o + e] = al ? px[i + e] : 0; back[o + 3] = al * 255; } fs.writeFileSync(path.join(root, 'android/res/drawable/icon_front.png'), png(z, z, 6, back, 4)); }
  }
}
