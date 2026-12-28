// The match itself. No drawing or input here: the UI and the AI both act only through cmd().
(function (K) {
  const N = K.N, T = K.TILE, DT = K.DT;
  const hyp = K.hyp;

  function rectDist(e, x, y) {
    const x0 = e.tx * T, y0 = e.ty * T, x1 = x0 + e.w * T, y1 = y0 + e.h * T;
    return hyp(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1));
  }
  K.rectDist = rectDist;

  K.Sim = class {
    constructor({ map, players, seed = 1, mode = 'full' }) {
      this.mode = typeof mode === 'string' ? K.MODES[mode] : mode; this.haste = this.mode.speed || 1; this.how = ''; // how: what ended the match
      this.map = K.makeMap(map);
      this.nav = new K.Nav(this.map.wall);
      this.tick = 0; this.time = 0; this.nextId = 1; this.seed = seed;
      this.ents = new Map(); this.units = []; this.blds = []; this.res = []; this.shots = [];
      this.events = []; this.winner = null; this.many = players.length > 2; // more than one against one
      this.players = players.map((p, id) => ({
        id, ore: this.mode.ore || K.START_ORE, gas: this.mode.gas || 0, supply: 0, cap: 0, income: 1, faction: 'vanguard', up: Object.fromEntries(Object.keys(K.UPGRADES).map((k) => [k, 0])),
        vis: new Uint8Array(N * N), seen: new Uint8Array(N * N), ghosts: new Map(), alive: true,
        stats: { ore: 0, gas: 0, made: 0, lost: 0, killed: 0, built: 0, razed: 0 }, team: id, seat: id, ...p,
      }));
      // Allies share what they see and remember. seat: which of the map's starting places a player has.
      for (const p of this.players) { const a = this.players.find((q) => q.team === p.team); if (a !== p) { p.vis = a.vis; p.seen = a.seen; p.ghosts = a.ghosts; } }
      this.wild = this.mode.waves ? this.players.length - 1 : -1; // the attackers of a survival match
      for (const b of this.map.bases) {
        for (const r of b.ore) this.addRes('ore', r, b.rich ? 2400 : 1500).rich = b.rich;
        for (const r of b.gas) this.addRes('gas', r, 2800);
      }
      for (const p of this.players) {
        const b = this.map.bases.find((q) => q.main && q.side === p.seat);
        p.start = b || { tx: N / 2 - 2, ty: N / 2 - 1, x: N * T / 2, y: N * T / 2 }; p.f = K.FACTIONS[p.faction]; if (p.f.bloom) p.bloom = new Uint8Array(N * N);
        if (p.id === this.wild) continue; // the attackers have no base
        const core = this.addBld(p.id, p.f.b.core, b.tx, b.ty, true);
        p.core = core.id;
        for (let i = 0; i < (this.mode.workers || 8); i++) this.spawn(core, p.f.worker, true);
      }
      this.updSupply(); this.updVision();
      if (this.mode.base) for (const p of this.players) if (p.core) this.settle(p);
    }
    // Some modes open with a few buildings and soldiers already there.
    settle(p) {
      const c = this.get(p.core), front = K.atan2(N * T / 2 - c.y, N * T / 2 - c.x);
      for (const role of this.mode.base) { const at = this.spot(p.id, p.f.b[role], c, front); if (at) this.addBld(p.id, p.f.b[role], at.tx, at.ty, true); this.updVision(); }
      const g = this.nav.nearestFree(c.x + K.cos(front) * 190, c.y + K.sin(front) * 190);
      this.mode.army[p.faction].forEach((t, i) => { const q = this.nav.nearestFree(g.x + (i % 3 - 1) * 30, g.y + (i / 3 | 0) * 30); this.addUnit(p.id, t, q.x, q.y); });
      this.updSupply(); this.updVision();
    }
    // The nearest good place round a core, trying the side facing the front first so that both sides get the same.
    spot(pid, type, c, front) {
      const d = K.BUILDINGS[type], ore = this.res.filter((r) => hyp(r.x - c.x, r.y - c.y) < 500);
      if (d.onGas) return ore.filter((r) => r.type === 'gas' && this.canPlace(pid, type, r.tx, r.ty)).sort((a, b) => hyp(a.x - c.x, a.y - c.y) - hyp(b.x - c.x, b.y - c.y))[0];
      for (let r = 5; r < 13; r += 0.5) for (let k = 0; k < 24; k++) {
        const a = front + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * Math.PI / 12, x = c.x + K.cos(a) * r * T, y = c.y + K.sin(a) * r * T, tx = Math.round(x / T - d.w / 2), ty = Math.round(y / T - d.h / 2);
        if (!this.canPlace(pid, type, tx, ty) || ore.some((q) => hyp(q.x - x, q.y - y) < 125 + d.w * 12 || hyp((q.x + c.x) / 2 - x, (q.y + c.y) / 2 - y) < 80 + d.w * 8)) continue;
        let lane = true; for (let j = ty - 1; j <= ty + d.h; j++) for (let i = tx - 1; i <= tx + d.w; i++) if (!this.nav.free(i, j)) lane = false;
        if (lane) return { tx, ty };
      }
      return null;
    }
    end(winner, how) { this.winner = winner; this.how = how; this.ev('over', { winner }); }
    rnd() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
    get(id) { return this.ents.get(id); }
    ally(a, b) { return a === b || this.players[a].team === this.players[b].team; }
    // Tell every player with a base.
    tell(msg, x, y, kind) { for (const p of this.players) if (p.id !== this.wild) this.say(p.id, msg, x, y, kind); }
    ev(e, d) { this.events.push({ e, ...d }); }
    say(pid, msg, x, y, kind = 'error') { this.ev('msg', { pid, msg, x, y, kind }); }

    // ---- creating and removing things ----
    addRes(type, r, amount) {
      const e = { id: this.nextId++, kind: 'res', type, owner: -1, ...r, x: (r.tx + r.w / 2) * T, y: (r.ty + r.h / 2) * T, amount, max: amount, user: 0, ext: 0 };
      this.ents.set(e.id, e); this.res.push(e); this.nav.block(r, 1);
      return e;
    }
    addBld(pid, type, tx, ty, done) {
      const d = K.BUILDINGS[type];
      const e = {
        id: this.nextId++, kind: 'bld', type, def: d, owner: pid, tx, ty, w: d.w, h: d.h, x: (tx + d.w / 2) * T, y: (ty + d.h / 2) * T,
        hp: done ? d.hp : d.hp * 0.1, max: d.hp, sh: done ? d.sh || 0 : 0, shMax: d.sh || 0, spread: done ? d.bloom || 0 : 0, powered: true, prog: done ? 1 : 0, done: !!done, queue: [], rally: null, cd: 0, aim: 0, target: 0, lastHit: -99, r: Math.min(d.w, d.h) * T / 2,
      };
      this.ents.set(e.id, e); this.blds.push(e); this.nav.block(e, 1);
      if (d.bloom || d.power) this.updGround();
      if (d.onGas) {
        const v = this.res.find((r) => r.type === 'gas' && r.tx === tx && r.ty === ty);
        v.ext = e.id; e.vent = v.id;
      }
      for (const u of this.units) if (!u.def.air && !u.inside && rectDist(e, u.x, u.y) < 4) {
        const p = this.nav.nearestFree(u.x, u.y); u.x = u.px = p.x; u.y = u.py = p.y;
      }
      return e;
    }
    addUnit(pid, type, x, y) {
      const d = K.UNITS[type];
      const u = {
        id: this.nextId++, kind: 'unit', type, def: d, owner: pid, x, y, px: x, py: y, r: d.r, hp: d.hp, max: d.hp, sh: d.sh || 0, shMax: d.sh || 0, blinkT: 0, onBloom: false,
        dir: this.rnd() * 6.28, aim: 0, orders: [], cd: 0, target: 0, scan: this.rnd() * 0.3, stim: 0, sieged: false, trans: 0,
        carry: null, inside: false, moving: false, lastHit: -99, wp: null, wpT: 0, stuck: 0, home: null, kills: 0,
      };
      u.aim = u.dir;
      this.ents.set(u.id, u); this.units.push(u);
      return u;
    }
    spawn(b, type, initial) {
      const d = K.UNITS[type], to = b.rally || { x: b.x, y: b.y + 200 };
      let p = { x: b.x, y: b.y };
      if (!d.air) {
        const a = K.atan2(to.y - b.y, to.x - b.x) + (this.rnd() - 0.5) * (initial ? 3 : 0.5);
        const rx = (b.w / 2) * T + 14, ry = (b.h / 2) * T + 14, k = 1 / Math.max(Math.abs(K.cos(a)) / rx, Math.abs(K.sin(a)) / ry);
        p = { x: b.x + K.cos(a) * k, y: b.y + K.sin(a) * k };
        if (!this.nav.freeAt(p.x, p.y)) p = this.nav.nearestFree(p.x, p.y);
      }
      const u = this.addUnit(b.owner, type, p.x, p.y);
      u.squad = b.squad || 0; // which of the player's squads it joins
      if (initial) { const m = this.nearRes(u, 'ore', b.x, b.y); if (m) u.orders = [{ t: 'gather', id: m.id }]; return u; }
      this.players[b.owner].stats.made++;
      if (b.rally) {
        const r = b.rally.id && this.get(b.rally.id);
        if (d.worker && r && (r.kind === 'res' || r.def.role === 'extractor')) this.cmd(b.owner, { c: 'gather', ids: [u.id], id: r.id });
        else this.cmd(b.owner, { c: 'move', ids: [u.id], x: b.rally.x, y: b.rally.y });
      } else if (d.worker) {
        const m = this.nearRes(u, 'ore', b.x, b.y); if (m) u.orders = [{ t: 'gather', id: m.id }];
      }
      this.ev('ready', { pid: b.owner, type, x: u.x, y: u.y, id: u.id });
      return u;
    }
    kill(e, by) {
      if (!this.ents.has(e.id)) return;
      this.ents.delete(e.id); e.dead = true; e.hp = 0;
      const p = this.players[e.owner];
      if (e.kind === 'unit') {
        this.units.splice(this.units.indexOf(e), 1); if (!e.def.life) p.stats.lost++;
      } else {
        this.blds.splice(this.blds.indexOf(e), 1); this.nav.block(e, -1);
        if (e.def.bloom || e.def.power) this.updGround();
        if (e.vent) { const v = this.get(e.vent); if (v) v.ext = 0; }
        for (const u of this.units) if (u.inside === e.id) { u.inside = false; const q = this.nav.nearestFree(u.x, u.y); u.x = q.x; u.y = q.y; }
      }
      if (by !== undefined && by >= 0 && !this.ally(by, e.owner) && !e.def.life) {
        this.players[by].stats[e.kind === 'unit' ? 'killed' : 'razed']++;
        this.scent(this.players[by], e);
        if (e.type === 'hauler' && this.trucks) { this.trucks.hit++; this.say(0, `Wagon destroyed. ${this.trucks.hit} of ${this.mode.goal.trucks}`, e.x, e.y, 'info'); }
      }
      this.ev('die', { type: e.type, bld: e.kind === 'bld', x: e.x, y: e.y, r: e.r, w: e.w, h: e.h, owner: e.owner, air: !!e.def.air, bio: e.def.tags.includes('bio'), living: !!K.FACTIONS[e.def.faction].living });
      if (e.def.rupture && by !== undefined) { this.ev('shot', { fx: e.def.rupture.fx, x: e.x, y: e.y, tx: e.x, ty: e.y, a: 0, owner: e.owner, tr: e.r }); this.blast(e.x, e.y, e.def.rupture, e.owner, 0); }
    }
    // Orcs smell blood: a kill brings on whatever is in training, and adds to their skull heaps.
    scent(p, e) {
      if (!p.f.scent) return; const d = e.def, n = e.kind === 'unit' ? d.supply : 3;
      for (const b of this.blds) if (b.owner === p.id && b.done) { const q = b.queue[0]; if (q && q.k === 'unit' && q.on) q.t += n * p.f.scent; if (b.def.heap && n && b.skulls !== b.def.heap.most) b.skulls = (b.skulls || 0) + 1; }
    }
    // Take a unit off the map without anyone having destroyed it.
    remove(u) { this.ents.delete(u.id); u.dead = true; this.units.splice(this.units.indexOf(u), 1); }
    // Whether a mission lets the player have this building or unit.
    offers(pid, id) {
      const m = this.mode, d = K.UNITS[id] || K.BUILDINGS[id]; if (pid || !m.roles) return true;
      return d.bld ? m.roles.includes(d.role) : !d.req || m.roles.includes(K.BUILDINGS[d.req].role);
    }
    // Has the player reached the goal of a mission, or failed it?
    judge() {
      const m = this.mode, g = m.goal, foe = this.players[1], k = this.trucks;
      if (m.waves && !this.blds.some((b) => b.owner !== this.wild && b.def.drop)) return this.end(this.wild, 'core');
      if (g) {
        if (g.waves ? this.wave && this.wave.beaten >= g.waves : g.hold ? this.time >= g.hold : g.ore ? this.players[0].stats.ore >= g.ore : g.trucks ? k && k.hit >= g.trucks : !this.ents.has(foe.core)) return this.end(0, 'goal');
        if (g.trucks && k && k.of - k.away < g.trucks) return this.end(1, 'trucks');
      }
      if (m.limit && this.time >= m.limit) this.end(1, 'time');
    }
    // Work out where bloom has spread and which buildings have power.
    updGround() {
      for (const p of this.players) if (p.bloom) p.bloom.fill(0);
      for (const b of this.blds) {
        if (!(b.spread > 0)) continue;
        const m = this.players[b.owner].bloom, r = b.spread, cx = b.x / T - 0.5, cy = b.y / T - 0.5;
        for (let y = Math.max(0, Math.ceil(cy - r)); y <= Math.min(N - 1, cy + r); y++) for (let x = Math.max(0, Math.ceil(cx - r)); x <= Math.min(N - 1, cx + r); x++) if (hyp(x - cx, y - cy) <= r) m[y * N + x] = 1;
      }
      for (const b of this.blds) if (this.needsPower(b.def)) b.powered = this.power(b.owner, b.x, b.y);
    }
    needsPower(d) { return !!K.FACTIONS[d.faction].power && !d.power && !d.onGas; }
    power(pid, x, y) { return this.blds.some((b) => b.owner === pid && b.done && b.def.power && hyp(b.x - x, b.y - y) <= b.def.power * T); }

    // ---- questions ----
    has(pid, type) { return this.blds.some((b) => b.owner === pid && b.type === type && b.done); }
    cell(x, y) {
      return Math.max(0, Math.min(N - 1, Math.floor(y / T))) * N + Math.max(0, Math.min(N - 1, Math.floor(x / T)));
    }
    canSee(pid, e) {
      const v = this.players[pid].vis;
      if (e.owner === pid) return true;
      if (e.kind === 'unit') return !e.inside && !!v[this.cell(e.x, e.y)];
      for (let y = e.ty; y < e.ty + e.h; y++) for (let x = e.tx; x < e.tx + e.w; x++) if (v[y * N + x]) return true;
      return false;
    }
    canPlace(pid, type, tx, ty) {
      const d = K.BUILDINGS[type], seen = this.players[pid].seen;
      if (!this.offers(pid, type)) return false;
      if (!this.siteOk(pid, d, tx, ty)) return false;
      if (tx < 0 || ty < 0 || tx + d.w > N || ty + d.h > N) return false;
      if (d.onGas) return this.res.some((r) => r.type === 'gas' && r.tx === tx && r.ty === ty && !r.ext && seen[ty * N + tx]);
      for (let y = ty; y < ty + d.h; y++) for (let x = tx; x < tx + d.w; x++) if (!this.nav.free(x, y) || !seen[y * N + x]) return false;
      if (d.drop) for (const r of this.res)
        if (tx < r.tx + r.w + 3 && tx + d.w + 3 > r.tx && ty < r.ty + r.h + 3 && ty + d.h + 3 > r.ty) return false;
      return true;
    }
    // The Mycel grow only on bloom and the Lumen need power. Cores and gas buildings are free of both.
    siteOk(pid, d, tx, ty) {
      const f = this.players[pid].f;
      if (d.drop || d.onGas) return true;
      if (f.bloom) { const m = this.players[pid].bloom; for (let y = ty; y < ty + d.h; y++) for (let x = tx; x < tx + d.w; x++) if (!m[y * N + x]) return false; }
      return !this.needsPower(d) || this.power(pid, (tx + d.w / 2) * T, (ty + d.h / 2) * T);
    }
    siteMsg(pid, type, tx, ty) {
      const d = K.BUILDINGS[type]; if (this.siteOk(pid, d, tx, ty)) return "Can't build there";
      const f = this.players[pid].f, n = K.BUILDINGS[f.b.depot].name;
      return f.bloom ? `Must be on bloom. ${n}s spread it` : `Needs power from a ${n}`;
    }
    nearRes(u, type, x, y, maxD = 1e9) {
      let best = null, bd = 1e9;
      for (const r of this.res) {
        if (r.type !== type) continue;
        const d = hyp(r.x - x, r.y - y);
        if (d > maxD) continue;
        const s = d + (r.load || 0) * 70 + hyp(r.x - u.x, r.y - u.y) * 0.3;
        if (s < bd) { bd = s; best = r; }
      }
      if (best) best.load = (best.load || 0) + 1;
      return best;
    }
    weapon(e) { return e.kind === 'bld' ? e.def.w1 : e.sieged ? e.def.siege : e.def.w; }
    canHit(w, t) { return !!w && (t.kind === 'unit' && t.def.air ? !!w.air : !!w.ground); }
    gap(u, t) { return (t.kind === 'unit' ? hyp(t.x - u.x, t.y - u.y) - t.r : rectDist(t, u.x, u.y)) - (u.kind === 'unit' ? u.r : 0); }
    cost(pid, k, type) {
      if (k === 'up') { const d = K.UPGRADES[type], l = this.players[pid].up[type]; return { ore: d.ore[l], gas: d.gas[l], time: d.time[l] }; }
      const d = k === 'unit' ? K.UNITS[type] : K.BUILDINGS[type];
      return { ore: d.ore, gas: d.gas, time: d.time };
    }
    afford(pid, c, quiet) {
      const p = this.players[pid];
      if (p.ore < c.ore) { if (!quiet) this.say(pid, 'Not enough gems'); return false; }
      if (p.gas < c.gas) { if (!quiet) this.say(pid, 'Not enough magic'); return false; }
      return true;
    }
    pay(pid, c, k = 1) { const p = this.players[pid]; p.ore -= c.ore * k; p.gas -= c.gas * k; }
    researching(pid, type) { return this.blds.some((b) => b.owner === pid && b.queue.some((q) => q.k === 'up' && q.type === type)); }

    // ---- commands ----
    cmd(pid, c) {
      const sel = (c.ids || []).map((i) => this.ents.get(i)).filter((e) => e && e.owner === pid);
      const units = sel.filter((e) => e.kind === 'unit' && !e.inside), b = sel.find((e) => e.kind === 'bld');
      const give = (u, o) => {
        if (c.q && u.orders.length) { if (u.orders.length < 16) u.orders.push(o); return; }
        this.release(u); u.orders = [o]; u.target = 0; u.wpT = 0; u.stuck = 0; u.home = null;
      };
      switch (c.c) {
        case 'move': case 'amove': case 'patrol': {
          const slots = this.slots(units, c.x, c.y);
          units.forEach((u, i) => give(u, { t: c.c, x: slots[i].x, y: slots[i].y, cx: slots[i].cx, cy: slots[i].cy, ox: u.x, oy: u.y }));
          break;
        }
        case 'stop': case 'hold':
          for (const u of units) { this.release(u); u.orders = c.c === 'hold' ? [{ t: 'hold' }] : []; u.target = 0; u.home = null; }
          break;
        case 'attack': {
          const t = this.get(c.id); if (!t) break;
          for (const u of units) {
            if (u.id === t.id) continue;
            if (u.def.w && this.canHit(u.def.w, t)) give(u, { t: 'attack', id: t.id });
            else give(u, { t: 'move', x: t.x, y: t.y, cx: t.x, cy: t.y });
          }
          break;
        }
        case 'gather': {
          const r = this.get(c.id); if (!r) break;
          for (const u of units) if (u.def.worker) {
            let id = r.id;
            if (r.kind === 'res' && r.type === 'ore' && units.length > 1) { const m = this.nearRes(u, 'ore', r.x, r.y, 220); if (m) id = m.id; }
            give(u, { t: 'gather', id });
          }
          break;
        }
        case 'return': for (const u of units) if (u.carry) give(u, { t: 'return' }); break;
        case 'repair': for (const u of units) if (u.def.worker && this.players[pid].f.repair && u.id !== c.id) give(u, { t: 'repair', id: c.id }); break;
        case 'resume': for (const u of units) if (u.def.worker) give(u, { t: 'construct', id: c.id }); break;
        case 'build': {
          const d = K.BUILDINGS[c.type];
          if (d.req && !this.has(pid, d.req)) { this.say(pid, 'Requires: ' + K.BUILDINGS[d.req].name); break; }
          if (!this.afford(pid, d)) break;
          if (!this.canPlace(pid, c.type, c.tx, c.ty)) { this.say(pid, this.siteMsg(pid, c.type, c.tx, c.ty)); break; }
          const x = (c.tx + d.w / 2) * T, y = (c.ty + d.h / 2) * T;
          const u = units.filter((q) => q.def.worker).sort((p, q) => hyp(p.x - x, p.y - y) + p.orders.filter((o) => o.t === 'build').length * 300 - hyp(q.x - x, q.y - y) - q.orders.filter((o) => o.t === 'build').length * 300)[0];
          if (!u) break;
          const was = u.orders[0], o = { t: 'build', type: c.type, tx: c.tx, ty: c.ty };
          if (was && was.t === 'gather') { u.resume = was.id; if (c.q) c.q = false; }
          give(u, o);
          break;
        }
        case 'siege': case 'unsiege':
          for (const u of units) if (u.def.siege && u.trans <= 0 && u.sieged !== (c.c === 'siege')) this.anchor(u, c.c === 'siege');
          break;
        case 'stim':
          if (!this.players[pid].up.overdrive) break;
          for (const u of units) if (u.type === 'trooper' && u.hp > 10 && u.stim < 2) { u.hp -= 10; u.stim = 9; this.ev('stim', { x: u.x, y: u.y }); }
          break;
        case 'squad': for (const e of sel) e.squad = c.n; break;
        case 'blink': {
          // The group jumps together, keeping its shape.
          const l = units.filter((u) => u.def.blink && u.blinkT <= 0); if (!l.length || !this.players[pid].up.phase) break;
          const mx = l.reduce((n, u) => n + u.x, 0) / l.length, my = l.reduce((n, u) => n + u.y, 0) / l.length, dx = c.x - mx, dy = c.y - my;
          for (const u of l) this.blink(u, u.x + dx, u.y + dy);
          break;
        }
        case 'train': {
          // With several buildings selected, use the one with the shortest queue.
          const d = K.UNITS[c.type];
          const t = sel.filter((e) => e.kind === 'bld' && e.done && e.def.trains && e.def.trains.includes(c.type)).sort((p, q) => p.queue.length - q.queue.length)[0];
          if (!t || !this.offers(pid, c.type)) break;
          if (d.req && !this.has(pid, d.req)) { this.say(pid, 'Requires: ' + K.BUILDINGS[d.req].name); break; }
          if (t.queue.length >= 5) { this.say(pid, 'Queue is full'); break; }
          const cost = this.cost(pid, 'unit', c.type);
          if (!this.afford(pid, cost)) break;
          this.pay(pid, cost); t.queue.push({ k: 'unit', type: c.type, t: 0, time: d.time, cost });
          break;
        }
        case 'research': {
          const d = K.UPGRADES[c.type], p = this.players[pid];
          if (!b || !b.done || !b.def.research || p.up[c.type] >= d.max || this.researching(pid, c.type)) break;
          if (b.queue.length >= 5) { this.say(pid, 'Queue is full'); break; }
          const cost = this.cost(pid, 'up', c.type);
          if (!this.afford(pid, cost)) break;
          this.pay(pid, cost); b.queue.push({ k: 'up', type: c.type, t: 0, time: cost.time, cost });
          break;
        }
        case 'cancel': {
          if (!b) break;
          if (!b.done) {
            this.pay(pid, b.def, -0.75); this.kill(b);
            if (this.players[pid].f.build === 'morph') { const q = this.nav.nearestFree(b.x, b.y); this.addUnit(pid, this.players[pid].f.worker, q.x, q.y); }
            break;
          }
          const q = b.queue.splice(c.i === undefined ? b.queue.length - 1 : c.i, 1)[0];
          if (q) this.pay(pid, q.cost, -1);
          break;
        }
        case 'rally':
          for (const e of sel) if (e.kind === 'bld' && e.def.trains) e.rally = { x: c.x, y: c.y, id: c.id || 0 };
          break;
      }
    }
    // Leave whatever the unit was using.
    release(u) {
      const r = u.using && this.get(u.using);
      if (r && r.user === u.id) r.user = 0;
      u.using = 0; u.mineT = 0;
    }
    blink(u, x, y) {
      const d = hyp(x - u.x, y - u.y), k = Math.min(1, u.def.blink.range * T / (d || 1)), vis = this.players[u.owner].vis;
      const main = this.nav.area(Math.floor(u.x / T), Math.floor(u.y / T));
      // Land as far along the line as there is visible ground that leads somewhere.
      for (let f = k; f > 0.05; f -= 0.08) {
        const px = u.x + (x - u.x) * f, py = u.y + (y - u.y) * f;
        if (px < 8 || py < 8 || px > N * T - 8 || py > N * T - 8 || !this.nav.freeAt(px, py) || !vis[this.cell(px, py)] || this.nav.area(Math.floor(px / T), Math.floor(py / T)) !== main) continue;
        this.ev('blink', { x: u.x, y: u.y, tx: px, ty: py, owner: u.owner });
        this.release(u); u.x = u.px = px; u.y = u.py = py; u.orders = []; u.target = 0; u.home = null; u.wp = null; u.wpT = 0; u.scan = 0; u.blinkT = u.def.blink.cd;
        return;
      }
    }
    anchor(u, on) { u.trans = 1.4; u.transTo = on; u.moving = false; this.ev('anchor', { x: u.x, y: u.y }); }
    // Spread a group into a block around the destination.
    slots(units, x, y) {
      const out = new Array(units.length);
      if (!units.length) return out;
      x = Math.max(8, Math.min(N * T - 8, x)); y = Math.max(8, Math.min(N * T - 8, y));
      const s = Math.max(...units.map((u) => u.r)) * 2 + 5, cols = Math.ceil(Math.sqrt(units.length)), rows = Math.ceil(units.length / cols);
      const walker = units.find((u) => !u.def.air), g = walker ? this.nav.reachable(walker.x, walker.y, x, y) : { x, y };
      const left = new Set(units.map((_, i) => i));
      for (let k = 0; k < units.length; k++) {
        const sx = ((k % cols) - (cols - 1) / 2) * s, sy = (((k / cols) | 0) - (rows - 1) / 2) * s;
        let bi = -1, bd = 1e9;
        for (const i of left) { const d = hyp(units[i].x - x - sx, units[i].y - y - sy); if (d < bd) { bd = d; bi = i; } }
        left.delete(bi);
        const c = units[bi].def.air ? { x, y } : g;
        const p = { x: Math.max(8, Math.min(N * T - 8, c.x + sx)), y: Math.max(8, Math.min(N * T - 8, c.y + sy)), cx: c.x, cy: c.y };
        if (!units[bi].def.air && !this.nav.clear(c.x, c.y, p.x, p.y)) { p.x = c.x; p.y = c.y; }
        out[bi] = p;
      }
      return out;
    }

    // ---- moving ----
    frenzy(u) { return u.def.frenzy && this.players[u.owner].up.frenzy; }
    speed(u) { return u.def.speed * (u.stim > 0 ? 1.5 : 1) * (this.frenzy(u) ? 1.1 : 1) * (u.onBloom && !u.def.air && !u.def.worker ? 1.2 : 1) * (u.slowT > 0 ? 0.5 : 1); }
    turn(u, a, rate = 12) {
      let d = a - u.dir; d = K.atan2(K.sin(d), K.cos(d));
      u.dir += Math.max(-rate * DT, Math.min(rate * DT, d));
    }
    // One step towards (x, y). rect is set when the goal is a solid thing. Returns true on arrival.
    steer(u, x, y, stop = 3, rect = null, cx = x, cy = y) {
      if (u.sieged) { if (u.trans <= 0) this.anchor(u, false); return false; }
      const d = rect ? rectDist(rect, u.x, u.y) - u.r : hyp(x - u.x, y - u.y);
      if (d <= stop) { u.stuck = 0; return true; }
      let gx = x, gy = y;
      if (!u.def.air) {
        u.wpT -= DT;
        if (u.wpT <= 0 || !u.wp || hyp(u.wp.x - u.x, u.wp.y - u.y) < 5) {
          u.wpT = 0.2 + this.rnd() * 0.1;
          let ex = x, ey = y;
          if (rect) { ex = Math.max(rect.tx * T + 4, Math.min((rect.tx + rect.w) * T - 4, u.x)); ey = Math.max(rect.ty * T + 4, Math.min((rect.ty + rect.h) * T - 4, u.y)); }
          if (hyp(ex - u.x, ey - u.y) < 900 && this.nav.clear(u.x, u.y, ex, ey, rect)) u.wp = { x: ex, y: ey };
          else {
            let r = rect;
            if (!r) { const g = this.nav.reachable(u.x, u.y, cx, cy); r = { tx: Math.floor(g.x / T), ty: Math.floor(g.y / T), w: 1, h: 1 }; }
            u.wp = this.nav.next(u.x, u.y, r);
          }
        }
        if (!u.wp) { u.stuck += DT; return u.stuck > 1.5; }
        gx = u.wp.x; gy = u.wp.y;
      }
      const dx = gx - u.x, dy = gy - u.y, l = hyp(dx, dy) || 1, s = Math.min(this.speed(u) * DT, l);
      u.x += dx / l * s; u.y += dy / l * s;
      u.moving = true;
      this.turn(u, K.atan2(dy, dx));
      return false;
    }
    // Notice when a crowd keeps a unit from its exact spot.
    jammed(u, o) {
      u.jamT = (u.jamT || 0) + DT;
      if (u.jamT < 0.5) return false;
      const moved = hyp(u.x - (u.jx || 0), u.y - (u.jy || 0)), exp = this.speed(u) * u.jamT;
      u.jamT = 0; u.jx = u.x; u.jy = u.y;
      if (moved < exp * 0.3) o.jam = (o.jam || 0) + 1; else o.jam = 0;
      return o.jam >= (hyp(o.x - u.x, o.y - u.y) < 120 ? 2 : 10);
    }

    // ---- fighting ----
    acquire(e, range) {
      const w = this.weapon(e) || null; if (!w) return null;
      let best = null, bs = 1e9;
      const p = this.players[e.owner], min = (w.min || 0) * T;
      for (const t of this.units) {
        if (t.inside || this.ally(t.owner, e.owner)) continue;
        if (Math.abs(t.x - e.x) > range + 40 || Math.abs(t.y - e.y) > range + 40) continue;
        if (!this.canHit(w, t) || !p.vis[this.cell(t.x, t.y)]) continue;
        const d = this.gap(e, t);
        if (d > range || d < min) continue;
        const s = d + (t.def.worker ? 70 : t.def.w ? 0 : 40) + (t.hp / t.max) * 20;
        if (s < bs) { bs = s; best = t; }
      }
      if (w.ground) for (const t of this.blds) {
        if (this.ally(t.owner, e.owner)) continue;
        const d = this.gap(e, t);
        if (d > range || d < min) continue;
        const s = d + (t.def.w1 && t.done ? 10 : 260);
        if (s < bs && this.canSee(e.owner, t)) { bs = s; best = t; }
      }
      return best;
    }
    fire(e, t, w) {
      const p = this.players[e.owner];
      let dmg = w.dmg + (w.bonus && t.def.tags.includes(w.vs) ? w.bonus : 0);
      dmg *= (1 + 0.12 * p.up.weapons) * this.spite(e, t);
      e.cd = w.cd / (e.stim > 0 ? 1.5 : this.frenzy(e) ? 1.3 : 1);
      e.shotT = this.time;
      const a = K.atan2(t.y - e.y, t.x - e.x), m = e.r + 4;
      const from = { x: e.x + K.cos(a) * m, y: e.y + K.sin(a) * m };
      this.ev('shot', { fx: w.fx, x: from.x, y: from.y, tx: w.line ? from.x + K.cos(a) * w.range * T : t.x, ty: w.line ? from.y + K.sin(a) * w.range * T : t.y, a, airF: !!e.def.air, airT: !!t.def.air, owner: e.owner, tr: t.r });
      if (w.suicide) { this.blast(e.x, e.y, w, e.owner, e.id); this.kill(e); return; }
      if (w.line) { this.rake(from, a, w, e); return; }
      if (w.proj) this.shots.push({ x: from.x, y: from.y, px: from.x, py: from.y, tx: t.x, ty: t.y, target: t.id, v: w.proj, dmg, w, src: e.id, owner: e.owner, base: w.dmg });
      else if (w.splash) this.blast(t.x, t.y, w, e.owner, e.id);
      else { this.strike(t, dmg, w, e.owner, e.id); if (w.chain) this.chain(t, dmg, w, e.owner, e.id); }
    }
    // What an Orc adds to a hit on t: others on the same victim, the skulls at home, and what it has eaten.
    spite(e, t) {
      const p = e && this.players[e.owner], g = p && p.f.gang; if (!g || e.kind !== 'unit') return 1;
      const on = t.gang = t.gang || new Map(); let n = 0; on.set(e.id, this.time);
      for (const [id, at] of on) if (this.time - at > g.wait) on.delete(id); else if (id !== e.id) n++;
      let heap = 0; for (const b of this.blds) if (b.owner === p.id && b.def.heap && b.done) heap = Math.max(heap, (b.skulls || 0) * b.def.heap.each);
      return (1 + g.each[p.up.gore ? 1 : 0] * Math.min(g.most, n)) * (1 + heap) * (e.meals ? 1 + e.meals * e.def.glut.grow : 1);
    }
    // Hit everything on the ground in a straight line, from the muzzle to the end of the weapon's reach.
    rake(from, a, w, e) {
      const l = w.range * T, cx = K.cos(a), cy = K.sin(a), mult = 1 + 0.12 * this.players[e.owner].up.weapons;
      for (const t of [...this.units, ...this.blds]) {
        if (t.def.air || t.inside || this.ally(t.owner, e.owner)) continue;
        const k = Math.max(0, Math.min(l, (t.x - from.x) * cx + (t.y - from.y) * cy)), x = from.x + cx * k, y = from.y + cy * k;
        if ((t.kind === 'unit' ? hyp(t.x - x, t.y - y) - t.r : rectDist(t, x, y)) <= w.line) this.strike(t, (w.dmg + (t.def.tags.includes(w.vs) ? w.bonus : 0)) * mult * this.spite(e, t), w, e.owner, e.id);
      }
    }
    // Move a unit bodily, by up to d away from (x, y), or towards it when d is negative. Heavy ones budge less; walls stop it.
    shove(t, x, y, d) {
      if (t.dead || t.inside || t.def.air || t.def.extra || t.sieged || t.trans > 0) return;
      const l = hyp(t.x - x, t.y - y) || 1, ux = (t.x - x) / l, uy = (t.y - y) / l; d *= Math.min(1, 14 / t.r); if (d < 0) d = -Math.min(-d, Math.max(0, l - t.r - 16));
      for (let left = Math.abs(d), g = Math.sign(d); left > 0; left -= 6) { const s = Math.min(6, left) * g, nx = t.x + ux * s, ny = t.y + uy * s; if (!this.nav.freeAt(nx, ny)) break; t.x = nx; t.y = ny; }
      t.wpT = 0;
    }
    // A hit from weapon w: the damage and whatever else it does.
    strike(t, dmg, w, owner, src) {
      this.hurt(t, dmg, owner, src);
      if (!t.dead) this.mark(t, w, src);
      const s = w.leech && this.get(src); if (s && s.shMax) s.sh = Math.min(s.shMax, s.sh + dmg * w.leech); else if (s) s.hp = Math.min(s.max, s.hp + dmg * w.leech);
    }
    // What a hit leaves behind besides the damage.
    mark(t, w, src) {
      if (w.foul) t.foulT = this.time + w.foul;
      if (t.kind === 'unit') {
        const e = this.get(src), at = w.pull && e; if (at) this.shove(t, at.x, at.y, -w.pull); if (w.knock && e) this.shove(t, e.x, e.y, w.knock);
        if (w.hold && e && !(e.grabT > this.time) && !(t.heldT > this.time - 2) && !t.def.air && !t.def.extra && !t.sieged && !(t.trans > 0) && t.def.supply <= 2) { t.heldT = this.time + w.hold; e.grabT = this.time + w.again; }
      }
      if (w.slow && t.kind === 'unit') t.slowT = Math.max(t.slowT || 0, w.slow);
    }
    // Jump on to more enemies near the first, a little weaker each time.
    chain(t, dmg, w, owner, src) {
      const hit = new Set([t.id]); let at = t;
      for (let i = 0; i < w.chain; i++) {
        let best = null, bd = 2.6 * T;
        for (const q of this.units) if (!this.ally(q.owner, owner) && !q.inside && !hit.has(q.id) && this.canHit(w, q)) { const d = hyp(q.x - at.x, q.y - at.y); if (d < bd) { bd = d; best = q; } }
        if (!best) return;
        dmg *= 0.75; hit.add(best.id);
        this.ev('shot', { fx: w.fx, x: at.x, y: at.y, tx: best.x, ty: best.y, a: 0, airF: !!at.def.air, airT: !!best.def.air, owner, tr: best.r, jump: true });
        this.hurt(best, dmg, owner, src); at = best;
      }
    }
    // Damage everything of the other side on the ground around a point.
    blast(x, y, w, owner, src) {
      const mult = 1 + 0.12 * this.players[owner].up.weapons, by = this.get(src);
      for (const e of [...this.units, ...this.blds]) {
        if (e.def.air || e.inside || this.ally(e.owner, owner)) continue;
        const g = e.kind === 'unit' ? hyp(e.x - x, e.y - y) - e.r : rectDist(e, x, y);
        if (g > w.splash) continue;
        this.strike(e, (w.dmg + (e.def.tags.includes(w.vs) ? w.bonus : 0)) * mult * this.spite(by, e) * (g < w.splash * 0.4 ? 1 : 0.5), w, owner, src);
      }
    }
    hurt(t, dmg, owner, src) {
      if (t.dead) return;
      if (t.foulT > this.time) dmg *= 1.15;
      const arm = t.def.armor + (t.kind === 'unit' ? this.players[t.owner].up.plating : 0);
      // Shields take full damage. Armor only protects what's under them.
      const soak = Math.min(t.sh, dmg); t.sh -= soak;
      if (dmg > soak) t.hp -= Math.max(0.5, dmg - soak - arm);
      t.lastHit = this.time;
      const s = this.get(src);
      if (t.hp <= 0) { if (s) { s.kills = (s.kills || 0) + 1; if (s.def.glut && t.kind === 'unit') this.feed(s, t); } this.kill(t, owner); return; }
      const p = this.players[t.owner];
      if (this.time - (p.alertT || -99) > 12) { p.alertT = this.time; this.say(t.owner, t.kind === 'bld' || t.def.worker ? 'Your base is under attack' : 'Your forces are under attack', t.x, t.y, 'alert'); }
      if (t.kind === 'unit' && s && !t.orders.length && !t.target && !t.def.worker && this.canHit(this.weapon(t), s) && this.canSee(t.owner, s)) {
        t.target = s.id; if (!t.home) t.home = { x: t.x, y: t.y };
      }
    }
    // A Glutton eats what it kills.
    feed(u, t) {
      const g = u.def.glut; if (!t.def.supply) return;
      if ((u.meals || 0) < g.most) { u.meals = (u.meals || 0) + 1; u.max = Math.round(u.def.hp * (1 + g.grow * u.meals)); u.r = u.def.r * (1 + 0.05 * u.meals); }
      u.hp = Math.min(u.max, u.hp + u.max * g.heal); this.ev('feed', { x: u.x, y: u.y });
    }
    // A Foulmouth makes enemies nearby turn on him. Units told to attack one thing, or just to move, are not fooled.
    jeer(u) {
      const j = u.def.taunt; if (this.time < (u.jeerT || 0) || !this.units.some((t) => !this.ally(t.owner, u.owner) && t.def.w && !t.def.worker && !t.inside && this.gap(u, t) <= j.range * T)) return;
      u.jeerT = this.time + j.every; this.ev('jeer', { x: u.x, y: u.y, owner: u.owner, r: j.range * T });
      for (const t of this.units) if (!this.ally(t.owner, u.owner) && !t.def.worker && !t.inside && this.weapon(t) && this.canHit(this.weapon(t), u) && this.gap(u, t) <= j.range * T) { t.baitT = this.time + j.last; t.bait = u.id; }
    }
    // Attack t if possible, walking closer when chase is on. Returns false when the target is no good.
    engage(u, t, chase) {
      const w = this.weapon(u);
      if (!t || t.dead || t.inside || !this.canHit(w, t) || !this.canSee(u.owner, t)) return false;
      const d = this.gap(u, t);
      if (d <= w.range * T && d >= (w.min || 0) * T) {
        const a = K.atan2(t.y - u.y, t.x - u.x);
        u.aim = a; if (!u.def.turret) this.turn(u, a, 18);
        if (u.cd <= 0) this.fire(u, t, w);
        return true;
      }
      if (!chase) return false;
      if (u.sieged && this.get(u.target) === t && d < (w.min || 0) * T) return false;
      this.steer(u, t.x, t.y, 2, t.kind === 'bld' ? t : null);
      return true;
    }
    // Look for something to shoot (or heal) now and then, and deal with it. True while busy.
    fight(u, chase) {
      if (u.def.heal) return this.tend(u, chase);
      const w = this.weapon(u);
      if (!w || u.def.worker) return false;
      if (u.baitT > this.time) { if (this.engage(u, this.get(u.bait), chase)) { u.target = u.bait; return true; } u.baitT = 0; }
      if (u.scan <= 0) {
        u.scan = 0.3;
        const cur = this.get(u.target);
        // Keep shooting the current target unless it's out of reach or only a building.
        if (!cur || cur.kind === 'bld' || this.gap(u, cur) > w.range * T) {
          const t = this.acquire(u, chase ? Math.max(w.range, u.def.sight) * T : w.range * T);
          u.target = t ? t.id : 0;
        }
      }
      if (!u.target) return false;
      if (!this.engage(u, this.get(u.target), chase)) { u.target = 0; return false; }
      return true;
    }
    tend(u, chase) {
      const h = u.def.heal, now = h.shield ? 'sh' : 'hp', full = h.shield ? 'shMax' : 'max';
      if (u.scan <= 0) {
        u.scan = 0.3;
        let best = null, bs = 1e9;
        for (const t of this.units) {
          if (t.owner !== u.owner || t === u || t[now] >= t[full] || (!h.shield && !t.def.tags.includes(h.tag || 'bio'))) continue;
          const d = this.gap(u, t); if (d > (chase ? 8 : h.range) * T) continue;
          const s = d + t[now] / t[full] * 90; if (s < bs) { bs = s; best = t; }
        }
        u.target = best ? best.id : 0;
      }
      const t = this.get(u.target);
      if (!t || t[now] >= t[full]) { u.target = 0; return false; }
      if (this.gap(u, t) > h.range * T) { if (!chase) return false; this.steer(u, t.x, t.y, 4); return true; }
      t[now] = Math.min(t[full], t[now] + h.rate * DT);
      this.turn(u, K.atan2(t.y - u.y, t.x - u.x));
      u.healing = t.id; u.healT = this.time;
      return true;
    }

    // ---- working ----
    gather(u, o) {
      if (u.carry && !u.mineT) {
        if (this.deliver(u)) { if (u.orders.length > 1) { this.release(u); u.orders.shift(); } }
        return;
      }
      let r = this.get(o.id);
      if (r && r.kind === 'res' && r.type === 'gas') { r = r.ext ? this.get(r.ext) : null; if (r) o.id = r.id; }
      if (r && r.kind === 'bld' && (r.owner !== u.owner || !r.done || !(this.get(r.vent)?.amount > 0))) r = null;
      if (!r) {
        this.release(u);
        const near = this.nearRes(u, 'ore', o.x || u.x, o.y || u.y, 420);
        if (near) { o.id = near.id; o.x = near.x; o.y = near.y; } else u.orders.shift();
        return;
      }
      o.x = r.x; o.y = r.y;
      const gas = r.kind === 'bld';
      if (u.mineT > 0) {
        u.mineT -= DT;
        if (!gas) { this.turn(u, K.atan2(r.y - u.y, r.x - u.x)); u.cutting = this.time; }
        if (u.mineT <= 0) {
          const src = gas ? this.get(r.vent) : r, n = Math.min(gas ? 4 : src.rich ? 8 : 5, src.amount);
          if (!this.mode.endless) src.amount -= n; u.carry = { k: gas ? 'gas' : 'ore', n, rich: src.rich }; u.inside = false;
          this.release(u); u.wpT = 0;
          if (!gas && src.amount <= 0) { this.ents.delete(src.id); this.res.splice(this.res.indexOf(src), 1); this.nav.block(src, -1); }
          if (gas && src.amount <= 0) this.say(u.owner, 'Magic spring ran dry', r.x, r.y, 'info');
        }
        return;
      }
      if (!this.steer(u, r.x, r.y, 4, r)) return;
      const user = r.user && this.get(r.user);
      if (user && user !== u && user.using === r.id) {
        if (!gas && (o.wait = (o.wait || 0) + DT) > 0.25) {
          o.wait = 0;
          let best = null, bd = 230;
          for (const q of this.res) if (q.type === 'ore' && !(q.user && this.get(q.user)?.using === q.id)) { const d = hyp(q.x - u.x, q.y - u.y); if (d < bd) { bd = d; best = q; } }
          if (best) { o.id = best.id; u.wpT = 0; }
        }
        return;
      }
      r.user = u.id; u.using = r.id; u.mineT = gas ? 1.5 : 2.1; o.wait = 0;
      if (gas) u.inside = r.id;
    }
    deliver(u) {
      let best = null, bd = 1e9;
      for (const b of this.blds) if (b.owner === u.owner && b.def.drop && b.done) { const d = rectDist(b, u.x, u.y); if (d < bd) { bd = d; best = b; } }
      if (!best) return false;
      if (!this.steer(u, best.x, best.y, 5, best)) return false;
      const p = this.players[u.owner], n = u.carry.n * p.income * (p.f.gather || 1);
      p[u.carry.k] += n; p.stats[u.carry.k] += n; u.carry = null; u.wpT = 0;
      return true;
    }
    build(u, o) {
      const d = K.BUILDINGS[o.type], rect = { tx: o.tx, ty: o.ty, w: d.w, h: d.h };
      const x = (o.tx + d.w / 2) * T, y = (o.ty + d.h / 2) * T;
      if (!this.steer(u, x, y, 6, rect)) return;
      const done = () => { u.orders.shift(); this.backToWork(u); };
      if (!this.canPlace(u.owner, o.type, o.tx, o.ty)) { this.say(u.owner, this.siteMsg(u.owner, o.type, o.tx, o.ty), x, y); done(); return; }
      if (!this.afford(u.owner, d)) { done(); return; }
      this.pay(u.owner, d);
      const b = this.addBld(u.owner, o.type, o.tx, o.ty, false);
      this.ev('place', { pid: u.owner, x, y });
      const how = this.players[u.owner].f.build;
      if (how === 'hand') { u.orders[0] = { t: 'construct', id: b.id }; return; }
      if (how === 'warp') { done(); return; }
      // The worker is now part of the building.
      this.release(u); this.ents.delete(u.id); this.units.splice(this.units.indexOf(u), 1); u.dead = true;
    }
    backToWork(u) {
      if (u.orders.length || !u.resume) return;
      const r = this.get(u.resume); u.resume = 0;
      if (r) { u.orders = [{ t: 'gather', id: r.id }]; return; }
      const m = this.nearRes(u, 'ore', u.x, u.y, 500); if (m) u.orders = [{ t: 'gather', id: m.id }];
    }
    construct(u, o) {
      const b = this.get(o.id);
      if (!b || b.done || K.FACTIONS[b.def.faction].build !== 'hand') { u.orders.shift(); this.backToWork(u); return; }
      const who = b.builder && this.get(b.builder);
      if (who && who !== u && who.orders[0]?.id === b.id && who.orders[0].t === 'construct') { u.orders.shift(); this.backToWork(u); return; }
      b.builder = u.id;
      if (!this.steer(u, b.x, b.y, 6, b)) return;
      this.turn(u, K.atan2(b.y - u.y, b.x - u.x));
      u.cutting = this.time;
      if (!this.raise(b)) return;
      u.orders.shift();
      if (b.def.onGas && !u.orders.length) { u.orders = [{ t: 'gather', id: b.id }]; u.resume = 0; } else this.backToWork(u);
    }
    // One tick of building work. True once finished.
    raise(b) {
      const k = DT * this.haste / b.def.time; b.prog += k; b.hp = Math.min(b.max, b.hp + b.max * 0.9 * k); b.sh = Math.min(b.shMax, b.sh + b.shMax * k);
      if (b.prog < 1) return false;
      b.prog = 1; b.done = true; b.builder = 0;
      if (b.def.bloom) b.spread = 2;
      if (b.def.bloom || b.def.power) this.updGround();
      this.players[b.owner].stats.built++;
      this.ev('built', { pid: b.owner, type: b.type, x: b.x, y: b.y });
      return true;
    }
    repair(u, o) {
      const t = this.get(o.id), p = this.players[u.owner];
      if (!t || t.owner !== u.owner || t.hp >= t.max || !t.def.tags.includes('mech') || (t.kind === 'bld' && !t.done)) { u.orders.shift(); this.backToWork(u); return; }
      if (t.kind === 'bld' ? !this.steer(u, t.x, t.y, 6, t) : this.gap(u, t) > 8 && !this.steer(u, t.x, t.y, t.r + u.r + 6)) return;
      const hp = t.max / t.def.time * DT, c = t.def.ore * 0.25 * hp / t.max;
      if (p.ore < c) { this.say(u.owner, 'Not enough gems'); u.orders.shift(); return; }
      p.ore -= c; t.hp = Math.min(t.max, t.hp + hp); u.cutting = this.time;
      this.turn(u, K.atan2(t.y - u.y, t.x - u.x));
    }

    // ---- per tick ----
    updUnit(u) {
      u.px = u.x; u.py = u.y; u.moving = false;
      u.cd -= DT; u.scan -= DT; if (u.stim > 0) u.stim -= DT;
      if (u.blinkT > 0) u.blinkT -= DT;
      if (u.slowT > 0) u.slowT -= DT;
      if (u.life !== undefined && (u.life -= DT) <= 0) { this.kill(u); return; }
      const bloom = this.players[u.owner].bloom; if (bloom) u.onBloom = !!bloom[this.cell(u.x, u.y)];
      this.mend(u);
      if (u.heldT > this.time) { u.target = 0; return; }
      if (u.def.taunt) this.jeer(u);
      if (u.trans > 0) { u.trans -= DT; if (u.trans <= 0) { u.sieged = u.transTo; u.target = 0; } return; }
      const o = u.orders[0];
      if (!u.target && u.def.turret) { let d = u.dir - u.aim; d = K.atan2(K.sin(d), K.cos(d)); u.aim += Math.max(-0.1, Math.min(0.1, d)); }
      if (!o) {
        if (u.home && hyp(u.x - u.home.x, u.y - u.home.y) > 9 * T) { u.target = 0; u.scan = 1.5; }
        const had = u.target;
        if (this.fight(u, !u.sieged)) { if (!u.home) u.home = { x: u.x, y: u.y }; } else if (u.home && !had && !u.sieged && this.steer(u, u.home.x, u.home.y, 20)) u.home = null;
        return;
      }
      switch (o.t) {
        case 'move':
          if (this.steer(u, o.x, o.y, 3, null, o.cx, o.cy) || this.jammed(u, o)) u.orders.shift();
          break;
        case 'amove': case 'patrol':
          if (this.fight(u, !u.sieged)) { o.jam = 0; break; }
          if (this.steer(u, o.x, o.y, 3, null, o.cx, o.cy) || this.jammed(u, o)) {
            if (o.t === 'patrol' && u.orders.length === 1) { const { x, y } = o; o.x = o.cx = o.ox; o.y = o.cy = o.oy; o.ox = x; o.oy = y; o.jam = 0; u.wpT = 0; } else u.orders.shift();
          }
          break;
        case 'hold': this.fight(u, false); break;
        case 'attack': {
          const t = this.get(o.id);
          if (!t) { u.orders.shift(); break; }
          u.target = t.id;
          if (!this.engage(u, t, true)) {
            // A building in the fog is still worth walking to. A lost unit is not.
            if (t.kind === 'bld') this.steer(u, t.x, t.y, 2, t); else { u.orders.shift(); u.target = 0; }
          }
          break;
        }
        case 'gather': this.gather(u, o); break;
        case 'return': if (!u.carry || this.deliver(u)) { u.orders.shift(); if (!u.orders.length) { const m = this.nearRes(u, 'ore', u.x, u.y, 420); if (m) u.orders = [{ t: 'gather', id: m.id }]; } } break;
        case 'build': this.build(u, o); break;
        case 'construct': this.construct(u, o); break;
        case 'repair': this.repair(u, o); break;
      }
    }
    // Shields recharge and living things heal once left alone for a while.
    mend(e) {
      const f = K.FACTIONS[e.def.faction], unit = e.kind === 'unit', calm = this.time - e.lastHit;
      if (f.shield && e.sh < e.shMax && calm > f.shield.wait) e.sh = Math.min(e.shMax, e.sh + e.shMax * (unit ? f.shield.unit : f.shield.bld) * DT);
      if (f.regen && e.hp < e.max && calm > f.regen.wait) e.hp = Math.min(e.max, e.hp + e.max * (unit ? f.regen.unit * (e.onBloom ? 2 : 1) : f.regen.bld) * DT);
    }
    // A support building looks after everything of its side around it. Several of them don't add up.
    aura(b) {
      const a = b.def.aura, k = this.tick;
      if (k % 6 !== b.id % 6) return;
      for (const l of [this.units, this.blds]) for (const e of l) {
        if (e.owner !== b.owner || e.inside || (e.kind === 'bld' && !e.done) || e.auraT > k || (a.sh ? e.sh >= e.shMax : e.hp >= e.max || !e.def.tags.includes(a.tag)) || hyp(e.x - b.x, e.y - b.y) > a.range * T) continue;
        e.auraT = k + 6; e.auraAt = this.time;
        if (a.sh) e.sh = Math.min(e.shMax, e.sh + a.sh * 6 * DT); else e.hp = Math.min(e.max, e.hp + a.hp * 6 * DT);
      }
    }
    updBld(b) {
      const p = this.players[b.owner];
      if (!b.done) { if (p.f.build !== 'hand') this.raise(b); return; }
      this.mend(b);
      if (b.def.bloom && b.spread < b.def.bloom) b.spread = Math.min(b.def.bloom, b.spread + DT * 0.35);
      if (!b.powered) { b.target = 0; return; }
      if (b.def.aura) this.aura(b);
      if (b.def.w1) {
        b.cd -= DT; b.scan = (b.scan || 0) - DT;
        let t = this.get(b.target);
        if (t && (this.gap(b, t) > b.def.w1.range * T || this.gap(b, t) < (b.def.w1.min || 0) * T || !this.canSee(b.owner, t))) t = null;
        if (!t && b.scan <= 0) { b.scan = 0.25; t = this.acquire(b, b.def.w1.range * T); }
        b.target = t ? t.id : 0;
        if (t) { b.aim = K.atan2(t.y - b.y, t.x - b.x); if (b.cd <= 0) this.fire(b, t, b.def.w1); }
      }
      const q = b.queue[0]; if (!q) return;
      if (q.k === 'unit' && !q.on) {
        const s = K.UNITS[q.type].supply * (K.UNITS[q.type].count || 1);
        if (p.supply + s > p.cap) { if (!b.capMsg) { b.capMsg = true; this.say(b.owner, p.cap >= K.MAX_SUPPLY ? 'Army is at maximum size' : `Build more ${K.BUILDINGS[p.f.b.depot].name}s`, b.x, b.y); } return; }
        q.on = true; b.capMsg = false; p.supply += s;
      }
      q.t += DT * this.haste * (q.k === 'unit' && p.f.living && this.blds.some((x) => x.owner === b.owner && x.done && x.def.haste) ? K.BUILDINGS[p.f.b.support].haste : 1);
      if (q.t < q.time) return;
      b.queue.shift();
      if (q.k === 'unit') for (let i = 0; i < (K.UNITS[q.type].count || 1); i++) this.spawn(b, q.type);
      else { p.up[q.type]++; this.ev('research', { pid: b.owner, type: q.type, level: p.up[q.type] }); }
    }
    updShots() {
      for (const s of this.shots) {
        s.px = s.x; s.py = s.y;
        const t = this.get(s.target);
        if (t && !s.w.splash) { s.tx = t.x; s.ty = t.y; }
        const dx = s.tx - s.x, dy = s.ty - s.y, d = hyp(dx, dy), st = s.v * DT;
        if (d > st + 4) { s.x += dx / d * st; s.y += dy / d * st; continue; }
        s.gone = true;
        this.ev('hit', { fx: s.w.fx, x: s.tx, y: s.ty, air: !!(t && t.def.air) });
        if (s.w.splash) this.blast(s.tx, s.ty, s.w, s.owner, s.src);
        else if (t) { this.strike(t, s.dmg, s.w, s.owner, s.src); if (s.w.chain) this.chain(t, s.dmg, s.w, s.owner, s.src); }
        if (s.w.hatch) { const p = this.nav.nearestFree(s.x, s.y), u = this.addUnit(s.owner, s.w.hatch, p.x, p.y); u.life = u.def.life; }
      }
      if (this.shots.length) this.shots = this.shots.filter((s) => !s.gone);
    }
    // Push overlapping units apart, then keep walkers out of walls.
    collide() {
      const S = 48, grid = new Map();
      const ghostly = (u) => u.def.worker && u.orders[0] && (u.orders[0].t === 'gather' || u.orders[0].t === 'return');
      for (const u of this.units) {
        if (u.inside || ghostly(u)) continue;
        const k = ((u.x / S) | 0) + ((u.y / S) | 0) * 1000 + (u.def.air ? 1e6 : 0);
        const c = grid.get(k); if (c) c.push(u); else grid.set(k, [u]);
      }
      const fixed = (u) => u.sieged || u.trans > 0 || (u.orders[0] && u.orders[0].t === 'hold') || (u.cutting && this.time - u.cutting < 0.1);
      for (const [k, list] of grid) for (const o of [0, 1, 999, 1000, 1001]) {
        const other = grid.get(k + o); if (!other) continue;
        for (let i = 0; i < list.length; i++) for (let j = o ? 0 : i + 1; j < other.length; j++) {
          const a = list[i], b = other[j], m = a.r + b.r;
          let dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
          if (d2 >= m * m) continue;
          if (d2 < 0.01) { dx = this.rnd() - 0.5; dy = this.rnd() - 0.5; d2 = dx * dx + dy * dy + 0.001; }
          const d = Math.sqrt(d2), push = (m - d) * 0.45;
          const fa = fixed(a), fb = fixed(b); if (fa && fb) continue;
          // Someone standing still gives way less than someone walking.
          let wa = fa ? 0 : fb ? 1 : a.moving === b.moving ? 0.5 : a.moving ? 0.7 : 0.3;
          a.x -= dx / d * push * wa * 2; a.y -= dy / d * push * wa * 2;
          b.x += dx / d * push * (1 - wa) * 2; b.y += dy / d * push * (1 - wa) * 2;
        }
      }
      const L = N * T;
      for (const u of this.units) {
        if (u.inside) continue;
        u.x = Math.max(u.r, Math.min(L - u.r, u.x)); u.y = Math.max(u.r, Math.min(L - u.r, u.y));
        if (u.def.air) continue;
        const cx = Math.floor(u.x / T), cy = Math.floor(u.y / T), r = Math.min(u.r, 9);
        if (!this.nav.free(cx, cy)) {
          if (this.nav.freeAt(u.px, u.py)) { u.x = u.px; u.y = u.py; } else { const p = this.nav.nearestFree(u.x, u.y); const d = hyp(p.x - u.x, p.y - u.y) || 1; const s = Math.min(6, d); u.x += (p.x - u.x) / d * s; u.y += (p.y - u.y) / d * s; }
          continue;
        }
        if (!this.nav.free(cx - 1, cy)) u.x = Math.max(u.x, cx * T + r);
        if (!this.nav.free(cx + 1, cy)) u.x = Math.min(u.x, (cx + 1) * T - r);
        if (!this.nav.free(cx, cy - 1)) u.y = Math.max(u.y, cy * T + r);
        if (!this.nav.free(cx, cy + 1)) u.y = Math.min(u.y, (cy + 1) * T - r);
      }
    }
    updSupply() {
      for (const p of this.players) { p.supply = 0; p.cap = 0; }
      for (const u of this.units) this.players[u.owner].supply += u.def.supply;
      for (const b of this.blds) {
        const p = this.players[b.owner];
        if (b.done && b.def.supply) p.cap += b.def.supply;
        if (b.queue[0] && b.queue[0].on) p.supply += K.UNITS[b.queue[0].type].supply * (K.UNITS[b.queue[0].type].count || 1);
      }
      for (const p of this.players) p.cap = Math.min(p.cap, K.MAX_SUPPLY);
    }
    updVision() {
      for (const p of this.players) p.vis.fill(0);
      const mark = (e, s) => {
        const v = this.players[e.owner].vis, seen = this.players[e.owner].seen, cx = e.x / T - 0.5, cy = e.y / T - 0.5;
        for (let y = Math.max(0, Math.ceil(cy - s)); y <= Math.min(N - 1, cy + s); y++) {
          const w = Math.sqrt(s * s - (y - cy) * (y - cy));
          for (let x = Math.max(0, Math.ceil(cx - w)); x <= Math.min(N - 1, cx + w); x++) { v[y * N + x] = 1; seen[y * N + x] = 1; }
        }
      };
      for (const u of this.units) mark(u, u.def.sight);
      for (const u of this.units) if (u.cargo === 'truck') mark({ owner: 0, x: u.x, y: u.y }, 2); // trucks can always be seen
      for (const b of this.blds) mark(b, b.done ? b.def.sight : 4);
      // Remember enemy buildings where they were last seen.
      // A side that can never rebuild has its last buildings shown, so nobody has to hunt for them.
      for (const p of this.players) {
        const lost = p.id !== this.wild && !this.blds.some((b) => b.owner === p.id && b.def.drop) && !this.units.some((u) => u.owner === p.id && u.def.worker);
        if (lost && !p.exposed) for (const q of this.players) if (q === p || !this.ally(q.id, p.id)) this.say(q.id, q === p ? 'You have no main building or workers left. Your buildings are revealed' : `${this.many ? p.name + ': remaining' : 'Remaining enemy'} buildings revealed`, undefined, undefined, 'info');
        p.exposed = lost;
      }
      for (const p of this.players) {
        for (const b of this.blds) if (!this.ally(b.owner, p.id) && (this.players[b.owner].exposed || this.canSee(p.id, b)))
          p.ghosts.set(b.id, this.ghost(b));
        for (const [id, g] of p.ghosts) if (!this.ents.has(id) && this.canSee(p.id, g)) p.ghosts.delete(id);
      }
    }
    // How a building is remembered once out of sight.
    ghost(b) { return { id: b.id, kind: 'bld', type: b.type, def: b.def, owner: b.owner, tx: b.tx, ty: b.ty, w: b.w, h: b.h, x: b.x, y: b.y, prog: b.prog, done: b.done, hp: b.hp, max: b.max, sh: b.sh, shMax: b.shMax, spread: b.spread, powered: b.powered, r: b.r, aim: b.aim, queue: [], ghost: true }; }
    step() {
      if (this.winner !== null) return;
      this.tick++; this.time += DT;
      if (this.tick % 30 === 0) for (const r of this.res) {
        r.load = 0;
      }
      if (this.tick % 30 === 0) for (const u of this.units) { const r = u.orders[0] && u.orders[0].t === 'gather' && this.get(u.orders[0].id); if (r) r.load = (r.load || 0) + 1; }
      this.updSupply();
      if (this.tick % 15 === 0 && this.players.some((p) => p.bloom)) this.updGround();
      if (this.tick % 6 === 0) this.updVision();
      for (const u of [...this.units]) if (!u.dead) this.updUnit(u);
      for (const b of [...this.blds]) if (!b.dead) this.updBld(b);
      this.updShots();
      this.collide();
      for (const p of this.players) if (p.alive && !this.blds.some((b) => b.owner === p.id)) {
        p.alive = false; if (!this.many || p.id === this.wild) continue;
        this.tell(`${p.name} is out`, undefined, undefined, 'info'); for (const u of this.units.filter((q) => q.owner === p.id)) this.remove(u); // the match goes on without them
      }
      if (this.mode.waves || this.mode.id) { this.judge(); if (this.mode.waves || this.winner !== null) return; }
      const left = this.players.filter((p) => p.alive);
      if (new Set(left.map((p) => p.team)).size < 2) this.end(left.length ? left[0].id : -1, 'all');
    }
  };
})(globalThis.K);
