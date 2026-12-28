// Computer opponent. It sees only what its own units see and acts through the same commands as a player.
(function (K) {
  const T = K.TILE, N = K.N, hyp = K.hyp;

  // Build order: [building role, how many, workers needed first]
  const PLAN = [
    ['barracks', 1, 9], ['extractor', 1, 10], ['barracks', 2, 12], ['core', 2, 14], ['factory', 1, 14], ['forge', 1, 15],
    ['extractor', 2, 16], ['turret', 1, 17], ['starport', 1, 18], ['barracks', 3, 20], ['factory', 2, 20], ['extractor', 3, 21],
    ['support', 1, 19], ['bulwark', 1, 21], ['core', 3, 24], ['starport', 2, 24], ['extractor', 4, 25],
  ];

  K.AI = class {
    constructor(sim, pid, level) {
      this.sim = sim; this.pid = pid; this.lv = { ...K.LEVELS[level] };
      if (sim.mode.opening && sim.mode.opening[level]) [this.lv.firstAttack, this.lv.wave] = sim.mode.opening[level];
      if (sim.mode.waves) this.lv.firstAttack = 1e9; // nothing to attack
      this.p = sim.players[pid]; this.f = this.p.f; this.p.income = this.lv.income * (sim.mode.income || 1);
      this.next = 0.2; this.wave = this.lv.wave; this.attackers = new Set(); this.lastAttack = 0;
      const s = this.p.start, e = this.pickFoe();
      // Gather the army outside the ramp, between home and the first expansion.
      const nat = this.sites()[1], d = hyp(e.x - nat.x, e.y - nat.y);
      this.rally = { x: nat.x + (e.x - nat.x) / d * 150, y: nat.y + (e.y - nat.y) / d * 150 };
      this.home = s;
    }
    // The nearest rival still in the match, or either of two about as near. Its base is where the army heads when nothing else is known.
    pickFoe() {
      const s = this.p.start, l = this.sim.players.filter((p) => p.alive && !this.sim.ally(p.id, this.pid)), d = (p) => hyp(p.start.x - s.x, p.start.y - s.y);
      const all = l.length ? l : this.sim.players.filter((p) => p !== this.p), least = Math.min(...all.map(d)), near = all.filter((p) => d(p) < least * 1.2), foe = near.length > 1 ? near[Math.floor(this.sim.rnd() * near.length)] : near[0]; this.foe = foe; this.enemy = { x: foe.start.x, y: foe.start.y }; return this.enemy;
    }
    // Base sites, nearest first by walking distance.
    sites() {
      if (!this.siteList) {
        const s = this.p.start, f = this.sim.nav.field({ tx: s.tx, ty: s.ty, w: 4, h: 3 });
        const d = (b) => (b === s ? 0 : f[(b.ty + 1) * N + b.tx + 1]);
        const l = this.sim.map.bases.slice().sort((a, b) => d(a) - d(b)), i = l.findIndex((b) => b.rich);
        // Golden fields lie out in the open, so take an ordinary base first.
        if (i === 1) l.splice(2, 0, ...l.splice(1, 1));
        this.siteList = l;
      }
      return this.siteList;
    }
    update() {
      if (!this.look()) return;
      this.work(); this.expand(); this.produce(); this.command();
    }
    // For a person: keep workers busy, gas staffed, buildings patched up, and cores making workers unless told not to.
    tend(train) {
      for (const w of this.sim.units) if (w.asked && w.owner === this.pid && !w.inside) { const q = w.asked; w.asked = null; this.tell(w, q.id, q.repair); }
      if (this.look()) this.work(train);
    }
    // A person's order to one worker: mine this ore, staff this extractor, or repair this. The helper leaves
    // that worker alone from then on, until what it mines runs out.
    tell(w, id, repair = false) {
      const s = this.sim, r = s.get(id); w.asked = null; if (!r) return;
      if (w.inside) { w.asked = { id, repair }; return; } // down in the gas: as soon as it is out
      const o = w.orders[0], now = o && o.t === 'gather' ? o.id : w.resume, was = now && s.get(now);
      if (repair) { if (now) { w.resume = now; if (was) w.told = { gas: was.kind === 'bld', x: was.x, y: was.y }; } this.cmd({ c: 'repair', ids: [w.id], id }); return; }
      // Taking a worker off gas means fewer there, so the helper doesn't send another in its place.
      if (was !== r) { if (was && was.kind === 'bld') was.crew = Math.max(0, (was.crew ?? 3) - 1); if (r.kind === 'bld') r.crew = Math.min(3, (r.crew ?? 3) + 1); }
      w.told = { gas: r.kind === 'bld', x: r.x, y: r.y }; w.resume = 0; this.cmd({ c: 'gather', ids: [w.id], id });
    }
    // Take stock of the situation. False when it isn't time to think yet.
    look() {
      if (this.sim.time < this.next || this.sim.winner !== null || !this.p.alive) return false;
      this.next = this.sim.time + this.lv.think;
      const s = this.sim, id = this.pid; if (!this.foe.alive) this.pickFoe();
      this.mine = s.units.filter((u) => u.owner === id && !u.cargo);
      this.blds = s.blds.filter((b) => b.owner === id);
      this.workers = this.mine.filter((u) => u.def.worker);
      this.army = this.mine.filter((u) => !u.def.worker && !u.def.life);
      this.foes = s.units.filter((u) => !s.ally(u.owner, id) && s.canSee(id, u));
      this.foeB = [...this.p.ghosts.values()];
      // Buildings already ordered are paid for on arrival, so keep that money aside.
      this.reserve = { ore: 0, gas: 0 };
      this.pending = [];
      for (const w of this.workers) for (const o of w.orders) if (o.t === 'build') {
        const d = K.BUILDINGS[o.type];
        this.pending.push({ tx: o.tx, ty: o.ty, w: d.w, h: d.h }); this.reserve.ore += d.ore; this.reserve.gas += d.gas;
      }
      return true;
    }
    cmd(c) { this.sim.cmd(this.pid, c); }
    count(role) {
      return this.blds.filter((b) => b.def.role === role).length + this.ordered(role);
    }
    ordered(role) {
      return this.workers.filter((w) => w.orders.some((o) => o.t === 'build' && o.type === this.f.b[role])).length;
    }
    can(c) { return this.p.ore - this.reserve.ore >= c.ore && this.p.gas - this.reserve.gas >= c.gas; }

    work(train = true) {
      const s = this.sim, cores = this.blds.filter((b) => b.def.role === 'core' && b.done);
      const job = (w) => w.orders[0] && w.orders[0].t === 'gather' ? s.get(w.orders[0].id) : null;
      // Someone who is only away for a repair keeps the place.
      const on = (id) => this.workers.filter((w) => w.orders[0] && ((w.orders[0].t === 'gather' && w.orders[0].id === id) || (w.told && w.orders[0].t === 'repair' && w.resume === id))).length;
      for (const w of this.workers) if (w.told) {
        if (!w.orders.length && w.resume) s.backToWork(w);
        const r = job(w); if (r && (w.told.gas !== (r.kind === 'bld') || hyp(r.x - w.told.x, r.y - w.told.y) > 420)) w.told = null;
      }
      for (const w of this.workers) if (!w.orders.length && cores.length) {
        const c = cores.reduce((a, b) => (hyp(a.x - w.x, a.y - w.y) < hyp(b.x - w.x, b.y - w.y) ? a : b));
        const m = s.nearRes(w, 'ore', c.x, c.y, 420) || s.nearRes(w, 'ore', c.x, c.y);
        if (m) this.cmd({ c: 'gather', ids: [w.id], id: m.id });
      }
      // Three on every extractor.
      for (const x of this.blds) if (x.def.role === 'extractor' && x.done && s.get(x.vent).amount > 0 && on(x.id) < (x.crew ?? 3) && this.workers.length > 6) {
        const w = this.pick(x.x, x.y); if (w) this.cmd({ c: 'gather', ids: [w.id], id: x.id });
      }
      // Move surplus miners to bases with room.
      const load = cores.map((c) => ({ c, ore: s.res.filter((r) => r.type === 'ore' && hyp(r.x - c.x, r.y - c.y) < 420), n: 0 }));
      for (const w of this.workers) { const r = job(w); if (r && r.kind === 'res') { const l = load.find((q) => q.ore.includes(r)); if (l) l.n++; } }
      const over = load.find((l) => l.n > l.ore.length * 2 + 1), under = load.find((l) => l.n < l.ore.length * 1.6);
      if (over && under && over !== under) {
        const ws = this.workers.filter((w) => { const r = job(w); return r && over.ore.includes(r) && !w.carry && !w.told; }).slice(0, 3);
        for (const w of ws) this.cmd({ c: 'gather', ids: [w.id], id: under.ore[0].id });
      }
      // Finish abandoned buildings and patch up damaged ones.
      for (const b of this.blds) {
        const busy = this.workers.filter((w) => w.orders.some((o) => o.id === b.id && (o.t === 'construct' || o.t === 'repair'))).length;
        if (!busy && this.f.repair && (this.f.build === 'hand' || b.done) && (!b.done || (b.hp < b.max * 0.7 && this.p.ore > 60))) {
          const w = this.pick(b.x, b.y) || this.pick(b.x, b.y, true); if (w) { w.resume = w.orders[0].id; this.cmd({ c: b.done ? 'repair' : 'resume', ids: [w.id], id: b.id }); }
        }
      }
      let room = 0;
      for (const l of load) room += l.ore.length * 2;
      room += this.blds.filter((b) => b.def.role === 'extractor').length * 3 + this.blds.filter((b) => b.def.role === 'core' && !b.done).length * 10;
      const want = Math.min(this.lv.workers, room + 2);
      if (train) for (const c of cores) if (this.workers.length + this.blds.reduce((n, b) => n + b.queue.filter((q) => q.type === this.f.worker).length, 0) < want && c.queue.length < this.lv.queue && this.p.ore >= 50) this.cmd({ c: 'train', ids: [c.id], type: this.f.worker });
    }
    // The nearest free miner. Workers under a person's orders are only used when told is set.
    pick(x, y, told = false) {
      let best = null, bd = 1e9;
      for (const w of this.workers) {
        const o = w.orders[0]; if (!o || o.t !== 'gather' || w.inside || w.orders.length > 1 || (w.told && !told)) continue;
        const r = this.sim.get(o.id); if (r && r.kind === 'bld') continue;
        const d = hyp(w.x - x, w.y - y) + (w.carry ? 150 : 0); if (d < bd) { bd = d; best = w; }
      }
      return best;
    }
    place(role) {
      const s = this.sim, type = this.f.b[role], d = K.BUILDINGS[type];
      const cores = this.blds.filter((b) => b.def.role === 'core');
      if (!cores.length && role !== 'core') return null;
      if (role === 'core') {
        for (const b of this.sites()) {
          if (s.blds.some((q) => hyp(q.x - b.x, q.y - b.y) < 200)) continue;
          if (this.foes.some((u) => hyp(u.x - b.x, u.y - b.y) < 350)) continue;
          return { tx: b.tx, ty: b.ty, far: true };
        }
        return null;
      }
      if (role === 'extractor') {
        for (const c of cores) if (c.done) for (const r of s.res)
          if (r.type === 'gas' && !r.ext && hyp(r.x - c.x, r.y - c.y) < 380 && s.canPlace(this.pid, type, r.tx, r.ty)) return r;
        return null;
      }
      const base = d.w1 ? cores[Math.floor(s.rnd() * cores.length)] : cores.find((c) => hyp(c.x - this.home.x, c.y - this.home.y) < 50) || cores[0];
      const nearOre = s.res.filter((r) => hyp(r.x - base.x, r.y - base.y) < 500);
      let best = null, bs = 1e9;
      for (let k = 0; k < 260; k++) {
        const a = s.rnd() * 6.283, r = 5 + s.rnd() * 12;
        const tx = Math.round(base.tx + 1.5 + K.cos(a) * r - d.w / 2), ty = Math.round(base.ty + 1 + K.sin(a) * r - d.h / 2);
        if (!s.canPlace(this.pid, type, tx, ty)) continue;
        // Leave a lane all around so nothing gets walled in.
        let ok = true;
        for (let y = ty - 1; y <= ty + d.h && ok; y++) for (let x = tx - 1; x <= tx + d.w; x++) if (!s.nav.free(x, y)) { ok = false; break; }
        if (!ok || this.pending.some((q) => tx - 1 < q.tx + q.w && tx + d.w + 1 > q.tx && ty - 1 < q.ty + q.h && ty + d.h + 1 > q.ty)) continue;
        const cx = (tx + d.w / 2) * T, cy = (ty + d.h / 2) * T;
        if (nearOre.some((q) => hyp(q.x - cx, q.y - cy) < 125 + d.w * 12)) continue;
        // Also stay out of the mining lanes between the core and its ore.
        if (nearOre.some((q) => { const mx = (q.x + base.x) / 2, my = (q.y + base.y) / 2; return hyp(mx - cx, my - cy) < 80 + d.w * 8; })) continue;
        const sc = r * T + (d.w1 ? hyp(cx - this.enemy.x, cy - this.enemy.y) * 0.3 : 0);
        if (sc < bs) { bs = sc; best = { tx, ty }; }
      }
      return best;
    }
    start(role) {
      const type = this.f.b[role], d = K.BUILDINGS[type];
      if (d.req && !this.sim.has(this.pid, d.req)) return true; // wait for the requirement, don't save for this yet
      if (!this.can(d)) { this.reserve.ore += d.ore; this.reserve.gas += d.gas; return false; }
      const at = this.place(role); if (!at) return true;
      const x = (at.tx + d.w / 2) * T, y = (at.ty + d.h / 2) * T, w = this.pick(x, y);
      if (!w) return true;
      // Unexplored ground can't be built on, so walk there first.
      if (at.far && !this.sim.canPlace(this.pid, type, at.tx, at.ty)) {
        this.reserve.ore += d.ore;
        if (!this.scoutT || this.sim.time - this.scoutT > 30) { this.scoutT = this.sim.time; const r = w.orders[0]; this.cmd({ c: 'move', ids: [w.id], x, y: y + 60 }); w.orders.push(r); }
        return false;
      }
      this.cmd({ c: 'build', ids: [w.id], type, tx: at.tx, ty: at.ty });
      this.pending.push({ tx: at.tx, ty: at.ty, w: d.w, h: d.h });
      this.reserve.ore += d.ore; this.reserve.gas += d.gas;
      return true;
    }
    expand() {
      const p = this.p, prod = this.blds.filter((b) => b.done && b.def.trains).length;
      const pendingCap = this.blds.filter((b) => !b.done && b.def.supply).reduce((n, b) => n + b.def.supply, 0) + this.ordered('depot') * 12;
      if (p.cap + pendingCap < K.MAX_SUPPLY && p.supply + 3 + prod * 2 > p.cap + pendingCap) this.start('depot');
      if (!this.blds.some((b) => b.def.role === 'core')) this.start('core');
      let saving = 0;
      const seen = {};
      for (const [role, n, workers] of PLAN) {
        if (this.workers.length < Math.min(workers, this.lv.workers)) break;
        if (role === 'core' && n > this.lv.bases) continue;
        if (this.lv.workers < workers) break;
        if (this.count(role) >= n || seen[role]) continue;
        seen[role] = 1;
        if (!this.start(role) && ++saving >= 1) break;
      }
      // Floating a lot of ore: add production.
      if (p.ore > 700 && this.count('barracks') < 5 && this.count('core') >= 2) this.start('barracks');
      if (p.ore > 900 && this.count('core') < this.lv.bases + 1) this.start('core');
    }
    produce() {
      const p = this.p, n = {};
      for (const u of this.army) n[u.type] = (n[u.type] || 0) + 1;
      for (const b of this.blds) for (const q of b.queue) if (q.k === 'unit') n[q.type] = (n[q.type] || 0) + (K.UNITS[q.type].count || 1);
      const threat = this.threat();
      if (threat) this.reserve = { ore: 0, gas: 0 };
      const rank = { forge: 0, starport: 1, factory: 2, barracks: 3 };
      for (const b of this.blds.slice().sort((x, y) => (rank[x.def.role] ?? 9) - (rank[y.def.role] ?? 9))) {
        if (!b.done || b.queue.length >= this.lv.queue) continue;
        if (b.def.research) {
          for (const up of b.def.research) {
            if (p.up[up] >= K.UPGRADES[up].max || this.sim.researching(this.pid, up)) continue;
            if (this.can(this.sim.cost(this.pid, 'up', up))) { this.cmd({ c: 'research', ids: [b.id], type: up }); break; }
          }
          continue;
        }
        const mix = this.f.mix[b.def.role]; if (!mix) continue;
        const order = Object.keys(mix).filter((t) => !K.UNITS[t].req || this.sim.has(this.pid, K.UNITS[t].req)).sort((x, y) => (n[x] || 0) / mix[x] - (n[y] || 0) / mix[y]);
        // Take the unit the army is short of. Fall back only when gas is the problem, otherwise save ore for it.
        let t = null;
        for (const q of order) {
          const d = K.UNITS[q];
          if (this.can(d)) { t = q; break; }
          if (p.gas - this.reserve.gas >= d.gas) { this.reserve.ore += d.ore; this.reserve.gas += d.gas; break; }
        }
        if (t && p.supply + K.UNITS[t].supply * (K.UNITS[t].count || 1) <= p.cap && p.supply - this.workers.length < this.lv.army) { this.cmd({ c: 'train', ids: [b.id], type: t }); n[t] = (n[t] || 0) + (K.UNITS[t].count || 1); }
      }
    }
    threat() {
      for (const b of this.blds) for (const u of this.foes) if (hyp(u.x - b.x, u.y - b.y) < 330 && (u.def.w && !u.def.worker)) return u;
      return null;
    }
    command() {
      const s = this.sim, size = (l) => l.reduce((n, u) => n + u.def.supply, 0);
      for (const id of [...this.attackers]) if (!s.get(id)) this.attackers.delete(id);
      const away = this.army.filter((u) => this.attackers.has(u.id)), home = this.army.filter((u) => !this.attackers.has(u.id));
      const free = (l) => l.filter((u) => !u.orders.length && !u.target).map((u) => u.id);
      const threat = this.threat();
      if (threat) {
        const ids = home.filter((u) => !u.target).map((u) => u.id);
        if (ids.length) this.cmd({ c: 'amove', ids, x: threat.x, y: threat.y });
        // Turn a losing or idle attack around to help.
        if (size(home) < 8 && away.length) { this.cmd({ c: 'amove', ids: away.map((u) => u.id), x: threat.x, y: threat.y }); this.attackers.clear(); }
        // Early rush: workers fight if there's no army.
        if (!home.length && hyp(threat.x - this.home.x, threat.y - this.home.y) < 330 && this.foes.filter((u) => !u.def.air).length <= 4) {
          const ws = this.workers.filter((w) => !w.inside && w.orders[0]?.t === 'gather').slice(0, 6);
          if (!this.workers.some((w) => w.orders[0]?.t === 'attack')) for (const w of ws) { const back = w.orders[0]; this.cmd({ c: 'attack', ids: [w.id], id: threat.id }); w.orders.push(back); }
        }
      } else {
        const ids = home.filter((u) => !u.orders.length && !u.target && hyp(u.x - this.rally.x, u.y - this.rally.y) > 190).map((u) => u.id);
        if (ids.length) this.cmd({ c: 'amove', ids, x: this.rally.x, y: this.rally.y });
      }
      const maxed = this.p.supply >= K.MAX_SUPPLY - 8;
      if (!threat && size(away) < this.wave * 0.3 && s.time > this.lv.firstAttack && (size(home) >= this.wave || maxed)) {
        for (const u of home) this.attackers.add(u.id);
        this.sent = size(home) + size(away); this.wave = Math.min(50, this.lv.army - 4, this.wave + this.lv.grow); this.target = null;
        this.go(home);
      } else if (away.length) {
        if (size(away) < this.sent * 0.25 && this.foes.some((f) => hyp(f.x - away[0].x, f.y - away[0].y) < 400)) {
          this.cmd({ c: 'move', ids: away.map((u) => u.id), x: this.rally.x, y: this.rally.y }); this.attackers.clear();
        } else {
          const ids = free(away); if (ids.length) this.go(away.filter((u) => ids.includes(u.id)));
        }
      }
      // Abilities.
      for (const u of this.army) {
        if (u.def.siege && u.trans <= 0) {
          let near = 1e9;
          for (const f of this.foes) if (!f.def.air) near = Math.min(near, hyp(f.x - u.x, f.y - u.y));
          for (const f of this.foeB) near = Math.min(near, K.rectDist(f, u.x, u.y));
          if (!u.sieged && near < 10 * T && near > 3 * T) this.cmd({ c: 'siege', ids: [u.id] });
          else if (u.sieged && near > 12.5 * T) this.cmd({ c: 'unsiege', ids: [u.id] });
        }
      }
      // Hurt Lancers jump out of the fight.
      if (this.p.up.phase) for (const u of this.army) if (u.def.blink && u.blinkT <= 0 && u.sh <= 0 && u.hp < u.max * 0.6 && s.time - u.lastHit < 1) this.cmd({ c: 'blink', ids: [u.id], x: u.x + (this.rally.x - u.x) * 0.5, y: u.y + (this.rally.y - u.y) * 0.5 });
      if (this.p.up.overdrive) {
        const ids = this.army.filter((u) => u.type === 'trooper' && u.target && u.hp > u.max * 0.7 && u.stim <= 0 && s.get(u.target)?.kind === 'unit').map((u) => u.id);
        if (ids.length > 2) this.cmd({ c: 'stim', ids });
      }
    }
    // Send units at the nearest known enemy building, or search the map for one.
    go(units) {
      const u = units[0]; if (!u) return;
      let t = null, bd = 1e9;
      for (const g of this.foeB) { const d = hyp(g.x - u.x, g.y - u.y); if (d < bd) { bd = d; t = g; } }
      if (!t && !this.p.seen[this.sim.cell(this.enemy.x, this.enemy.y)]) t = this.enemy;
      if (!t) {
        // Nothing known: spread out, each unit to its own spot, unexplored ground first.
        const dark = [];
        for (let i = 0; i < N * N; i++) if (!this.p.vis[i] && !this.sim.map.wall[i]) dark.push(i);
        const fresh = dark.filter((i) => !this.p.seen[i]), pool = fresh.length ? fresh : dark;
        if (!pool.length) return;
        for (const q of units) { const i = pool[Math.floor(this.sim.rnd() * pool.length)]; this.cmd({ c: 'amove', ids: [q.id], x: (i % N + 0.5) * T, y: (Math.floor(i / N) + 0.5) * T }); }
        return;
      }
      this.cmd({ c: 'amove', ids: units.map((q) => q.id), x: t.x, y: t.y });
    }
  };
})(globalThis.K);
