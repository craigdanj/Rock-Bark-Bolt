// The attackers in a survival match. They have no base: each wave arrives where the enemy base would be.
(function (K) {
  const T = K.TILE, hyp = K.hyp;
  const FIRST = 60, GAP = 25, LONGEST = 75; // seconds: before the first wave, after a wave is beaten, and between waves at most
  const SIZE = { easy: 0.65, normal: 1, hard: 1.4 };

  K.Waves = class {
    constructor(sim, level) {
      this.sim = sim; this.size = SIZE[level] * (sim.mode.size || 1); this.id = sim.wild; this.crew = this.id; this.p = sim.players[this.id]; this.at = this.p.start; this.think = 0;
      sim.wave = { n: 0, next: FIRST, beaten: 0, left: 0 }; // n: latest wave, next: when the following one comes
    }
    // What wave n is worth, in gems and magic. crew: how many defend together.
    worth(n) { return (120 + 95 * n + 14 * n * n) * this.size * this.crew; }
    // Which units come: soldiers first, then vehicles from wave 3 and flyers from wave 5. Every fifth wave is led by the biggest.
    pick(n) {
      const s = this.sim, mix = this.p.f.mix, U = K.UNITS, out = [], cost = (t) => (U[t].ore + U[t].gas) / (U[t].count || 1), add = (t) => { for (let i = 0; i < (U[t].count || 1); i++) out.push(t); left -= U[t].ore + U[t].gas; };
      let left = this.worth(n);
      const pool = [...Object.entries(mix.barracks), ...(n >= 3 ? Object.entries(mix.factory) : []), ...(n >= 5 ? Object.entries(mix.starport) : [])].filter(([t]) => cost(t) < this.worth(n) * 0.4 || n < 3);
      if (n % 5 === 0) { const big = Object.keys(mix.starport).concat(Object.keys(mix.factory)).filter((t) => U[t].w).sort((a, b) => cost(b) - cost(a))[0]; for (let i = 0; i < n / 5; i++) add(big); }
      // Two or three kinds a wave, so that each one asks for a different answer.
      const kinds = []; while (kinds.length < Math.min(pool.length, n < 3 ? 1 : n < 7 ? 2 : 3)) {
        const fit = pool.filter(([t]) => !kinds.includes(t) && (kinds.length || U[t].w)); let r = s.rnd() * fit.reduce((a, [, w]) => a + w, 0); kinds.push((fit.find(([, w]) => (r -= w) <= 0) || fit[0])[0]);
      }
      for (let i = 0; left > 0 && out.length < 45 + 15 * this.crew; i++) add(kinds[i % kinds.length]);
      return out;
    }
    send() {
      const s = this.sim, w = s.wave, n = ++w.n, l = this.pick(n), c = this.at, cx = (c.tx + 2) * T, cy = (c.ty + 1.5) * T;
      // Numbers stop at about 60, so better weapons and armor keep the waves growing for ever.
      this.p.up.weapons = Math.floor((n - 1) / 5); this.p.up.plating = Math.floor((n - 1) / 6);
      l.forEach((t, i) => { const r = 14 * Math.sqrt(i) * 1.6, x = cx + K.cos(i * 2.4) * r, y = cy + K.sin(i * 2.4) * r, q = K.UNITS[t].air ? { x, y } : s.nav.nearestFree(x, y); s.addUnit(this.id, t, q.x, q.y); });
      const names = [...new Set(l)].map((t) => K.UNITS[t].name + (l.filter((q) => q === t).length > 1 ? 's' : '')), many = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0];
      s.tell(`Wave ${n}: ${many}`, cx, cy, 'wave'); w.next = s.time + LONGEST; w.fresh = true;
    }
    update() {
      const s = this.sim, w = s.wave; if (s.winner !== null || s.time < this.think) return; this.think = s.time + 0.5;
      const l = s.units.filter((u) => u.owner === this.id); w.left = l.length;
      if (w.fresh && !l.some((u) => !u.def.life)) { // beaten: a reward, and a little time to rebuild
        const ore = 60 + 15 * w.n, gas = 30 + 5 * w.n; w.fresh = false; w.beaten = w.n; w.next = Math.min(w.next, s.time + GAP); for (const p of s.players) if (p !== this.p) { p.ore += ore; p.gas += gas; }
        s.tell(`Wave ${w.n} beaten. You receive ${ore} gems and ${gas} magic`, undefined, undefined, 'info');
      }
      if (s.time >= w.next) this.send();
      // March on the nearest building.
      for (const u of l) if (!u.orders.length && !u.target) {
        let b = null, bd = 1e9; for (const q of s.blds) { const d = hyp(q.x - u.x, q.y - u.y); if (d < bd) { bd = d; b = q; } }
        if (b) s.cmd(this.id, { c: 'amove', ids: [u.id], x: b.x, y: b.y });
      }
    }
  };
})(globalThis.K);
