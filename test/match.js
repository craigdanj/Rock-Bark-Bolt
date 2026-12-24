// Plays the computer against itself. node test/match.js [map] [level0] [level1] [seed] [faction0] [faction1]
const K = require('./load.js');
const [map = 'ember', l0 = 'normal', l1 = 'normal', seed = '1', f0 = 'vanguard', f1 = 'vanguard'] = process.argv.slice(2);
const sim = new K.Sim({ mode: process.env.MODE || 'full', map, seed: +seed, players: [{ name: 'A', faction: f0 }, { name: 'B', faction: f1 }] });
const ais = [new K.AI(sim, 0, l0), new K.AI(sim, 1, l1)];
const t0 = Date.now(); let worst = 0;
while (sim.winner === null && sim.time < 2400) {
  const a = performance.now();
  sim.step(); ais.forEach((x) => x.update());
  worst = Math.max(worst, performance.now() - a); sim.events.length = 0;
  if (process.env.V && sim.tick % 1800 === 0) console.log((sim.time / 60).toFixed(0) + 'm', ...sim.players.map((p) => {
    const c = {}; for (const e of [...sim.units, ...sim.blds]) if (e.owner === p.id) c[e.type] = (c[e.type] || 0) + 1;
    return `| ${Math.floor(p.ore)}/${Math.floor(p.gas)} ${p.supply}/${p.cap} ` + JSON.stringify(c).replace(/["{}]/g, '');
  }));
}
console.log(map, l0, l1, f0, f1, 'seed', seed, 'winner', sim.winner, (sim.time / 60).toFixed(1) + ' min', 'avg ms/tick', ((Date.now() - t0) / sim.tick).toFixed(2), 'worst', worst.toFixed(1), JSON.stringify(sim.players.map((p) => p.stats)));
