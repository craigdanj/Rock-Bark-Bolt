// The campaign. Each mission is a match mode with its own goal, limits and enemy.
// goal: {waves: n} beat n waves, {hold: s} still stand after s seconds, {core: true} destroy the enemy's first main building,
//       {ore: n} mine n ore, {trucks: n} destroy n trucks. With no goal: destroy everything.
// limit: seconds before it is lost. roles: the buildings on offer. no: units that aren't.
(function (K) {
  const HEAD = { speed: 1.4, income: 1.2, ore: 400, gas: 100, workers: 10, base: ['depot', 'barracks', 'extractor'], army: K.MODES.survival.army };
  const EARLY = ['core', 'depot', 'extractor', 'barracks'], ALL = K.ROLES;
  K.MISSIONS = [
    { name: 'First Watch', race: 'vanguard', foe: 'mycel', map: 'ember', level: 'easy', ...HEAD, goal: { waves: 4 }, waves: true, size: 0.75, roles: [...EARLY, 'turret'],
      brief: 'The Treants have found your outpost. Train Zapbots and Sluggers and beat four waves.', tip: 'Tap the Bot Assembler to train troops. Hold a button to keep repeating it' },
    { name: 'Hold the Pass', race: 'vanguard', foe: 'mycel', map: 'hollow', level: 'normal', ...HEAD, goal: { hold: 300 }, waves: true, size: 0.9, roles: [...EARLY, 'turret', 'forge', 'factory', 'bulwark', 'support'],
      brief: 'Help is five minutes away and lost its map. Hold out until it arrives. You now have the Machine Works and Big Bertha.', tip: 'Drag Big Bertha on to the map behind your troops. It reaches very far' },
    { name: 'The Biscuit Fund', race: 'vanguard', foe: 'vanguard', map: 'flats', level: 'easy', ...HEAD, goal: { trucks: 5 }, convoy: { of: 9, first: 120, gap: 80, guard: 1 }, roles: ALL,
      brief: 'Rogue robots stole the biscuit fund. Nine wagons will cross the map in three convoys. Destroy five before they get away.', tip: 'Wagons show on your map. Fast units such as Wheelies can catch them' },
    { name: 'Sprouting', race: 'mycel', foe: 'vanguard', map: 'crater', level: 'easy', ore: 300, goal: { ore: 4000 }, limit: 420, roles: [...EARLY, 'turret', 'forge'],
      brief: 'Now you lead the woods. Gather 4,000 gems within seven minutes. Golden gems pay more, and buildings grow only on moss.', tip: 'Grow a second Elder Tree by the golden gems. Elder Trees and Mushroom Rings spread moss' },
    { name: 'The Woods March', race: 'mycel', foe: 'lumen', map: 'drift', level: 'easy', ...HEAD, goal: { core: true }, limit: 480, roles: [...EARLY, 'turret', 'forge', 'factory', 'support', 'bulwark'],
      brief: 'Destroy the Golems\' Mountain Hall within eight minutes. Your units are cheap, so send many.', tip: 'Build two Hollow Trunks and keep Twiglings and Sapspitters coming' },
    { name: 'Twigs Only', race: 'mycel', foe: 'vanguard', map: 'ember', level: 'normal', ...HEAD, roles: [...EARLY, 'turret', 'forge'],
      brief: 'Destroy every enemy building without a Great Burrow. Only the small units of the Hollow Trunk can do it.', tip: 'Send Twiglings in front, with Sapspitters and Vinespinners behind them' },
    { name: 'Lights On', race: 'lumen', foe: 'mycel', map: 'divide', level: 'normal', ...HEAD, goal: { waves: 7 }, waves: true, size: 0.8, roles: [...EARLY, 'turret', 'forge', 'factory', 'bulwark'],
      brief: 'The Golems are few but strong. Beat seven waves. Buildings go dark without power, so guard your Runestones.', tip: 'Build a second Runestone so that losing one does not cut your power' },
    { name: 'Second Helping', race: 'lumen', foe: 'vanguard', map: 'flats', level: 'easy', ...HEAD, goal: { trucks: 5 }, convoy: { of: 9, first: 120, gap: 80, guard: 2 }, roles: ALL,
      brief: 'The rogues try again with stronger escorts. Destroy five of nine wagons.', tip: 'Shardcats are fast enough to catch every convoy' },
    { name: 'The Eldest Tree', race: 'lumen', foe: 'mycel', map: 'crater', level: 'normal', ...HEAD, ore: 700, gas: 250, goal: { core: true }, roles: ALL,
      brief: 'Time to go home. Destroy the first Elder Tree, deep in the enemy base. Everything you have is at your command.', tip: 'Take a second base early. This enemy grows fast' },
  ];
  K.MISSIONS.forEach((m, i) => { m.id = i + 1; });

  // The goal as shown during play: what it is, how far along, and whether time is short.
  const clock = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  K.goalText = function (s) {
    const m = s.mode, g = m.goal || {}, w = s.wave, k = s.trucks, left = m.limit ? m.limit - s.time : 0;
    if (g.hold) return ['Hold', clock(g.hold - s.time), false];
    if (w) return [g.waves ? `Waves ${w.beaten}/${g.waves}` : w.n ? 'Wave ' + w.n : 'First wave', (w.n ? 'next ' : '') + clock(w.next - s.time), w.next - s.time <= 5];
    if (k) return [`Wagons ${k.hit}/${g.trucks}`, k.next ? 'next ' + clock(k.next - s.time) : `${k.away} got away`, false];
    if (g.ore) return [`Gems ${Math.floor(s.players[0].stats.ore).toLocaleString()}/${g.ore.toLocaleString()}`, clock(left), left < 30];
    return m.id ? [g.core ? 'Destroy the ' + K.BUILDINGS[s.players[1].f.b.core].name : 'Destroy everything', m.limit ? clock(left) : '', m.limit && left < 30] : null;
  };

  // Sends the trucks of a convoy mission. They leave the enemy base, pass the middle of the map and get away at its edge.
  const T = K.TILE, hyp = Math.hypot;
  K.Convoy = class {
    constructor(sim) {
      this.sim = sim; const c = sim.mode.convoy, [me, foe] = sim.players.map((p) => p.start), mid = { x: K.N * T / 2, y: K.N * T / 2 };
      const site = sim.map.bases.filter((b) => !b.main).sort((a, b) => Math.min(hyp(b.x - me.x, b.y - me.y), hyp(b.x - foe.x, b.y - foe.y)) - Math.min(hyp(a.x - me.x, a.y - me.y), hyp(a.x - foe.x, a.y - foe.y)))[0];
      this.from = foe; this.via = sim.nav.nearestFree(mid.x, mid.y); this.to = sim.nav.nearestFree(site.x, site.y);
      this.next = c.first; this.sent = 0; this.think = 0; sim.trucks = { of: c.of, hit: 0, away: 0, next: c.first, to: this.to };
    }
    update() {
      const s = this.sim, c = s.mode.convoy, k = s.trucks; if (s.winner !== null || s.time < this.think) return; this.think = s.time + 0.3;
      if (this.sent < c.of && s.time >= this.next) {
        const f = this.from, w = this.sent / 3 + 1, guard = s.players[1].f.mix.barracks, kinds = Object.keys(guard).filter((t) => K.UNITS[t].w); this.next += c.gap; k.next = this.sent + 3 < c.of ? this.next : 0;
        const add = (type, i) => { const p = s.nav.nearestFree(f.x + (this.via.x - f.x) * 0.12 + (i % 3 - 1) * 34, f.y + (this.via.y - f.y) * 0.12 + (i / 3 | 0) * 34 + 40), u = s.addUnit(1, type, p.x, p.y); u.cargo = type === 'hauler' ? 'truck' : 'guard'; s.cmd(1, { c: u.cargo === 'truck' ? 'move' : 'amove', ids: [u.id], x: this.via.x, y: this.via.y }); u.leg = 1; };
        for (let i = 0; i < 3; i++) add('hauler', i); for (let i = 0; i < 1 + w * c.guard; i++) add(kinds[i % kinds.length], 3 + i);
        this.sent += 3; s.say(0, `Convoy ${w} of ${c.of / 3} is leaving the enemy base`, f.x, f.y, 'wave');
      }
      const trucks = s.units.filter((u) => u.cargo === 'truck');
      for (const u of s.units.slice()) if (u.cargo && u.owner === 1) {
        if (u.cargo === 'guard') { // keep up with the nearest truck; with none left, join the army
          if (!trucks.length) { u.cargo = null; continue; } if (u.target) continue;
          const t = trucks.reduce((a, b) => (hyp(a.x - u.x, a.y - u.y) < hyp(b.x - u.x, b.y - u.y) ? a : b)); if (hyp(t.x - u.x, t.y - u.y) > 90) s.cmd(1, { c: 'amove', ids: [u.id], x: t.x, y: t.y }); continue;
        }
        if (hyp(u.x - this.to.x, u.y - this.to.y) < 70) { s.remove(u); k.away++; s.say(0, `A wagon got away. ${k.away} of ${c.of} lost`, u.x, u.y, 'error'); continue; }
        if (u.orders.length) continue;
        const near = hyp(u.x - this.via.x, u.y - this.via.y) < 120; if (near) u.leg = 2; const g = u.leg === 2 ? this.to : this.via;
        s.cmd(1, { c: 'move', ids: [u.id], x: g.x, y: g.y });
      }
    }
  };
})(globalThis.K);
