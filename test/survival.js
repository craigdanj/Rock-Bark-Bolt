// How many waves a computer defender beats. node test/survival.js [seeds]
const K = require('./load.js'), { execFile } = require('child_process'), F = Object.keys(K.FACTIONS), [seeds = '2', f0, f1] = process.argv.slice(2);
// Each pair of races runs on its own, a few at a time.
if (!f0) {
  const jobs = F.flatMap((a) => F.map((b) => [a, b]));
  const go = () => { const j = jobs.shift(); if (j) execFile('node', [__filename, seeds, ...j], (e, out) => { console.log(e ? String(e) : out.trim()); go(); }); };
  for (let i = 0; i < Math.min(9, Math.max(2, require('os').cpus().length - 4)); i++) go();
} else {
  const n = [], min = []; let most = 0, slow = 0;
  for (const map in K.MAPS) if (!K.MAPS[map].corners) for (let seed = 1; seed <= +seeds; seed++) {
    const s = new K.Sim({ map, seed, mode: 'survival', players: [{ faction: f0 }, { faction: f1 }] }), a = [new K.AI(s, 0, 'normal'), new K.Waves(s, 'normal')];
    while (s.winner === null && s.time < 3600) { const t = performance.now(); s.step(); a.forEach((x) => x.update()); slow = Math.max(slow, performance.now() - t); s.events.length = 0; most = Math.max(most, s.units.length); }
    n.push(s.wave.beaten); min.push(s.time / 60);
  }
  n.sort((a, b) => a - b); min.sort((a, b) => a - b);
  console.log((f0 + ' v ' + f1).padEnd(20), `waves beaten: median ${n[n.length >> 1]}, ${n[0]} to ${n.at(-1)}. Minutes: median ${min[min.length >> 1].toFixed(1)}, longest ${min.at(-1).toFixed(1)}. Most units ${most}, slowest step ${slow.toFixed(1)} ms`);
}
