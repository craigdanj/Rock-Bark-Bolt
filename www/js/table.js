// One match and everyone in it: the rules, the computer players and each person's workers' helper. People act on it only
// through cmd(), so the same orders in the same ticks give the same match on every phone.
(function (K) {
  const int = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : undefined), own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  const L = K.N * K.TILE, at = (v) => (typeof v === 'number' && v >= 0 && v <= L ? v : undefined), BIG = 1e9;
  // The orders a person can give, and what each needs besides the ids of who it is for.
  const ORDERS = {
    move: 'xy', amove: 'xy', patrol: 'xy', blink: 'xy', stop: '', hold: '', back: '', return: '', siege: '', unsiege: '', stim: '',
    attack: 'id', gather: 'id', repair: 'id', resume: 'id', tell: 'id fix', build: 'type tile', train: 'type', research: 'type', repeat: 'type?', cancel: 'i?', rally: 'xy id?', squad: 'n', auto: 'on', saving: 'on',
  };

  K.Table = class {
    // setup: { mode, map, seed, players: [{ name, faction, team, seat, human, level }] }. The attackers of a survival match come last.
    constructor(setup) {
      const mode = setup.mission ? K.MISSIONS[setup.mission - 1] : setup.mode, s = this.sim = new K.Sim({ ...setup, mode });
      this.setup = setup; this.ais = []; this.people = new Map(); this.slow = 0;
      setup.players.forEach((p, id) => {
        if (id === s.wild) this.ais.push(new K.Waves(s, p.level)); else if (p.human) this.people.set(id, { helper: new K.AI(s, id, 'steward'), auto: true, saving: false }); else this.ais.push(new K.AI(s, id, p.level));
      });
      if (s.mode.convoy) this.ais.push(new K.Convoy(s));
    }
    cmd(pid, c) {
      const s = this.sim, me = this.people.get(pid); if (!me || s.winner !== null) return;
      const mine = (c.ids || []).map((i) => s.get(i)).filter((e) => e && e.owner === pid);
      switch (c.c) {
        case 'auto': me.auto = c.on; break; // whether main buildings keep making workers
        case 'saving': me.saving = c.on; break; // a building is waiting for money, so train nothing by itself
        case 'repeat': for (const b of mine) if (b.kind === 'bld' && (!c.type || (b.def.trains || []).includes(c.type))) b.repeat = c.type || null; break;
        case 'tell': for (const w of mine) if (w.def.worker) me.helper.tell(w, c.id, !!c.fix); break;
        case 'back': s.cmd(pid, { c: 'stop', ids: c.ids }); for (const w of mine) if (w.def.worker) s.backToWork(w); break;
        case 'leave': // the computer takes over for someone who has gone
          this.people.delete(pid); if (s.players[pid].alive) { this.ais.push(new K.AI(s, pid, 'normal')); s.tell(`${s.players[pid].name} has left. The computer takes over`, undefined, undefined, 'info'); } break;
        default: s.cmd(pid, c);
      }
    }
    step() {
      const s = this.sim; s.step(); for (const a of this.ais) a.update();
      const slow = s.time >= this.slow; if (slow) this.slow = s.time + 0.4;
      for (const [id, q] of this.people) {
        const p = s.players[id]; q.helper.tend(q.auto && !q.saving && p.supply + 4 <= p.cap); // leave some room for fighters
        if (slow && !q.saving) for (const b of s.blds) if (b.owner === id && b.repeat && b.done && !b.queue.length) { const d = K.UNITS[b.repeat]; if (p.supply + d.supply * (d.count || 1) <= p.cap && s.afford(id, d, true) && !(d.req && !s.has(id, d.req))) s.cmd(id, { c: 'train', ids: [b.id], type: b.repeat }); }
      }
    }
    // A number that differs as soon as two phones disagree about anything that matters.
    print() {
      const s = this.sim, f = new Float64Array(1), w = new Int32Array(f.buffer); let h = s.seed | 0; const add = (v) => { f[0] = v; h = Math.imul(h ^ w[0], 16777619); h = Math.imul(h ^ w[1], 16777619); h ^= h >>> 13; };
      for (const p of s.players) { add(p.ore); add(p.gas); } for (const l of [s.units, s.blds]) for (const e of l) { add(e.id); add(e.x); add(e.y); add(e.hp); } return h >>> 0;
    }
  };

  // Orders from other phones are rebuilt from the parts we know, so nothing unexpected gets in. Null when it is no good.
  K.cleanOrder = function (c) {
    if (!c || !own(ORDERS, c.c)) return null; const out = { c: c.c }, need = ORDERS[c.c].split(' ');
    if (!need.includes('on')) { if (!Array.isArray(c.ids) || c.ids.length > 400) return null; out.ids = [...new Set(c.ids)]; if (out.ids.some((i) => int(i, 1, BIG) === undefined)) return null; }
    for (const n of need) {
      if (n === 'xy') { out.x = at(c.x); out.y = at(c.y); if (out.x === undefined || out.y === undefined) return null; }
      if (n === 'id' || (n === 'id?' && c.id)) { out.id = int(c.id, 1, BIG); if (!out.id) return null; }
      if (n === 'fix') out.fix = !!c.fix; if (n === 'on') out.on = !!c.on;
      if (n === 'type' || (n === 'type?' && c.type)) { if (!own(c.c === 'build' ? K.BUILDINGS : c.c === 'research' ? K.UPGRADES : K.UNITS, c.type)) return null; out.type = c.type; }
      if (n === 'tile') { out.tx = int(c.tx, 0, K.N - 1); out.ty = int(c.ty, 0, K.N - 1); if (out.tx === undefined || out.ty === undefined) return null; }
      if (n === 'n') { out.n = int(c.n, 0, 2); if (out.n === undefined) return null; } if (n === 'i?' && c.i !== undefined) { out.i = int(c.i, 0, 4); if (out.i === undefined) return null; }
    }
    return out;
  };

  // A fingerprint of the rules themselves. Phones can only play together when theirs are the same.
  K.rulesPrint = function () {
    const t = [K.Sim, K.AI, K.Waves, K.Nav, K.Table, K.makeMap, K.noise, K.sin, K.cos, K.atan2].join() + JSON.stringify([K.UNITS, K.BUILDINGS, K.UPGRADES, K.FACTIONS, K.MODES, K.LEVELS, K.MAPS, K.MAX_SUPPLY]) + Object.values(K.MAPS).map((m) => m.wall).join();
    let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36);
  };
})(globalThis.K);
