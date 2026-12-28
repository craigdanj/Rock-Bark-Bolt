// Checks the rules without a screen. node test/rules.js
const assert = require('assert'), K = require('./load.js'), T = K.TILE;
const make = (map = 'ember', f0, f1) => { const s = new K.Sim({ map, seed: 5, players: [{ faction: f0 || 'vanguard' }, { faction: f1 || 'vanguard' }] }); s.players[0].seen.fill(1); return s; };
const run = (s, sec) => { for (let i = 0; i < sec * 30; i++) { s.step(); s.events.length = 0; } };
const tests = {
  'maps are fair and every base can be reached'() {
    for (const id in K.MAPS) {
      const m = K.makeMap(id), n = new K.Nav(m.wall), N = K.N;
      for (let i = 0; i < N * N; i++) assert.equal(m.wall[i], m.wall[N * N - 1 - i]);
      const a = new Set(m.bases.map((b) => n.area(b.tx, b.ty))); assert.equal(a.size, 1, id); assert(!a.has(0));
      for (const p of [0, 1]) { const s = make(id); s.players[p].seen.fill(1); for (const b of m.bases) if (!b.main) assert(s.canPlace(p, 'core', b.tx, b.ty), id + ' base site ' + b.tx + ',' + b.ty); }
    }
  },
  'four-corner maps give everyone the same'() {
    for (const id in K.MAPS) if (K.MAPS[id].corners) {
      const m = K.makeMap(id), N = K.N; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) assert.equal(m.wall[y * N + x], m.wall[x * N + N - 1 - y]);
      const all = m.bases.flatMap((b) => [b, ...b.ore, ...b.gas]); all.forEach((a, i) => { assert(a.tx >= 0 && a.ty >= 0 && a.tx + a.w <= N && a.ty + a.h <= N); for (const b of all.slice(i + 1)) assert(a.tx >= b.tx + b.w || b.tx >= a.tx + a.w || a.ty >= b.ty + b.h || b.ty >= a.ty + a.h, id + ' things overlap'); });
      const s = new K.Sim({ map: id, seed: 5, players: ['vanguard', 'mycel', 'lumen', 'orc'].map((faction) => ({ faction })) }); run(s, 60); const o = s.players.map((p) => p.stats.ore / (p.f.gather || 1)); assert(Math.max(...o) / Math.min(...o) < 1.2, id + ' mining ' + o.map(Math.round));
    }
  },
  'allies share sight, never hurt each other and win together'() {
    const s = new K.Sim({ map: 'meadow', seed: 5, players: [0, 0, 1].map((team, i) => ({ faction: 'vanguard', team, name: 'P' + i })) }), [a, b, c] = s.players.map((p) => p.start);
    assert(s.canSee(0, s.blds.find((q) => q.owner === 1)) && !s.canSee(0, s.blds.find((q) => q.owner === 2))); const mate = s.addUnit(1, 'trooper', 1000, 1000), me = s.addUnit(0, 'trooper', 1040, 1000), foe = s.addUnit(2, 'trooper', 1020, 1060); s.updVision();
    assert.equal(s.acquire(me, 300), foe); const hp = mate.hp; s.blast(1000, 1000, { dmg: 5, splash: 90 }, 0, me.id); assert.equal(mate.hp, hp); assert(foe.hp < foe.max);
    s.kill(s.blds.find((q) => q.owner === 1)); run(s, 1); assert.equal(s.winner, null); assert(!s.players[1].alive && !s.units.some((u) => u.owner === 1)); s.kill(s.blds.find((q) => q.owner === 2)); run(s, 1); assert.equal(s.winner, 0); assert(a && b && c);
  },
  'main walls have only the intended entrances'() {
    // Walk along the middle of each wall and count the separate openings.
    const open = (id, cx, cy, r, from, to) => { const w = K.makeMap(id).wall; let n = 0, was = false; for (let a = from; a <= to; a += 0.5) { const x = Math.round(cx + Math.cos(a * Math.PI / 180) * r), y = Math.round(cy + Math.sin(a * Math.PI / 180) * r); if (x < 0 || y < 0 || x >= K.N || y >= K.N) continue; const o = !w[y * K.N + x]; if (o && !was) n++; was = o; } return n; };
    assert.equal(open('ember', 0, 63, 27, -89, -1), 1); assert.equal(open('drift', 0, 32, 21, -89, 89), 2); assert.equal(open('crater', 0, 63, 26, -89, -1), 1);
    // Twin Hollow: with the gate shut, nothing gets out. Long Divide: open at both ends.
    const reach = (id, shut) => { const m = K.makeMap(id), w = m.wall.slice(); for (let y = 0; y < K.N; y++) for (let x = 0; x < K.N; x++) if (shut(x, y) || shut(K.N - 1 - x, K.N - 1 - y)) w[y * K.N + x] = 1; const n = new K.Nav(w), [a, b] = m.bases.filter((q) => q.main); return n.area(a.tx, a.ty) === n.area(b.tx, b.ty); };
    assert(!reach('hollow', (x, y) => Math.abs(x - 26) < 3 && Math.abs(y - 42) < 6));
    const ne = (x, y) => Math.abs(x + y - 63) < 6 && x - y > 24, sw = (x, y) => Math.abs(x + y - 63) < 6 && y - x > 24;
    { const m = K.makeMap('divide'), end = (f) => { const w = m.wall.slice(); for (let y = 0; y < K.N; y++) for (let x = 0; x < K.N; x++) if (f(x, y)) w[y * K.N + x] = 1; const n = new K.Nav(w), [a, b] = m.bases.filter((q) => q.main); return n.area(a.tx, a.ty) === n.area(b.tx, b.ty); }; assert(end(ne)); assert(end(sw)); assert(!reach('divide', ne)); }
    // Resources must not sit inside rock.
    for (const id in K.MAPS) { const m = K.makeMap(id); for (const b of m.bases) for (const r of [...b.ore, ...b.gas]) for (let y = r.ty; y < r.ty + r.h; y++) for (let x = r.tx; x < r.tx + r.w; x++) assert(!m.wall[y * K.N + x], `${id} resource in rock at ${x},${y}`); }
  },
  'a group walks across the map and arrives'() {
    for (const id in K.MAPS) {
      const s = make(id), a = s.players[0].start, b = s.map.bases.find((q) => q.side === 1 && !q.main), ids = [];
      for (let i = 0; i < 24; i++) ids.push(s.addUnit(0, i % 5 ? 'trooper' : 'bastion', a.x + 100 + (i % 6) * 20, a.y + 80 + (i / 6 | 0) * 20).id);
      s.cmd(0, { c: 'move', ids, x: b.x, y: b.y }); run(s, 75);
      for (const i of ids) { const u = s.get(i); assert(Math.hypot(u.x - b.x, u.y - b.y) < 200, `${id}: ${u.type} stopped ${Math.hypot(u.x - b.x, u.y - b.y) | 0}px away`); assert.equal(u.orders.length, 0); }
    }
  },
  'golden ore pays 60% more'() {
    const s = make('crater'), g = s.map.bases.find((b) => b.rich && b.side === 0), pay = (at) => { const w = s.addUnit(0, 'rigger', at.x, at.y + 80), m = s.nearRes(w, 'ore', at.x, at.y); s.cmd(0, { c: 'gather', ids: [w.id], id: m.id }); for (let i = 0; i < 900 && !w.carry; i++) s.step(); return w.carry.n; };
    assert.equal(pay(g), 8); assert.equal(pay(s.players[0].start), 5);
  },
  'mining pays steadily'() { const s = make(); run(s, 60); const o = s.players[0].stats.ore; assert(o > 350 && o < 700, 'ore ' + o); },
  'cancelling refunds in full from a queue and 75% for a building'() {
    const s = make(), p = s.players[0], c = s.blds[0]; p.ore = 500;
    s.cmd(0, { c: 'train', ids: [c.id], type: 'rigger' }); assert.equal(p.ore, 450); s.cmd(0, { c: 'cancel', ids: [c.id] }); assert.equal(p.ore, 500);
    const b = s.addBld(0, 'barracks', c.tx + 8, c.ty, false); s.cmd(0, { c: 'cancel', ids: [b.id] }); assert.equal(p.ore, 612.5); assert(s.nav.free(c.tx + 8, c.ty));
  },
  'supply blocks training'() {
    const s = make(), p = s.players[0], c = s.blds[0]; p.ore = 9999;
    for (let i = 0; i < 7; i++) s.addUnit(0, 'trooper', c.x, c.y + 90);
    s.cmd(0, { c: 'train', ids: [c.id], type: 'rigger' }); s.cmd(0, { c: 'train', ids: [c.id], type: 'rigger' }); run(s, 70);
    assert.equal(p.supply, p.cap); assert.equal(c.queue.length, 1);
  },
  'requirements are enforced'() { const s = make(), p = s.players[0]; p.ore = p.gas = 999; const w = s.units.find((u) => u.owner === 0), c = s.blds[0]; s.cmd(0, { c: 'build', ids: [w.id], type: 'factory', tx: c.tx + 7, ty: c.ty }); assert(!w.orders.some((o) => o.t === 'build')); },
  'you cannot command enemy units'() { const s = make(), u = s.units.find((q) => q.owner === 1), o = JSON.stringify(u.orders); s.cmd(0, { c: 'stop', ids: [u.id] }); assert.equal(JSON.stringify(u.orders), o); },
  'an anchored Bastion outranges a turret, and Breakers cannot hit aircraft'() {
    const s = make(), t = s.addBld(1, 'turret', 32, 9, true), u = s.addUnit(0, 'bastion', 32.5 * T, 20 * T), spot = s.addUnit(0, 'kestrel', 32.5 * T, 18 * T);
    s.cmd(0, { c: 'hold', ids: [spot.id] }); s.cmd(0, { c: 'siege', ids: [u.id] }); run(s, 30); assert(t.dead); assert.equal(u.hp, u.max);
    assert(!s.canHit(K.UNITS.breaker.w, spot));
  },
  'fog hides units, and buildings stay remembered'() {
    const s = make(), c = s.blds.find((b) => b.owner === 1); assert(!s.canSee(0, c));
    const u = s.addUnit(0, 'kestrel', c.x, c.y); s.updVision(); assert(s.canSee(0, c)); s.kill(u); s.updVision(); assert(!s.canSee(0, c)); assert(s.players[0].ghosts.has(c.id));
  },
  'a side that cannot rebuild has its buildings revealed'() {
    const s = make(), d = s.addBld(1, 'depot', 44, 16, true); s.updVision(); assert(!s.players[0].ghosts.has(d.id));
    for (const e of [...s.units, ...s.blds]) if (e.owner === 1 && e !== d) s.kill(e); s.updVision(); assert(s.players[0].ghosts.has(d.id));
  },
  'every faction fills every role, and hotkeys never clash'() {
    const uniq = (l, what) => assert.equal(new Set(l).size, l.length, what + ' ' + l);
    for (const f of Object.values(K.FACTIONS)) {
      for (const r of K.ROLES) assert(K.BUILDINGS[f.b[r]], f.id + ' ' + r);
      uniq(K.ROLES.map((r) => K.BUILDINGS[f.b[r]].key), f.id + ' buildings');
      for (const r of K.ROLES) { const d = K.BUILDINGS[f.b[r]]; if (d.trains) uniq(d.trains.map((t) => K.UNITS[t].key), d.id); if (d.research) uniq(d.research.map((t) => K.UPGRADES[t].key), d.id); if (d.req) assert.equal(K.BUILDINGS[d.req].faction, f.id); }
    }
  },
  'a Tender becomes its building, which must stand on bloom'() {
    const s = make('ember', 'mycel'), p = s.players[0], c = s.blds[0], w = s.units.find((u) => u.owner === 0), spot = () => { for (let r = 3; r < 11; r++) for (let a = 0; a < 6.3; a += 0.2) { const x = Math.round(c.tx + Math.cos(a) * r), y = Math.round(c.ty + Math.sin(a) * r); if (s.canPlace(0, 'den', x, y)) return { x, y }; } };
    p.ore = 9999; const at = spot(); assert(at); assert(!s.canPlace(0, 'den', 48, 48));
    s.cmd(0, { c: 'build', ids: [w.id], type: 'den', tx: at.x, ty: at.y }); run(s, 15); assert(!s.get(w.id)); const d = s.blds.find((b) => b.type === 'den'); assert(d && !d.done); run(s, 40); assert(d.done);
    const n = s.units.length; s.cmd(0, { c: 'train', ids: [d.id], type: 'nipper' }); run(s, 16); assert.equal(s.units.length, n + 2);
  },
  'cancelling a growing building gives the Tender back'() { const s = make('ember', 'mycel'), b = s.addBld(0, 'den', s.blds[0].tx + 8, s.blds[0].ty, false), n = s.units.length; s.cmd(0, { c: 'cancel', ids: [b.id] }); assert.equal(s.units.length, n + 1); assert(s.units.at(-1).def.worker); },
  'bloom dies back with its source, and the swarm heals'() {
    const s = make('ember', 'mycel'), b = s.addBld(0, 'pod', 48, 48, true); assert(s.players[0].bloom[48 * K.N + 48]); s.kill(b); assert(!s.players[0].bloom[48 * K.N + 48]);
    const u = s.addUnit(0, 'mauler', 30 * T, 15 * T); u.hp = 100; run(s, 10); assert(u.hp > 130);
  },
  'Lumen buildings finish alone and stop without power'() {
    const s = make('ember', 'lumen'), p = s.players[0]; p.ore = 9999; const q = s.addBld(0, 'beacon', 48, 48, true), h = s.addBld(0, 'hall', 51, 48, false); run(s, 40); assert(h.done && h.powered); assert(!s.canPlace(0, 'hall', 48, 20));
    s.cmd(0, { c: 'train', ids: [h.id], type: 'sentinel' }); s.kill(q); assert(!h.powered); run(s, 30); assert.equal(h.queue.length, 1); s.addBld(0, 'beacon', 48, 48, true); run(s, 30); assert.equal(h.queue.length, 0);
  },
  'shields take the hit first and recharge, hull does not'() {
    const s = make('ember', 'lumen'), u = s.addUnit(0, 'sentinel', 30 * T, 15 * T); s.hurt(u, u.sh + 21, 1); assert.equal(u.sh, 0); assert.equal(u.hp, u.max - 20); run(s, 30); assert.equal(u.sh, u.shMax); assert.equal(u.hp, u.max - 20);
  },
  'Lancers blink only once learned, and never out of sight'() {
    const s = make('ember', 'lumen'), u = s.addUnit(0, 'lancer', 30 * T, 15 * T), x = u.x; s.updVision();
    s.cmd(0, { c: 'blink', ids: [u.id], x: x + 500, y: u.y }); assert.equal(u.x, x);
    s.players[0].up.phase = 1; s.cmd(0, { c: 'blink', ids: [u.id], x: x + 500, y: u.y }); assert(u.x > x && u.x - x <= 6 * T + 1); const x2 = u.x; s.cmd(0, { c: 'blink', ids: [u.id], x, y: u.y }); assert.equal(u.x, x2);
  },
  'a Popper takes a crowd with it'() {
    const s = make('ember', 'mycel'), p = s.addUnit(0, 'popper', 30 * T, 15 * T), l = []; for (let i = 0; i < 4; i++) l.push(s.addUnit(1, 'trooper', 30 * T + 60 + i * 12, 15 * T)); for (const u of l) s.cmd(1, { c: 'hold', ids: [u.id] }); p.hp = p.max = 9999; s.updVision(); s.cmd(0, { c: 'attack', ids: [p.id], id: l[0].id }); run(s, 3); assert(p.dead); assert(l.every((u) => u.hp < u.max));
  },
  'a worker told to mine or repair is left to it'() {
    const s = make(), h = new K.AI(s, 0, 'steward'), c = s.blds[0], v = s.res.find((r) => r.type === 'gas' && Math.hypot(r.x - c.x, r.y - c.y) < 400), x = s.addBld(0, 'extractor', v.tx, v.ty, true), go = (sec) => { for (let i = 0; i < sec * 30; i++) { s.step(); h.tend(false); s.events.length = 0; } };
    const crew = () => s.units.filter((u) => u.owner === 0 && u.orders[0] && u.orders[0].id === x.id); s.players[0].ore = 5000; go(8); assert.equal(crew().length, 3);
    // Off gas: it mines ore, and nobody takes its place.
    const w = crew()[0], ore = s.res.find((r) => r.type === 'ore' && Math.hypot(r.x - c.x, r.y - c.y) < 400); h.tell(w, ore.id); go(20); assert.equal(s.get(w.orders[0].id).type, 'ore'); assert.equal(crew().length, 2);
    // Repair, then back to ore. Then on to gas again.
    c.hp = c.max - 60; h.tell(w, c.id, true); assert.equal(w.orders[0].t, 'repair'); go(20); assert(c.hp >= c.max); assert.equal(s.get(w.orders[0].id).type, 'ore');
    h.tell(w, x.id); go(8); assert(crew().includes(w)); assert.equal(crew().length, 3);
    // Away from the gas for a repair, it keeps its place.
    for (let i = 0; i < 900 && w.inside; i++) s.step(); c.hp = c.max - 150; h.tell(w, c.id, true); go(3); assert.equal(w.orders[0].t, 'repair'); assert.equal(crew().length, 2); go(25); assert(crew().includes(w)); assert.equal(crew().length, 3);
    // Asked while down in the gas: it obeys once it is out.
    for (let i = 0; i < 900 && !w.inside; i++) s.step(); assert(w.inside); h.tell(w, ore.id); assert(w.asked); go(6); assert.equal(s.get(w.orders[0].id).type, 'ore'); assert(!w.inside);
    // When the gas runs out, the helper takes over again.
    h.tell(w, x.id); go(1); v.amount = 0; go(12); assert(!w.told); assert.equal(s.get(w.orders[0].id).type, 'ore');
  },
  'every race has a full set of buildings, and every unit can be trained'() {
    for (const f of Object.values(K.FACTIONS)) {
      for (const r of K.ROLES) assert(f.b[r], f.id + ' has no ' + r);
      const own = Object.values(K.BUILDINGS).filter((d) => d.faction === f.id), made = own.flatMap((d) => d.trains || []);
      for (const d of Object.values(K.UNITS)) if (d.faction === f.id) { if (!d.life && !d.extra) assert(made.includes(d.id), d.id); if (d.req) assert.equal(K.BUILDINGS[d.req].faction, f.id); }
      for (const [r, m] of Object.entries(f.mix)) assert.deepEqual(Object.keys(m).sort(), K.BUILDINGS[f.b[r]].trains.slice().sort());
    }
  },
  'webs slow, Reavers drink shields and flames spread'() {
    const s = make('ember', 'mycel', 'lumen'), x = 1000, y = 1000; const t = s.addUnit(1, 'monolith', x, y), v = s.speed(t); s.strike(t, 1, K.UNITS.webber.w, 0, 0); assert.equal(s.speed(t), v / 2); run(s, 3); assert.equal(s.speed(t), v);
    const r = s.addUnit(1, 'reaver', x, y + 60), n = s.addUnit(0, 'mauler', x + 20, y + 60); r.sh = 0; s.strike(n, 20, r.def.w, 1, r.id); assert.equal(r.sh, 10);
    const q = make(), f = q.addUnit(0, 'scorcher', x, y), l = [0, 1, 2].map((i) => q.addUnit(1, 'trooper', x + 50, y - 20 + i * 20)); q.fire(f, l[1], f.def.w); for (const u of l) assert(u.hp < u.max);
  },
  'a Brooder hatches biters that soon die and count for nothing'() {
    const s = make('ember', 'mycel'), b = s.addUnit(0, 'brooder', 1000, 1000); s.addUnit(1, 'bastion', 1180, 1000).hp = 1e6; const lost = s.players[0].stats.lost; let seen = 0;
    for (let i = 0; i < 300; i++) { s.step(); seen = Math.max(seen, s.units.filter((u) => u.type === 'mite').length); } assert(seen >= 1, 'none hatched');
    s.kill(b); s.shots = []; run(s, 10); assert(!s.units.some((u) => u.type === 'mite')); assert.equal(s.players[0].stats.lost, lost + 1);
  },
  'support buildings mend, shield and speed up'() {
    const mend = (n) => { const s = make(), c = s.blds[0], u = s.addUnit(0, 'bastion', c.x + 200, c.y + 60), m = s.addUnit(0, 'trooper', c.x + 230, c.y + 60); for (let i = 0; i < n; i++) s.addBld(0, 'station', c.tx + 6, c.ty + i * 3, true); u.hp = 50; m.hp = 20; run(s, 5); assert.equal(m.hp, 20); return u.hp - 50; };
    assert.equal(mend(0), 0); const one = mend(1); assert(Math.abs(one - 25) < 3, one); assert(Math.abs(mend(2) - one) < 3, 'two bays add up');
    const s = make('ember', 'lumen'), c = s.blds[0], u = s.addUnit(0, 'lancer', c.x + 200, c.y + 60); s.addBld(0, 'aegis', c.tx + 6, c.ty, true); u.sh = 0; u.lastHit = s.time + 99; run(s, 3); assert(u.sh > 15, 'shield ' + u.sh);
    const time = (fast) => { const q = make('ember', 'mycel'), h = q.blds[0]; if (fast) q.addBld(0, 'nursery', h.tx + 6, h.ty, true); q.players[0].ore = 99; q.cmd(0, { c: 'train', ids: [h.id], type: 'tender' }); let t = 0; while (h.queue.length) { q.step(); t++; } return t; };
    assert(Math.abs(time(false) / time(true) - 1.25) < 0.03);
  },
  'a Tug repairs vehicles but not soldiers'() { const s = make(), t = s.addUnit(0, 'tug', 1000, 1000), v = s.addUnit(0, 'bastion', 1040, 1000), m = s.addUnit(0, 'trooper', 1000, 1040); v.hp = 100; m.hp = 20; run(s, 3); assert(v.hp > 118); assert.equal(m.hp, 20); assert(t.healT); },
  'a Howitzer reaches far but not close, and never aircraft'() {
    const s = make(), c = s.blds[0], h = s.addBld(0, 'howitzer', c.tx + 7, c.ty, true); s.addUnit(0, 'kestrel', h.x + 250, h.y); run(s, 0.3);
    const far = s.addUnit(1, 'medic', h.x + 300, h.y); assert.equal(s.acquire(h, h.def.w1.range * T), far); s.kill(far); s.addUnit(1, 'medic', h.x + 60, h.y); s.addUnit(1, 'kestrel', h.x + 200, h.y); assert.equal(s.acquire(h, h.def.w1.range * T), null);
  },
  'survival opens with the same small base for every race, on every map'() {
    for (const map in K.MAPS) for (const f of Object.keys(K.FACTIONS)) {
      const s = new K.Sim({ map, seed: 3, mode: 'survival', players: [{ faction: f }, { faction: 'mycel' }] });
      assert.equal(s.blds.map((b) => b.def.role).sort().join(), 'barracks,core,depot,extractor', map + ' ' + f); assert(s.blds.every((b) => b.powered && b.owner === 0)); assert(s.players[0].supply <= s.players[0].cap); assert(s.units.some((u) => !u.def.worker));
    }
  },
  'waves come on time, grow, reach the base and end the match'() {
    for (const f of Object.keys(K.FACTIONS)) {
      const s = new K.Sim({ map: 'hollow', seed: 3, mode: 'survival', players: [{ faction: 'vanguard' }, { faction: f }] }), w = new K.Waves(s, 'normal');
      for (let i = 0; i < 59 * 30; i++) { s.step(); w.update(); } assert.equal(s.wave.n, 0); for (let i = 0; i < 90; i++) { s.step(); w.update(); } assert.equal(s.wave.n, 1);
      const ore = s.players[0].ore; for (const u of s.units.slice()) if (u.owner === 1) s.kill(u, 0); for (let i = 0; i < 40; i++) { s.step(); w.update(); } assert.equal(s.wave.beaten, 1); assert(s.players[0].ore > ore + 60); assert(s.wave.next - s.time < 26);
      for (let n = 1; n < 40; n++) { const l = w.pick(n); assert(l.length && l.length < 75, f + ' wave ' + n); assert(l.some((t) => K.UNITS[t].w)); for (const t of l) assert.equal(K.UNITS[t].faction, f); }
      assert(w.worth(6) > w.worth(5)); while (s.winner === null && s.time < 1500) { s.step(); w.update(); s.events.length = 0; } assert.equal(s.winner, 1, f + ' never broke through');
    }
  },
  'Orcs hit harder the more of them are on one victim, and with skulls at home'() {
    const s = make('ember', 'orc'), c = s.blds[0], t = s.addUnit(1, 'bastion', 1060, 1000), l = [0, 1, 2, 3, 4, 5].map((i) => s.addUnit(0, 'dragger', 1000, 940 + i * 20)), near = (a, b) => assert(Math.abs(a - b) < 0.001, a + ' is not ' + b);
    near(s.spite(l[0], t), 1); near(s.spite(l[0], t), 1); near(s.spite(l[1], t), 1.05); for (const u of l) s.spite(u, t); near(s.spite(l[0], t), 1.2); s.players[0].up.gore = 1; near(s.spite(l[0], t), 1.36); s.time += 3; near(s.spite(l[0], t), 1);
    near(s.spite(s.addUnit(1, 'trooper', 1100, 1000), l[0]), 1); const h = s.addBld(0, 'skullheap', c.tx + 6, c.ty, true); for (let i = 0; i < 25; i++) s.kill(s.addUnit(1, 'trooper', 1500, 1000), 0); s.time += 3; near(s.spite(l[0], t), 1.2); s.kill(h, 1); near(s.spite(l[0], t), 1);
  },
  'an Orc kill brings training on'() { const s = make('ember', 'orc'), b = s.blds[0], q = { k: 'unit', type: 'drudge', t: 0, time: 20, on: true }; b.queue.push(q); s.kill(s.addUnit(1, 'breaker', 1000, 1000), 0); assert.equal(q.t, 1.2); s.kill(s.addUnit(1, 'breaker', 1000, 1000)); assert.equal(q.t, 1.2); },
  'hooks haul units in, rams throw them back, and neither goes through walls or moves flyers'() {
    const s = make('ember', 'orc'), { x, y } = s.nav.nearestFree(s.blds[0].x + 250, s.blds[0].y), d = s.addUnit(0, 'dragger', x, y), a = s.addUnit(1, 'trooper', x + 90, y); s.strike(a, 1, d.def.w, 0, d.id); assert(a.x < x + 60 && a.x > x + 15);
    const h = s.addUnit(0, 'ramhog', x, y), b = s.addUnit(1, 'trooper', x + 30, y); s.strike(b, 1, h.def.w, 0, h.id); assert(b.x > x + 50); const f = s.addUnit(1, 'kestrel', x + 90, y); s.strike(f, 1, d.def.w, 0, d.id); assert.equal(f.x, x + 90);
    for (let i = 0; i < 60; i++) s.strike(b, 0.01, h.def.w, 0, h.id); assert(s.nav.freeAt(b.x, b.y));
  },
  'a Retcher softens its victim up, a Clinger slows it, a Snatcher holds small ones'() {
    const s = make('ember', 'orc'), { x: X, y: Y } = s.nav.nearestFree(s.blds[0].x + 250, s.blds[0].y), t = s.addUnit(1, 'dart', X, Y), hit = () => { const was = t.hp; s.hurt(t, 10, 0, 0); return was - t.hp; }; assert.equal(hit(), 10); s.strike(t, 1, K.UNITS.retcher.w, 0, 0); assert(Math.abs(hit() - 11.5) < 0.001); s.time += 5; assert.equal(hit(), 10);
    s.strike(t, 1, K.UNITS.clinger.w, 0, 0); assert.equal(s.speed(t), t.def.speed / 2); const b = s.addUnit(0, 'snatcher', X, Y - 10), c = s.addUnit(0, 'snatcher', X, Y - 20), big = s.addUnit(1, 'bastion', X + 90, Y);
    s.strike(big, 1, b.def.w, 0, b.id); assert(!big.heldT); s.strike(t, 1, b.def.w, 0, b.id); const until = t.heldT; assert(until > s.time); s.cmd(1, { c: 'move', ids: [t.id], x: X + 200, y: Y }); s.time += 0.1; const x = t.x; s.updUnit(t); assert.equal(t.x, x); s.time += 1.6; s.strike(t, 1, c.def.w, 0, c.id); assert.equal(t.heldT, until); s.updUnit(t); assert(t.x !== x);
  },
  'a Foulmouth draws fire, but not from units with an order of their own'() {
    const s = make('ember', 'orc'), { x, y } = s.nav.nearestFree(s.blds[0].x + 250, s.blds[0].y), m = s.addUnit(0, 'foulmouth', x, y), d = s.addUnit(0, 'drudge', x + 90, y), a = s.addUnit(1, 'trooper', x + 110, y), b = s.addUnit(1, 'trooper', x + 110, y + 20); s.updVision(); s.cmd(1, { c: 'attack', ids: [b.id], id: d.id });
    s.updUnit(m); assert.equal(a.bait, m.id); s.updUnit(a); s.updUnit(b); assert.equal(a.target, m.id); assert.equal(b.target, d.id); s.kill(m, 1); s.updUnit(a); assert.notEqual(a.target, m.id);
  },
  'a Glutton grows with its first five kills'() { const s = make('ember', 'orc'), u = s.addUnit(0, 'glutton', 1000, 1000), was = u.max; for (let i = 0; i < 8; i++) { u.hp = 50; s.hurt(s.addUnit(1, 'trooper', 1000, 1000), 999, 0, u.id); } assert.equal(u.meals, 5); assert(Math.abs(u.max - was * 1.6) < 0.01); assert(u.hp > 200); },
  'a Bonehorn hits all in its line and nothing beside it, and a Gutbag bursts'() {
    const s = make('ember', 'orc'), u = s.addUnit(0, 'bonehorn', 1000, 1000), at = (x, y) => s.addUnit(1, 'trooper', x, y), l = [at(1060, 1000), at(1120, 1000), at(1200, 1005)], o = [at(1100, 1060), at(940, 1000)]; s.fire(u, l[0], u.def.w); for (const t of l) assert(t.hp < t.max); for (const t of o) assert.equal(t.hp, t.max);
    const g = s.addUnit(0, 'gutbag', 1500, 1000), n = at(1520, 1000); s.kill(g, 1); assert(n.dead || n.hp < n.max);
  },
  'ore lasts for ever in survival only'() { for (const mode of ['full', 'survival']) { const s = new K.Sim({ map: 'ember', seed: 3, mode, players: [{ faction: 'lumen' }, { faction: 'mycel' }] }), sum = () => s.res.reduce((a, r) => a + r.amount, 0), was = sum(); run(s, 30); assert.equal(sum() === was, mode === 'survival'); } },
  'missions offer only their own buildings and units'() {
    for (const m of K.MISSIONS) {
      assert(K.MAPS[m.map] && K.LEVELS[m.level] && m.brief && m.tip, m.name); for (const r of m.roles) { const q = K.BUILDINGS[K.FACTIONS[m.race].b[r]].req; assert(!q || m.roles.includes(K.BUILDINGS[q].role), `${m.name}: ${r} needs ${q}`); }
      const s = new K.Sim({ map: m.map, seed: 3, mode: m, players: [{ faction: m.race }, { faction: m.foe }] }), f = s.players[0].f; for (const r of K.ROLES) assert.equal(s.offers(0, f.b[r]), m.roles.includes(r)); assert(s.offers(1, s.players[1].f.b.factory)); assert.equal(s.judge(), undefined); assert.equal(s.winner, null, m.name);
    }
  },
  'each mission goal can be won and lost'() {
    const at = (id) => { const m = K.MISSIONS[id - 1]; return new K.Sim({ map: m.map, seed: 3, mode: m, players: [{ faction: m.race }, { faction: m.foe }] }); }; let s;
    s = at(1); new K.Waves(s, 'easy'); s.wave.beaten = 4; s.step(); assert.equal(s.winner, 0); s = at(1); new K.Waves(s, 'easy'); s.kill(s.blds.find((b) => b.def.drop), 1); s.step(); assert.equal(s.winner, 1);
    s = at(2); new K.Waves(s, 'easy'); s.time = 299.99; s.step(); assert.equal(s.winner, 0);
    s = at(4); s.players[0].stats.ore = 4000; s.step(); assert.equal(s.winner, 0); s = at(4); s.time = 419.99; s.step(); assert.equal(s.winner, 1); assert.equal(s.how, 'time');
    s = at(5); s.kill(s.get(s.players[1].core), 0); s.step(); assert.equal(s.winner, 0);
  },
  'convoy trucks cross every map, and count when destroyed or gone'() {
    for (const map in K.MAPS) {
      const m = K.MISSIONS[2], s = new K.Sim({ map, seed: 3, mode: m, players: [{ faction: 'vanguard' }, { faction: 'vanguard' }] }), c = new K.Convoy(s); let seen = 0;
      while (s.winner === null && s.time < 600) { s.step(); c.update(); s.events.length = 0; const t = s.units.filter((u) => u.cargo === 'truck'); seen = Math.max(seen, t.length); if (t.length && s.tick % 6 === 0 && t[0].seenAt) assert(s.canSee(0, t[0])); if (t.length) t[0].seenAt = 1; }
      assert(seen >= 3, map); assert.equal(s.winner, 1, map + ' trucks never arrived'); assert.equal(s.how, 'trucks'); assert(s.time < 330, map + ' took ' + s.time);
      const q = new K.Sim({ map, seed: 3, mode: m, players: [{ faction: 'vanguard' }, { faction: 'vanguard' }] }), d = new K.Convoy(q); while (q.winner === null && q.time < 600) { q.step(); d.update(); for (const u of q.units.slice()) if (u.cargo === 'truck') q.kill(u, 0); } assert.equal(q.winner, 0);
    }
  },
  'losing every building ends the match'() { const s = make(); s.kill(s.blds.find((b) => b.owner === 1), 0); run(s, 0.1); assert.equal(s.winner, 0); },
};
let bad = 0;
for (const [n, f] of Object.entries(tests)) try { f(); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + e.message.split('\n')[0]); }
process.exit(bad ? 1 : 0);
