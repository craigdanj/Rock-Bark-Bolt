// Plays every mission with the computer in the player's place. node test/campaign.js [seeds] [level of the stand-in]
const K = require('./load.js'), { execFile } = require('child_process'), T = K.TILE, [seeds = '4', level = 'normal', id] = process.argv.slice(2);
if (!id) {
  const jobs = K.MISSIONS.map((m) => m.id), go = () => { const j = jobs.shift(); if (j) execFile('node', [__filename, seeds, level, j], (e, out) => { console.log(e ? String(e) : out.trim()); go(); }); };
  for (let i = 0; i < 9; i++) go();
} else {
  const m = K.MISSIONS[id - 1], how = {}, min = []; let won = 0;
  for (let seed = 1; seed <= +seeds; seed++) {
    const s = new K.Sim({ map: m.map, seed, mode: m, players: [{ faction: m.race }, { faction: m.foe }] }), me = new K.AI(s, 0, level), a = [me, m.waves ? new K.Waves(s, m.level) : new K.AI(s, 1, m.level)];
    if (m.convoy) { a.push(new K.Convoy(s)); me.lv.firstAttack = 1e9; }
    while (s.winner === null && s.time < 1800) {
      s.step(); a.forEach((x) => x.update()); s.events.length = 0;
      // A convoy needs hunting, which the computer doesn't do by itself: chase the nearest truck with everything.
      if (m.convoy && s.tick % 60 === 0) { const l = s.units.filter((u) => u.owner === 0 && !u.def.worker), t = s.units.filter((u) => u.cargo === 'truck'); if (l.length) { const c = l[0], q = t.sort((p, r) => Math.hypot(p.x - c.x, p.y - c.y) - Math.hypot(r.x - c.x, r.y - c.y))[0]; if (q) s.cmd(0, { c: 'attack', ids: l.map((u) => u.id), id: q.id }); else s.cmd(0, { c: 'amove', ids: l.filter((u) => !u.orders.length).map((u) => u.id), x: K.N * T / 2, y: K.N * T / 2 }); } }
    }
    if (s.winner === 0) won++; how[s.how] = (how[s.how] || 0) + 1; min.push(s.time / 60);
  }
  min.sort((x, y) => x - y); console.log(`${id}. ${m.name}: won ${won} of ${seeds}, ended by ${JSON.stringify(how)}, minutes ${min[0].toFixed(1)} to ${min.at(-1).toFixed(1)}, median ${min[min.length >> 1].toFixed(1)}`);
}
