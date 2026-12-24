// The race portraits: node tools/pictures.js [golems] [treants] [robots].
const path = require('path'), fs = require('fs'), { paint } = require('../art/sculpt.js'), { png } = require('./png.js');
const root = path.join(__dirname, '..'), out = path.join(root, 'www/art');
const PARTS = ['golems', 'treants', 'robots'], args = process.argv.slice(2), asked = args, todo = [...new Set(asked.length ? asked : PARTS)];
if (todo.length > 1) for (const n of todo) require('child_process').spawn(process.execPath, [__filename, n], { stdio: 'inherit' }); // each picture in its own process
else {
  const want = (n) => todo.includes(n); fs.mkdirSync(out, { recursive: true });
  const crop = (r, x0, y0, w, h) => { const b = Buffer.alloc(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x + x0, Y = y + y0; if (X >= 0 && Y >= 0 && X < r.w && Y < r.h) r.data.copy(b, (y * w + x) * 4, (Y * r.w + X) * 4, (Y * r.w + X) * 4 + 4); } return b; };
  const bounds = (r, min = 200) => { let a = r.w, b = r.h, c = 0, d = 0; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if (r.data[(y * r.w + x) * 4 + 3] > min) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } return [a, b, c - a + 1, d - b + 1]; };
  for (const [n, m, d, k] of [['golems', 'sentinel', 2, 1.02], ['treants', 'mauler', 2, 1.02], ['robots', 'trooper', 2, 1.02]].filter((f) => want(f[0]))) {
    const r = paint(m, d, 0, 6, 2); for (let i = 3; i < r.data.length; i += 4) if (r.data[i] < 150 && r.data[i - 3] < 40 && r.data[i - 1] < 60) r.data[i] = 0; // no ground shadow
    const [a, b, w, h] = bounds(r), q = Math.round(Math.max(w, h) * k), x = Math.round(a + w / 2 - q / 2), px = crop(r, x, b, q, q); fs.writeFileSync(path.join(out, n + '.png'), png(q, q, 6, px, 4)); console.log(n, q);
  }
}
