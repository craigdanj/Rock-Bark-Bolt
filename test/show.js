// Prints maps as text. node test/show.js [map]
const K = require('./load.js'), N = K.N;
for (const id of process.argv[2] ? [process.argv[2]] : Object.keys(K.MAPS)) {
  const m = K.makeMap(id), c = [...m.wall].map((w) => (w ? '#' : '.'));
  const put = (r, ch) => { for (let y = r.ty; y < r.ty + r.h; y++) for (let x = r.tx; x < r.tx + r.w; x++) c[y * N + x] = ch; };
  for (const b of m.bases) { put(b, b.main ? 'M' : b.rich ? 'R' : 'B'); b.ore.forEach((r) => put(r, 'o')); b.gas.forEach((r) => put(r, 'g')); }
  console.log('\n' + id); for (let y = 0; y < N; y++) console.log(c.slice(y * N, y * N + N).join(''));
}
