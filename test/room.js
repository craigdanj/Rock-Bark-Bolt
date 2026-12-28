// Plays whole Wi-Fi matches between pretend phones and checks that they always agree. node test/room.js
const assert = require('assert'), K = require('./load.js');
// A pretend network: messages arrive in order, each after a delay.
class Net {
  constructor(delay) { this.now = 0; this.q = []; this.delay = delay; this.seed = 7; this.host = null; }
  rnd() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
  post(from, to, f) { const key = from.n + '>' + to.n, at = Math.max((this.last = this.last || {})[key] || 0, this.now + this.delay * (0.5 + this.rnd() * 2)); this.last[key] = at; this.q.push({ at, f }); }
  run(dt) { for (; dt > 0.02; dt -= 0.01) this.run(0.01); this.now += dt; for (;;) { const i = this.q.findIndex((m) => m.at <= this.now); if (i < 0) return; this.q.sort((a, b) => a.at - b.at); this.q.shift().f(); } }
  link(n) {
    const net = this, l = { n, on: {}, peers: new Map(), host() { net.host = l; }, announce() {},
      join() { const h = net.host; l.peers.set(0, h); h.peers.set(n, l); net.post(l, h, () => h.on.open?.(n)); net.post(h, l, () => l.on.open?.(0)); },
      send(id, t) { const p = l.peers.get(id); if (p) net.post(l, p, () => p.on.data?.(p === net.host ? n : 0, t)); },
      drop(id) { const p = l.peers.get(id); l.peers.delete(id); if (p) net.post(l, p, () => { p.peers.delete(p === net.host ? n : 0); p.on.close?.(p === net.host ? n : 0); }); },
      stop() { for (const id of [...l.peers.keys()]) l.drop(id); } };
    return l;
  }
}
// A phone: a room, its copy of the match, and somebody giving simple orders.
class Phone {
  constructor(net, n, race, speed = 1) {
    this.speed = speed; this.acc = 0; this.notes = []; this.n = n;
    this.room = new K.Room(net.link(n), { name: 'P' + n, race }, { room() {}, go: (setup, me) => { this.table = new K.Table(structuredClone(setup)); this.me = me; this.room.ready(); }, gone: (why) => { this.gone = why; } });
  }
  frame(dt) {
    if (!this.table || this.gone || this.asleep) return; this.acc += dt * this.speed * this.room.pace(); 
    while (this.acc >= K.DT) { if (this.table.sim.winner !== null) { if (this.room.playing) this.room.over(); this.acc = 0; break; } if (!this.room.before(this.table)) { this.acc = 0; break; } this.acc -= K.DT; this.table.step(); this.table.sim.events.length = 0; if (this.table.sim.tick % 20 === this.n) this.play(); }
    this.wait = this.room.waiting(dt);
  }
  play() {
    const s = this.table.sim, id = this.me, p = s.players[id], order = (c) => this.room.order(c), mine = s.blds.filter((b) => b.owner === id), army = s.units.filter((u) => u.owner === id && !u.def.worker && !u.def.life), men = s.units.filter((u) => u.owner === id && u.def.worker && !u.inside);
    const role = p.supply + 6 > p.cap ? 'depot' : mine.filter((b) => b.def.role === 'barracks').length < 2 ? 'barracks' : '', core = mine.find((b) => b.def.drop), d = role && K.BUILDINGS[p.f.b[role]];
    if (core && d && p.ore >= d.ore && men.length && !men.some((w) => w.orders.some((o) => o.t === 'build'))) { const at = s.spot(id, d.id, core, 1); if (at) order({ c: 'build', ids: men.map((u) => u.id), type: d.id, tx: at.tx, ty: at.ty }); }
    for (const b of mine) if (b.def.role === 'barracks' && b.done && !b.repeat) order({ c: 'repeat', ids: [b.id], type: b.def.trains[0] });
    const foe = s.players.find((q) => q.alive && !s.ally(q.id, id)); if (army.length > 10 && foe) order({ c: 'amove', ids: army.map((u) => u.id), x: foe.start.x, y: foe.start.y });
  }
}
const party = (o = {}) => { const net = new Net(o.delay ?? 0.04), F = Object.keys(K.FACTIONS), l = (o.speeds || [1, 1, 1, 1]).map((v, i) => new Phone(net, i, F[i % 4], v)); l[0].room.host(); for (const p of l.slice(1)) p.room.join(); net.run(1); o.set?.(l[0].room); net.run(1); assert.equal(l[0].room.seats.length, l.length); return { net, l, run: (sec, each) => { for (let t = 0; t < sec; t += 1 / 60) { net.run(1 / 60); for (const p of l) p.frame(1 / 60); if (each && each() === false) return; } } }; };
const tests = {
  'four phones agree for a whole match'() {
    const { l, run } = party({ set: (r) => { [0, 0, 1, 1].forEach((t, i) => r.setTeam(i, t)); } }); assert.equal(l[3].room.seats.length, 4); l[0].room.start(); run(900, () => l.some((p) => !p.table || p.table.sim.winner === null));
    const w = l.map((p) => p.table.sim.winner); assert(w[0] !== null, 'no winner after 15 minutes'); assert(w.every((x) => x === w[0]), w.join()); assert(l.every((p) => !p.gone)); assert.equal(new Set(l.map((p) => p.table.print())).size, 1); assert.equal(new Set(l.map((p) => p.table.sim.tick)).size, 1);
    assert(l[0].room.prints.size > 0); run(1); assert(l.every((p) => !p.room.playing)); // and back in the room
  },
  'a slow phone and a slow network only slow things down'() { const { l, run } = party({ delay: 0.2, speeds: [1, 0.6, 1] }); l[0].room.setTeam(1, 2); l[0].room.start(); run(60); assert(l.every((p) => !p.gone)); const t = l.map((p) => p.table.sim.time); assert.equal(l[0].room.seats.length, 3); assert(t[0] > 25 && t[0] - t[1] < 5, t.join()); },
  'the host can go on without a phone that has gone quiet, and the computer takes over'() {
    const { l, run } = party({ speeds: [1, 1, 1] }); l[0].room.start(); run(20); l[2].asleep = true; run(8); const t = l[0].table.sim.time; assert(l[0].wait && l[0].wait.who === 'P2' && !l[0].wait.drop); assert.equal(l[1].wait.who, 'P2'); run(10); assert.equal(l[0].table.sim.time, t); assert(l[0].wait.drop);
    l[0].room.goOn(); run(10); assert(l[0].table.sim.time > t + 5); assert.equal(l[0].table.people.size, 2); assert.equal(l[1].table.people.size, 2); assert.equal(l[0].table.ais.length, 1); assert(l[2].gone);
  },
  'when the host leaves, the others are told'() { const { l, run } = party({ speeds: [1, 1] }); l[0].room.start(); run(5); l[0].room.leave(); run(1); assert.equal(l[1].gone, 'The host has left'); },
  'phones that disagree are caught'() { const { l, run } = party({ speeds: [1, 1] }); l[0].room.start(); run(5); l[1].table.sim.players[0].ore += 1; run(12); assert(/no longer agree/.test(l[0].gone) && /no longer agree/.test(l[1].gone)); },
  'four friends can defend together'() {
    const { l, run } = party({ set: (r) => r.setMode('survival') }); l[0].room.start(); run(240); const s = l[0].table.sim; assert.equal(s.players.length, 5); assert.equal(s.wild, 4); assert(s.wave.n > 1); assert(s.ally(0, 3) && !s.ally(0, 4)); assert(l.every((p) => !p.gone && p.table.sim.wave.n >= s.wave.n - 1));
  },
  'a fifth player, another version and a late guest are turned away'() {
    const { net, l } = party(), p = new Phone(net, 4, 'orc'); p.room.join(); net.run(1); assert.equal(p.gone, 'That room is full'); l[3].room.leave(); net.run(1); assert.equal(l[0].room.seats.length, 3);
    const real = K.rulesPrint; const q = new Phone(net, 5, 'orc'); q.room.join(); K.rulesPrint = () => 'old'; net.run(0.13); K.rulesPrint = real; net.run(2); assert(q.gone === undefined || /version/.test(q.gone));
    l[0].room.start(); const z = new Phone(net, 6, 'orc'); z.room.join(); net.run(1); assert(z.gone === 'That match has already started' || z.gone === 'That room is full', z.gone);
  },
  'rubbish from another phone does no harm'() {
    const { net, l, run } = party({ speeds: [1, 1] }), link = l[1].room.link; l[0].room.start(); run(2); const k = l[1].room.match;
    for (const t of ['', '{', 'null', '[]', '7', '{"t":"hi"}', '{"t":"cmd"}', '{"t":"turn","n":0}']) link.send(0, t);
    for (const c of [null, 1, { c: 'leave' }, { c: '__proto__' }, { c: 'move', ids: 'x', x: 1, y: 1 }, { c: 'move', ids: [1], x: 1e400, y: 0 }, { c: 'move', ids: [1.5], x: 1, y: 1 }, { c: 'train', ids: [1], type: 'constructor' }, { c: 'build', ids: [1], type: 'core', tx: -4, ty: 99 }, { c: 'squad', ids: [1], n: 9 }]) link.send(0, JSON.stringify({ t: 'cmd', k, c }));
    run(10); assert(!l[0].gone && !l[1].gone); assert.equal(l[0].table.people.size, 2);
    const s = l[0].table.sim, u = s.units.find((q) => q.owner === 0); link.send(0, JSON.stringify({ t: 'cmd', k, c: { c: 'stop', ids: [u.id] } })); run(1); assert(u.orders.length, 'a guest moved the host\'s worker');
    assert.equal(K.cleanOrder({ c: 'move', ids: [3, 3], x: 5, y: 6, extra: 1 }).ids.length, 1); assert(!('extra' in K.cleanOrder({ c: 'move', ids: [3], x: 5, y: 6, extra: 1 })));
  },
  'names are kept short and plain, and nobody shares one'() { const net = new Net(0.01), a = new Phone(net, 0, 'orc'), b = new Phone(net, 1, 'orc'); a.room.me.name = b.room.me.name = 'Sam'; a.room.host(); b.room.join(); net.run(1); assert.deepEqual(a.room.seats.map((s) => s.name), ['Sam', 'Sam 2']); assert.equal(new K.Room(net.link(9), { name: '<b>Very long name indeed' }, {}).me.name, 'bVery long n'); },
};
const only = process.argv[2]; let bad = 0; for (const [n, f] of Object.entries(tests)) if (!only || n.includes(only)) { const t = Date.now(); try { f(); console.log('ok  ', n, `(${((Date.now() - t) / 1000).toFixed(1)} s)`); } catch (e) { bad++; console.log('FAIL', n, '\n    ', e.stack.split('\n').slice(0, 4).join('\n     ')); } }
process.exit(bad ? 1 : 0);
