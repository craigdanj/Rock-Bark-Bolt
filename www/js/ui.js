// Touch input and the panels around the battlefield. The player commands squads, buildings and single workers.
(function (K) {
  const T = K.TILE, N = K.N, W = N * T, I = K.ISO, ME = 0, SQUADS = 3;
  const $ = (id) => document.getElementById(id), hyp = Math.hypot;
  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const paint = (d) => `<svg viewBox="0 0 24 24" stroke="#2b1608" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`; // the same, in colour
  const BOLT = paint('<path fill="#ffd24d" d="M14 1.500L4.500 13.500H10l-1.500 9L19.500 9.500H13z"/>'), STAR = paint('<path fill="#ffe39a" d="M13 2.500l2.500 7 7 2.500-7 2.500-2.500 7-2.500-7-7-2.500 7-2.500z"/><circle cx="4.500" cy="5" r="1.600" fill="#c98bff"/><circle cx="4.500" cy="19.500" r="1.600" fill="#c98bff"/>');
  // The Build button: a forged eight-sided medallion. The bevel is eight facets, lit from the top left; ring lists their colours clockwise from the top.
  const medal = (id, ring, rim, face, glow, horn, art) => {
    const at = (r) => [...Array(8)].map((_, n) => { const a = (n * 45 - 112.5) * Math.PI / 180; return [(45 + r * Math.cos(a)).toFixed(1), (45 + r * Math.sin(a)).toFixed(1)].join(' '); }), o = at(39), m = at(32), oct = (r) => 'M' + at(r).join('L') + 'z';
    return `<svg viewBox="0 0 90 90" aria-hidden="true"><defs><radialGradient id="${id}f" cx=".5" cy=".42" r=".62"><stop stop-color="${glow}"/><stop offset=".5" stop-color="${face[0]}"/><stop offset="1" stop-color="${face[1]}"/></radialGradient><linearGradient id="${id}s" x2="0" y2="1"><stop stop-color="#fffdf2"/><stop offset=".48" stop-color="#cfd3d6"/><stop offset=".52" stop-color="#8d959f"/><stop offset="1" stop-color="#4d5562"/></linearGradient><linearGradient id="${id}p" x2="0" y2="1"><stop stop-color="${face[0]}"/><stop offset=".35" stop-color="${face[1]}"/></linearGradient></defs>`
      + `<g stroke="#0c0a0d" stroke-width="1.600" stroke-linejoin="round"><path fill="${horn[0]}" d="M24 15L5 3l7 25zM66 15L85 3l-7 25zM10 38L1 45l9 9zM80 38l9 7-9 9z"/><path fill="${horn[1]}" stroke="none" d="M5 3l7 25 6-7zM85 3L78 28l-6-7zM1 45l9 9v-9zM89 45l-9 9v-9z"/></g>`
      + `<path fill="#0c0a0d" d="${oct(41.5)}"/>` + ring.map((c, n) => `<path fill="${c}" stroke="${c}" stroke-width=".3" d="M${o[n]}L${o[(n + 1) % 8]}L${m[(n + 1) % 8]}L${m[n]}z"/>`).join('') + `<path fill="none" stroke="${rim}" stroke-width=".9" d="${oct(38.4)}"/><path fill="url(#${id}f)" stroke="#0c0a0d" stroke-width="2" d="${oct(31.5)}"/><path fill="none" stroke="${glow}" stroke-width=".9" opacity=".8" d="${oct(28.5)}"/>`
      + at(35.6).map((q) => `<circle cx="${q.split(' ')[0]}" cy="${q.split(' ')[1]}" r="1.900" fill="${rim}" stroke="#0c0a0d" stroke-width=".9"/>`).join('') + art.replace(/#S/g, `#${id}s`)
      + `<path fill="url(#${id}p)" stroke="#0c0a0d" stroke-width="4.500" stroke-linejoin="round" d="M14 63h62l6 9.500-6 9.500H14l-6-9.500z"/><path fill="url(#${id}p)" stroke="${ring[1]}" stroke-width="1.800" stroke-linejoin="round" d="M14 63h62l6 9.500-6 9.500H14l-6-9.500z"/></svg>`;
  };
  const HAMMER = medal('mb', ['#ffe9a6', '#e9b445', '#b67a22', '#87541a', '#6a3f14', '#93601d', '#d19a35', '#ffd978'], '#fff0bd', ['#2c3444', '#12151d'], '#2f8fe0', ['#f3ecd9', '#a79f92'],
    '<g transform="rotate(38 45 38)" stroke="#0a0b10" stroke-width="1.800" stroke-linejoin="round"><path fill="#3a3f4c" d="M41.500 30h7v40h-7z"/><path fill="#6d7587" stroke="none" d="M42.400 38h2v30h-2z"/><path fill="#e2a93c" d="M40.500 41h9v4h-9zM40.500 52h9v4h-9z"/><path fill="#dfe3e6" d="M41 15l4-9 4 9z"/>'
    + '<path fill="url(#S)" d="M28 15h34v18H28z"/><path fill="url(#S)" d="M28 13l-6-1.500-4 4v17l4 4 6-1.500zM62 13l6-1.500 4 4v17l-4 4-6-1.500z"/><path fill="#fff" stroke="none" opacity=".75" d="M19.500 16.500l3-3 4.500 1v2.500zM63 14.500l4.500-1 3 3-7.500.5z"/><path fill="#e2a93c" d="M28 12.500h4v23h-4zM58 12.500h4v23h-4z"/>'
    + '<path fill="#e2a93c" d="M45 11.500L56 24 45 36.500 34 24z"/><path fill="#1c6fe0" stroke-width="1.200" d="M45 15.500L52.500 24 45 32.500 37.500 24z"/><path fill="#8fe6ff" stroke="none" d="M45 16.300V24h-6.800z"/><path fill="#4cb4ff" stroke="none" d="M45 16.300V24h6.800z"/></g>');
  const HALT = medal('mc', ['#ffb3a6', '#f0584f', '#b81f2b', '#84121e', '#640b16', '#8f1621', '#d23a3c', '#ff8a7c'], '#ffd9d0', ['#6d0f1a', '#2a0409'], '#e8303a', ['#f3ecd9', '#a79f92'],
    '<g stroke="#1a0206" stroke-width="2" stroke-linejoin="round"><g id="mcx"><path fill="url(#S)" transform="rotate(45 45 38)" d="M40.500 20L45 13l4.500 7v36L45 63l-4.500-7z"/><path fill="url(#S)" transform="rotate(-45 45 38)" d="M40.500 20L45 13l4.500 7v36L45 63l-4.500-7z"/></g><path fill="#fff" stroke="none" opacity=".6" transform="rotate(-45 45 38)" d="M41.600 20.500L45 15v46l-3.400-5.500z"/><path fill="#ff4a4f" d="M45 31l7 7-7 7-7-7z"/><path fill="#ffc2b8" stroke="none" d="M45 32.500V38h-5.500z"/></g>');
  const G = {
    move: paint('<path fill="#e2a55c" d="M7.500 2.500h8v9l5 3c1.500 1 1.800 3 1.500 5H5c-.8-4 2.500-6 2.500-9.500z"/><path fill="#fdf0cf" d="M7 2.500h9v3.500H7zM4.500 19.500h18V22h-18z"/>'), retreat: svg('<path d="M9 6l-5 5 5 5M4 11h10a6 6 0 016 6v1"/>'), split: svg('<path d="M12 20v-7M12 13L5 6M12 13l7-7M5 11V6h5M14 6h5v5"/>'), join: svg('<path d="M12 4v9M5 20l7-7 7 7M8 8l4-4 4 4"/>'),
    siege: svg('<circle cx="12" cy="5" r="2.200"/><path d="M12 7.500V21M8 11h8M4 14c.5 4.500 4 7 8 7s7.500-2.500 8-7M2.500 16L4 13.500 6.500 15M21.500 16L20 13.500 17.500 15"/>'), unsiege: svg('<path d="M12 14V3M7 8l5-5 5 5M4 20h16"/>'), stim: BOLT, cancel: svg('<path d="M6 6l12 12M18 6L6 18"/>'), ok: svg('<path d="M5 13l5 5L20 6"/>'),
    ore: paint('<path fill="#20a79f" d="M6.500 3h11L22 9.500 12 22 2 9.500z"/><path fill="#92f5e8" stroke="none" d="M7 3.800h5L8.500 9.500H3z"/><path fill="#55d8cd" stroke="none" d="M12 3.800h5l4 5.700h-5.500zM8.500 9.500h7L12 21z"/>'), gas: paint('<path fill="#a044e0" d="M13 1.500c.7 4.800 8 7.500 8 13.500a8.500 8.500 0 01-17.500 0C3.500 9.500 10.500 7.500 13 1.500z"/><path fill="none" stroke="#f6d9ff" stroke-width="2.100" d="M17 14a4.800 4.800 0 10-4 5.200M14.500 15a2.100 2.100 0 10-2.500 1.500"/>'), repair: paint('<path fill="#e4e9ea" d="M20 6.500l-3.500 3.500-2.500-2.500L17.500 4A5 5 0 0011 10.500L4 17.500 6.500 20l7-7A5 5 0 0020 6.500z"/>'),
    blink: STAR, rally: paint('<path fill="#6f9bff" d="M6 3.500c5-2.500 8 2.500 14 0v9c-6 2.500-9-2.500-14 0z"/><path fill="none" stroke="#2b1608" stroke-width="4" d="M6 2.500V22"/><path fill="none" stroke="#e0a052" stroke-width="2" d="M6 2.500V22"/>'), auto: svg('<path d="M19 9a8 8 0 00-14-1M5 4v4h4M5 15a8 8 0 0014 1M19 20v-4h-4"/>'),
    weapons: paint('<path fill="#e4e9ea" d="M21.500 2.500L20 8.500 10.500 18 6 13.500 15.500 4z"/><path fill="#e0a052" d="M6.500 15.500l2 2L4.500 22 2 19.500z"/><path fill="#ffd24d" d="M5 11l8 8-1.500 1.500-8-8z"/>'), plating: paint('<path fill="#d59a55" d="M12 2l8.500 3v6c0 5.500-3.500 9-8.500 11-5-2-8.500-5.500-8.500-11V5z"/><path fill="none" d="M8 4v15M16 4v15"/><circle cx="12" cy="11" r="3.500" fill="#ffd24d"/>'),
    overdrive: BOLT, phase: STAR, frenzy: paint('<path fill="#86c94e" d="M4.500 18C2.500 8 10 3 21.500 3c.5 11-6 18-17 15z"/><path fill="none" d="M2.500 22c3-6 7-10 12.500-13"/>'),
  };
  const buzz = (n) => { try { navigator.vibrate && navigator.vibrate(n); } catch { /* fine */ } };
  const life = (e) => `${Math.ceil(e.hp)}/${e.max}${e.shMax ? `, crust ${Math.ceil(e.sh)}/${e.shMax}` : ''}`;
  const price = (c) => `<i><u class="ore"></u>${c.ore}${c.gas ? ` <u class="gas"></u>${c.gas}` : ''}</i>`;

  K.UI = class {
    constructor(R) {
      this.R = R; this.cv = R.cv; this.squads = new Set([0]); this.bsel = this.wsel = 0; this.mode = null; this.ghost = null; this.plans = []; this.touch = new Map();
      this.pings = []; this.active = false; this.mm = $('mini'); this.mg = this.mm.getContext('2d'); this.icons = new Map(); this.bind();
    }
    start(sim) {
      this.sim = sim; this.f = sim.players[ME].f; this.squads = new Set([0]); this.bsel = this.wsel = 0; this.mode = null; this.ghost = null; this.plans = []; this.touch.clear(); this.pings = [];
      this.sig = this.sqSig = this.drSig = this.topSig = ''; this.fast = 0; this.slow = 0; this.autoWorkers = true; this.active = true; this.alertAt = null; $('log').innerHTML = ''; this.closeDrawer();
      this.steward = new K.AI(sim, ME, 'steward'); this.met = new Set(); // units already explained
      const c = sim.blds.find((b) => b.owner === ME), a = Math.atan2(W / 2 - c.y, W / 2 - c.x);
      const h = sim.nav.nearestFree(c.x + Math.cos(a) * 190, c.y + Math.sin(a) * 190); this.home = { x: h.x, y: h.y };
      const f = this.f, nm = (r) => K.BUILDINGS[f.b[r]].name, own = (r) => sim.has(ME, f.b[r]);
      this.tips = [
        [`Open Build and drag a ${nm('barracks')} on to the map`, () => this.plans.length || sim.blds.some((b) => b.owner === ME && b.def.role === 'barracks')],
        [`Drag a ${nm('extractor')} on to a magic spring`, () => own('extractor') || sim.blds.some((b) => b.owner === ME && b.def.role === 'extractor')],
        [`Tap the ${nm('barracks')} to train troops. Hold a button to keep repeating it`, () => this.army().length >= 2],
        ['Tap a squad, then tap the ground to advance or an enemy to attack', () => this.army().some((u) => u.kills)],
        [`Take a second base with a new ${nm('core')}`, () => sim.blds.filter((b) => b.owner === ME && b.def.role === 'core').length > 1],
      ];
      if (sim.wave) this.tips = [['Waves march on your nearest building. Build up before the first one comes', () => sim.wave.n > 0], this.tips[2], this.tips[3]];
      if (sim.mode.id) this.tips = [[sim.mode.brief, () => sim.time > 16], [sim.mode.tip, () => sim.time > 60]];
      $('wavew').hidden = !K.goalText(sim); this.R.center(c.x + 50, c.y - 20); this.hud();
    }
    icon(type, team = 0) { const k = type + team; let u = this.icons.get(k); if (!u) { u = K.icon(type, team, 48).toDataURL(); this.icons.set(k, u); } return u; }
    army() { return this.sim.units.filter((u) => u.owner === ME && !u.def.worker && !u.def.life); }
    inSquad(n) { return this.army().filter((u) => (u.squad || 0) === n); }
    chosen() { return this.bsel || this.wsel ? [] : this.army().filter((u) => this.squads.has(u.squad || 0)); }
    building() { const b = this.bsel && this.sim.get(this.bsel); if (!b) this.bsel = 0; return b || null; }
    worker() { const w = this.wsel && this.sim.get(this.wsel); if (!w) this.wsel = 0; return w || null; }
    select(b, w = 0) { this.bsel = b; this.wsel = w; this.mode = null; K.audio.play('select'); }
    // Where a worker could be sent. Each gives a target, or the reason there is none.
    oreFor(w) {
      const s = this.sim, o = w.orders[0], cur = o && o.t === 'gather' && s.get(o.id); if (cur && cur.kind === 'res') return { t: cur };
      const busy = {}; for (const u of s.units) if (u.owner === ME && u.def.worker && u !== w && u.orders[0] && u.orders[0].t === 'gather') busy[u.orders[0].id] = (busy[u.orders[0].id] || 0) + 1;
      const l = s.res.filter((r) => r.type === 'ore' && s.players[ME].seen[s.cell(r.x, r.y)]), room = l.filter((r) => (busy[r.id] || 0) < 2), d = (r) => hyp(r.x - w.x, r.y - w.y);
      const t = (room.length ? room : l).sort((a, b) => d(a) - d(b))[0]; return t ? { t } : { no: 'No gems left that you have found' };
    }
    gasFor(w) {
      const s = this.sim, l = s.blds.filter((b) => b.owner === ME && b.done && b.def.role === 'extractor' && s.get(b.vent).amount > 0), name = K.BUILDINGS[this.f.b.extractor].name; if (!l.length) return { no: `Build a ${name} first` };
      const n = (b) => s.units.filter((u) => u !== w && u.owner === ME && u.def.worker && u.orders[0] && ((u.orders[0].t === 'gather' && u.orders[0].id === b.id) || (u.told && u.orders[0].t === 'repair' && u.resume === b.id))).length, t = l.filter((b) => n(b) < 3).sort((a, b) => hyp(a.x - w.x, a.y - w.y) - hyp(b.x - w.x, b.y - w.y))[0];
      return t ? { t } : { no: `Every ${name} has enough workers` };
    }
    broken(e) { return e.owner === ME && e.hp < e.max - 0.5 && e.def.tags.includes('mech') && (e.kind !== 'bld' || e.done); }
    repairFor(w) { const t = this.sim.blds.filter((b) => this.broken(b) && hyp(b.x - w.x, b.y - w.y) < 24 * T).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; return t ? { t } : { no: 'No damaged buildings nearby' }; }
    site(w) { return w.orders.find((o) => o.t === 'build' || o.t === 'construct'); } // what it is putting up, if anything
    tell(w, t, repair = false) { this.steward.tell(w, t.id, repair); this.R.mark(t.x, t.y, repair ? '#d9ffe0' : t.kind === 'bld' ? '#f3a7e6' : '#ffe9a8'); K.audio.play('order'); buzz(8); }
    // How far a tap is from something on screen, measured in world units.
    away(e, x, y, z) { return hyp(I.x(e.x, e.y) - I.x(x, y), I.y(e.x, e.y, z) - I.y(x, y)); }
    // With a worker selected, a tap can point at its next job. True if it did.
    tapJob(w, x, y, t) {
      if (t && t.owner !== ME && t.kind) return false;
      const s = this.sim, r = s.res.filter((q) => !q.ext && s.players[ME].seen[s.cell(q.x, q.y)] && this.away(q, x, y, 10) < 34).sort((a, b) => this.away(a, x, y, 10) - this.away(b, x, y, 10))[0];
      const other = t && t.kind === 'unit' && t.def.worker, res = r && (!t || (other && this.away(r, x, y, 10) < this.away(t, x, y, 8))), fix = t && !other && this.f.repair && this.broken(t), gas = t && t.kind === 'bld' && t.def.role === 'extractor' && t.done;
      if (!res && !fix && !gas) return false;
      if (this.site(w)) this.message('Busy building');
      else if (res && r.type === 'gas') this.message(`Build a ${K.BUILDINGS[this.f.b.extractor].name} there first`, 'error');
      else if (res) this.tell(w, r); else this.tell(w, t, fix); // a damaged gas building is repaired first
      return true;
    }
    cmd(c, snd = 'order') { this.sim.cmd(ME, c); if (snd) K.audio.play(snd); }
    order(c, snd) { this.cmd({ ids: this.chosen().map((u) => u.id), ...c }, snd); }

    // ---- touching the map ----
    pick(x, y) {
      const s = this.sim, slop = 13 / this.R.cam.z, X = I.x(x, y), Y = I.y(x, y); let best = null, bd = 1e9; const foes = this.chosen().length > 0;
      for (const u of s.units) {
        if (u.inside || !s.canSee(ME, u) || (u.owner === ME && u.def.worker)) continue;
        const d = hyp(I.x(u.x, u.y) - X, I.y(u.x, u.y, 8 + (u.def.air ? I.ALT : 0)) - Y) - u.r; if (d < slop && d - (foes && u.owner !== ME ? 30 : 0) < bd) { bd = d - (foes && u.owner !== ME ? 30 : 0); best = u; }
      }
      // Tapping any part of a tall building counts, not just its footprint. The nearest one wins.
      const inR = (e) => this.R.covers(e, x, y), near = (l) => l.filter(inR).sort((a, b) => b.x + b.y - a.x - a.y)[0];
      if (best && !(best.owner === ME && s.blds.some((b) => b.owner === ME && inR(b)))) return best;
      const b = near(s.blds.filter((q) => s.canSee(ME, q))) || near([...s.players[ME].ghosts.values()]); if (b) return b;
      // Workers come last, and need a closer tap while a squad is waiting for an order.
      const max = (foes ? 5 : 11) / this.R.cam.z, d = (u) => this.away(u, x, y, 8) - u.r; return s.units.filter((u) => u.owner === ME && u.def.worker && !u.inside && d(u) < max).sort((p, q) => d(p) - d(q))[0] || null;
    }
    tap(sx, sy) {
      const p = this.R.toWorld(sx, sy), { x, y } = p;
      if (this.ghost) { this.aimGhost(x, y); return; }
      if (this.mode) {
        const m = this.mode; this.mode = null;
        if (m === 'rally') { const b = this.building(); if (b) { this.cmd({ c: 'rally', ids: [b.id], x, y }); this.R.mark(x, y, '#d9ffe0'); } } else { this.order({ c: m, x, y }); this.R.mark(x, y, '#d9ffe0'); }
        this.hud(); return;
      }
      const plan = this.plans.find((q) => { const d = K.BUILDINGS[q.type]; return x >= q.tx * T && y >= q.ty * T && x < (q.tx + d.w) * T && y < (q.ty + d.h) * T; });
      if (plan) { this.dropPlan(plan); this.message('Building cancelled'); K.audio.play('click'); return; }
      const t = this.pick(x, y), men = this.chosen();
      const w = this.worker(); if (w && this.tapJob(w, x, y, t)) { this.hud(); return; }
      if (t && t.owner === ME) { if (t.kind !== 'unit') this.select(t.id); else if (t.def.worker) this.select(0, t.id); else this.pickSquad(t.squad || 0); this.hud(); return; }
      if (men.length) {
        if (t) { if (this.sim.get(t.id) && this.sim.canSee(ME, t)) this.order({ c: 'attack', id: t.id }, 'attack'); else this.order({ c: 'amove', x: t.x, y: t.y }, 'attack'); this.R.mark(t.x, t.y, '#ff7d8b'); } else { this.order({ c: 'amove', x, y }, 'order'); this.R.mark(x, y, '#ffe9a8'); }
        buzz(8); return;
      }
      if (t) this.message(`Enemy ${t.def.name}`);
      this.bsel = this.wsel = 0; this.hud();
    }
    pickSquad(n) {
      if (!this.bsel && !this.wsel && this.squads.size === 1 && this.squads.has(n)) { const l = this.inSquad(n); if (l.length) this.R.center(l.reduce((a, u) => a + u.x, 0) / l.length, l.reduce((a, u) => a + u.y, 0) / l.length); }
      this.squads = new Set([n]); this.bsel = this.wsel = 0; this.mode = null; K.audio.play('select'); this.hud();
    }

    // ---- placing buildings ----
    beginGhost(type) { this.mode = null; this.ghost = { type, tx: 0, ty: 0, ok: false, why: '' }; const c = this.R.toWorld(this.R.w / 2, this.R.h / 2 - 20); this.aimGhost(c.x, c.y); }
    // Put the ghost near a point, sliding to the closest spot that works.
    aimGhost(x, y) {
      const g = this.ghost, s = this.sim, d = K.BUILDINGS[g.type]; g.x = x; g.y = y;
      let tx = Math.round(x / T - d.w / 2), ty = Math.round(y / T - d.h / 2);
      const near = (l, max) => { let b = null, bd = max * T; for (const r of l) { const q = hyp((r.tx + d.w / 2) * T - x, (r.ty + d.h / 2) * T - y); if (q < bd) { bd = q; b = r; } } return b; };
      const taken = (r) => this.plans.some((q) => { const e = K.BUILDINGS[q.type]; return r.tx < q.tx + e.w && r.tx + d.w > q.tx && r.ty < q.ty + e.h && r.ty + d.h > q.ty; });
      const good = (a, b) => s.canPlace(ME, g.type, a, b) && !taken({ tx: a, ty: b });
      if (d.onGas) { const v = near(s.res.filter((r) => r.type === 'gas' && !r.ext && !taken(r)), 5); if (v) { tx = v.tx; ty = v.ty; } } else if (d.drop) { const v = near(s.map.bases.filter((b) => good(b.tx, b.ty)), 6); if (v) { tx = v.tx; ty = v.ty; } }
      if (!d.onGas && !good(tx, ty)) { const l = []; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (good(tx + i, ty + j)) l.push({ tx: tx + i, ty: ty + j }); const v = near(l, 3.6); if (v) { tx = v.tx; ty = v.ty; } }
      tx = Math.max(0, Math.min(N - d.w, tx)); ty = Math.max(0, Math.min(N - d.h, ty));
      if ((tx !== g.tx || ty !== g.ty) && g.drag) buzz(4);
      g.tx = tx; g.ty = ty; g.ok = good(tx, ty);
      g.why = g.ok ? '' : d.onGas ? 'Needs a magic spring' : !s.players[ME].seen[(ty + (d.h >> 1)) * N + tx + (d.w >> 1)] ? 'Unexplored' : taken(g) ? 'Already planned' : s.siteMsg(ME, g.type, tx, ty);
    }
    confirmGhost() {
      const g = this.ghost; if (!g) return; this.aimGhost(g.x, g.y);
      if (!g.ok) { this.message(g.why, 'error'); return; }
      this.plans.push({ type: g.type, tx: g.tx, ty: g.ty, at: this.sim.time }); this.ghost = null; K.audio.play('place'); buzz(15); this.runPlans(); this.hud();
      const p = this.sim.players[ME], d = K.BUILDINGS[g.type]; if (p.ore < d.ore || p.gas < d.gas) this.message('Will start when you can afford it');
    }
    builder(q) { return this.sim.units.find((u) => u.owner === ME && u.orders.some((o) => o.t === 'build' && o.type === q.type && o.tx === q.tx && o.ty === q.ty)); }
    dropPlan(q) { this.plans.splice(this.plans.indexOf(q), 1); const w = this.builder(q); if (w) { this.sim.cmd(ME, { c: 'stop', ids: [w.id] }); this.sim.backToWork(w); } }
    // Send the nearest worker for each planned building once it is affordable, and again if that worker is lost.
    runPlans() {
      const s = this.sim, p = s.players[ME]; let ore = p.ore, gas = p.gas; this.waiting = false;
      for (const q of [...this.plans]) {
        const d = K.BUILDINGS[q.type];
        if (s.blds.some((b) => b.owner === ME && b.type === q.type && b.tx === q.tx && b.ty === q.ty)) { this.plans.splice(this.plans.indexOf(q), 1); continue; }
        if (!s.canPlace(ME, q.type, q.tx, q.ty)) { const w = s.siteMsg(ME, q.type, q.tx, q.ty); this.dropPlan(q); this.message(`${d.name}: ${w}`, 'error'); continue; }
        if (!this.builder(q)) {
          if (ore < d.ore || gas < d.gas) { this.waiting = true; ore -= d.ore; gas -= d.gas; continue; }
          const free = s.units.filter((u) => u.owner === ME && u.def.worker && !u.inside && !u.orders.some((o) => o.t === 'build' || o.t === 'construct'));
          const l = free.filter((u) => !u.carry); if (!free.length) { this.waiting = true; continue; }
          s.cmd(ME, { c: 'build', ids: (l.length ? l : free).map((u) => u.id), type: q.type, tx: q.tx, ty: q.ty });
        }
        ore -= d.ore; gas -= d.gas;
      }
    }
    // Housekeeping between frames of the match.
    tick() {
      if (!this.active) return;
      const me = this.sim.players[ME]; // leave some room for fighters
      this.steward.tend(this.autoWorkers && !this.waiting && me.supply + 4 <= me.cap);
      if (this.sim.time < this.slow) return; this.slow = this.sim.time + 0.4;
      this.runPlans();
      const p = this.sim.players[ME];
      if (!this.waiting) for (const b of this.sim.blds) if (b.owner === ME && b.repeat && b.done && !b.queue.length) { const d = K.UNITS[b.repeat]; if (p.supply + d.supply * (d.count || 1) <= p.cap && this.sim.afford(ME, d, true) && !(d.req && !this.sim.has(ME, d.req))) this.sim.cmd(ME, { c: 'train', ids: [b.id], type: b.repeat }); }
    }

    // ---- events ----
    bind() {
      const cv = this.cv; document.addEventListener('contextmenu', (e) => e.preventDefault());
      window.addEventListener('pointerdown', () => K.audio.unlock(), true);
      cv.addEventListener('pointerdown', (e) => {
        if (!this.active) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
        const t = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; this.touch.set(e.pointerId, t); this.closeDrawer();
        if (this.touch.size > 1) { for (const q of this.touch.values()) { q.moved = true; q.ghost = false; } if (this.ghost) this.ghost.drag = false; return; }
        const g = this.ghost; if (g) { const p = this.R.toWorld(t.x, t.y), d = K.BUILDINGS[g.type], m = 26 / this.R.cam.z, cx = (g.tx + d.w / 2) * T, cy = (g.ty + d.h / 2) * T; if (Math.abs(p.x - cx) < d.w * T / 2 + m && Math.abs(p.y - cy) < d.h * T / 2 + m) { t.ghost = { dx: cx - p.x, dy: cy - p.y }; } }
      });
      cv.addEventListener('pointermove', (e) => {
        const t = this.touch.get(e.pointerId); if (!t || !this.active) return;
        const px = t.x, py = t.y, R = this.R;
        if (this.touch.size === 2) {
          const o = [...this.touch.values()].find((q) => q !== t), d0 = hyp(px - o.x, py - o.y) || 1; t.x = e.clientX; t.y = e.clientY;
          R.zoomAt((t.x + o.x) / 2, (t.y + o.y) / 2, (hyp(t.x - o.x, t.y - o.y) || 1) / d0); R.cam.x -= (t.x - px) / 2 / R.cam.z; R.cam.y -= (t.y - py) / 2 / R.cam.z; R.clamp(); return;
        }
        t.x = e.clientX; t.y = e.clientY;
        if (!t.moved && hyp(t.x - t.x0, t.y - t.y0) < 11) return;
        if (t.ghost && this.ghost) { t.moved = true; this.ghost.drag = { x: t.x, y: t.y, dx: t.ghost.dx, dy: t.ghost.dy }; return; }
        const f = t.moved ? 1 : 0; t.moved = true; R.cam.x -= (t.x - px) / R.cam.z * f; R.cam.y -= (t.y - py) / R.cam.z * f; R.clamp();
      });
      const up = (e) => { const t = this.touch.get(e.pointerId); if (!t) return; this.touch.delete(e.pointerId); if (this.ghost) this.ghost.drag = false; if (!t.moved && e.type === 'pointerup' && this.active) this.tap(t.x, t.y); };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      const mini = (e) => { const r = this.mm.getBoundingClientRect(); const k = 2 * W * I.A / r.width, p = I.world((e.clientX - r.left - r.width / 2) * k, (e.clientY - r.top) * k); this.R.center(p.x, p.y); };
      this.mm.addEventListener('pointerdown', (e) => { if (!this.active) return; this.mmOn = true; try { this.mm.setPointerCapture(e.pointerId); } catch { /* synthetic */ } mini(e); });
      this.mm.addEventListener('pointermove', (e) => { if (this.mmOn) mini(e); }); for (const n of ['pointerup', 'pointercancel']) this.mm.addEventListener(n, () => { this.mmOn = false; });

      // Buttons act on release. The action is remembered on touch, so a redraw in between can't change it.
      const press = (box, find) => {
        let a = null;
        box.addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); a = b && this.active ? find(b) : null; if (!a) return; b.classList.add('down'); a = { ...a, x: e.clientX, y: e.clientY }; if (a.hold) a.timer = setTimeout(() => { if (!a) return; const h = a; a = null; h.hold(); buzz(20); this.hud(); }, 420); });
        box.addEventListener('pointerup', (e) => { const q = a; a = null; for (const b of box.querySelectorAll('.down')) b.classList.remove('down'); if (!q) return; clearTimeout(q.timer); if (hyp(e.clientX - q.x, e.clientY - q.y) > 40) return; if (q.no) this.message(q.no, 'error'); else { q.act(); K.audio.play('click'); } this.hud(); });
        box.addEventListener('pointercancel', () => { if (a) clearTimeout(a.timer); a = null; });
      };
      press($('acts'), (b) => this.acts[+b.dataset.i]);
      press($('squads'), (b) => (b.dataset.n === 'all' ? { act: () => { this.squads = new Set([0, 1, 2]); this.bsel = this.wsel = 0; this.mode = null; } } : { act: () => this.pickSquad(+b.dataset.n) }));
      press($('place'), (b) => ({ act: () => { if (b.id === 'yes') this.confirmGhost(); else this.ghost = null; } }));
      press($('buildw'), () => ({ act: () => { if (this.ghost) this.ghost = null; else if (this.drawer) this.closeDrawer(); else this.openDrawer(); } }));

      // Swipe the drawer up and down to scroll it. Pull a building sideways to carry it out on to the map.
      const dr = $('drawer'); let d = null;
      dr.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-b]'); d = b && this.active ? { type: b.dataset.b, no: b.dataset.no, x: e.clientX, y: e.clientY } : null; });
      dr.addEventListener('pointermove', (e) => {
        if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (!d.out) { if (dx > -12 || Math.abs(dy) > Math.abs(dx) * 1.3) return; if (d.no) { this.message(d.no, 'error'); d = null; return; } d.out = true; this.closeDrawer(); this.beginGhost(d.type); buzz(12); try { dr.setPointerCapture(e.pointerId); } catch { /* synthetic */ } }
        if (this.ghost) this.ghost.drag = { x: e.clientX, y: e.clientY, carry: true };
      });
      dr.addEventListener('pointerup', (e) => {
        const q = d; d = null; if (!q) return;
        if (!q.out) { if (hyp(e.clientX - q.x, e.clientY - q.y) > 12) return; if (q.no) { this.message(q.no, 'error'); return; } this.closeDrawer(); this.beginGhost(q.type); K.audio.play('click'); this.hud(); return; }
        if (this.ghost) { this.ghost.drag = false; const r = $('buildb').getBoundingClientRect(); if (e.clientX > r.left - 8 && e.clientY > r.top - 8) this.ghost = null; } this.hud();
      });
      dr.addEventListener('pointercancel', () => { if (d && d.out && this.ghost) this.ghost.drag = false; d = null; });
      $('log').addEventListener('pointerdown', () => { if (this.alertAt) this.R.center(this.alertAt.x, this.alertAt.y); });
      $('tipx').addEventListener('click', () => { this.tips = []; this.hud(); });
    }
    openDrawer() { this.drawer = true; this.drSig = ''; document.body.classList.add('drawer'); this.drawDrawer(); }
    closeDrawer() { this.drawer = false; document.body.classList.remove('drawer'); }
    drawDrawer() {
      const s = this.sim, p = s.players[ME], l = K.ROLES.map((r) => K.BUILDINGS[this.f.b[r]]).filter((d) => s.offers(ME, d.id));
      const sig = l.map((d) => (d.req && !s.has(ME, d.req) ? 'x' : p.ore < d.ore || p.gas < d.gas ? '$' : '-')).join(''); if (sig === this.drSig) return; this.drSig = sig;
      const top = $('list').scrollTop;
      $('list').innerHTML = l.map((d, i) => `<div data-b="${d.id}" ${sig[i] === 'x' ? `data-no="Requires: ${K.BUILDINGS[d.req].name}"` : ''} class="${sig[i] === 'x' ? 'no' : sig[i] === '$' ? 'poor' : ''}"><img src="${this.icon(d.id)}" alt=""><span><b>${d.name}</b>${sig[i] === 'x' ? `<em>Needs ${K.BUILDINGS[d.req].name}</em>` : price(d)}</span></div>`).join('');
      $('list').scrollTop = top;
    }

    // ---- buttons for whatever is selected ----
    makeActs() {
      const s = this.sim, p = s.players[ME], b = this.building(), out = [];
      if (this.mode) return [{ g: 'cancel', name: 'Cancel', act: () => { this.mode = null; } }];
      if (b) {
        if (b.owner !== ME) { this.bsel = 0; return out; }
        if (!b.done) return [{ g: 'cancel', name: 'Cancel', act: () => this.cmd({ c: 'cancel', ids: [b.id] }, null) }];
        for (const t of b.def.trains || []) if (s.offers(ME, t)) {
          const d = K.UNITS[t], n = b.queue.filter((q) => q.type === t).length;
          if (d.worker) out.push({ type: t, name: d.name, cost: d, n, act: () => this.cmd({ c: 'train', ids: [b.id], type: t }, null) }, { g: 'auto', name: this.autoWorkers ? 'Auto on' : 'Auto off', on: this.autoWorkers, act: () => { this.autoWorkers = !this.autoWorkers; } });
          else out.push({ type: t, name: d.name, cost: d, n, rep: b.repeat === t, no: d.req && !s.has(ME, d.req) && 'Requires: ' + K.BUILDINGS[d.req].name, act: () => { if (b.repeat === t) b.repeat = null; else { this.cmd({ c: 'train', ids: [b.id], type: t }, null); if (!this.met.has(t)) { this.met.add(t); this.message(`${d.name}: ${d.desc}`); } } }, hold: () => { b.repeat = b.repeat === t ? null : t; this.message(b.repeat ? `${d.name}s will keep coming` : 'Repeat off'); } });
        }
        for (const t of b.def.research || []) { const d = K.UPGRADES[t], l = p.up[t], top = l >= d.max; out.push({ g: t, name: K.upName(this.f.id, t) + (d.max > 1 && !top ? ' ' + (l + 1) : ''), cost: top ? null : { ore: d.ore[l], gas: d.gas[l] }, on: top, no: top ? 'Fully researched' : s.researching(ME, t) && 'Already in progress', act: () => { this.cmd({ c: 'research', ids: [b.id], type: t }, null); this.message(d.desc); } }); }
        if (b.def.trains && !b.def.drop) out.push({ badge: (b.squad || 0) + 1, name: 'Joins squad', act: () => this.cmd({ c: 'squad', ids: [b.id], n: ((b.squad || 0) + 1) % SQUADS }, null) }, { g: 'rally', name: 'Rally', act: () => { this.mode = 'rally'; } });
        if (b.queue.length) out.push({ g: 'cancel', name: 'Undo', act: () => this.cmd({ c: 'cancel', ids: [b.id] }, null) });
        return out;
      }
      const w = this.worker();
      if (w) {
        if (this.site(w)) return out;
        const q = w.asked && s.get(w.asked.id), o = w.orders[0], j = q || (o && s.get(o.id)), fix = q ? w.asked.repair : o && o.t === 'repair', on = !j ? '' : fix ? 'repair' : j.kind === 'bld' ? 'gas' : 'ore';
        const add = (g, name, f, repair) => out.push({ g, name, on: on === g, no: f.no, act: () => this.tell(w, f.t, repair) });
        add('ore', 'Gems', this.oreFor(w)); add('gas', 'Magic', this.gasFor(w)); if (this.f.repair) add('repair', 'Repair', this.repairFor(w), true); return out;
      }
      const men = this.chosen(); if (!men.length) return out;
      out.push({ g: 'move', name: 'Move', act: () => { this.mode = 'move'; } }, { g: 'retreat', name: 'Retreat', act: () => { this.order({ c: 'unsiege' }, null); this.order({ c: 'move', ...this.home }); } });
      const tank = men.filter((u) => u.def.siege);
      if (tank.some((u) => !u.sieged)) out.push({ g: 'siege', name: 'Anchor', act: () => this.order({ c: 'siege' }, null) }); else if (tank.length) out.push({ g: 'unsiege', name: 'Release', act: () => this.order({ c: 'unsiege' }, null) });
      if (p.up.overdrive && men.some((u) => u.type === 'trooper')) out.push({ g: 'stim', name: 'Overdrive', act: () => this.order({ c: 'stim' }, 'stim') });
      const jump = men.filter((u) => u.def.blink); if (p.up.phase && jump.length) { const w = Math.ceil(Math.min(...jump.map((u) => u.blinkT))); out.push({ g: 'blink', name: w > 0 ? w + ' s' : 'Stone Step', no: w > 0 && `Ready in ${w} s`, act: () => { this.mode = 'blink'; } }); }
      if (this.squads.size === 1) {
        const n = [...this.squads][0];
        if (men.length > 1) out.push({ g: 'split', name: 'Split', act: () => { const to = [0, 1, 2].filter((q) => q !== n).sort((a, b) => this.inSquad(a).length - this.inSquad(b).length || a - b)[0]; const l = men.slice().sort((a, b) => a.type.localeCompare(b.type)).filter((_, i) => i % 2); this.cmd({ c: 'squad', ids: l.map((u) => u.id), n: to }, null); this.message(`Half joined squad ${to + 1}`); } });
        if (this.army().length > men.length) out.push({ g: 'join', name: 'Gather all', act: () => this.cmd({ c: 'squad', ids: this.army().map((u) => u.id), n }, null) });
      }
      return out;
    }

    // ---- panels ----
    hud() {
      const s = this.sim, p = s.players[ME], m = Math.floor(s.time / 60), se = Math.floor(s.time % 60); // and what the match is about
      const goal = K.goalText(s); if (goal) { $('waven').textContent = goal[0]; $('wavet').textContent = goal[1]; $('wavew').classList.toggle('low', !!goal[2]); }
      $('ore').textContent = Math.floor(p.ore); $('gas').textContent = Math.floor(p.gas); $('sup').textContent = Math.ceil(p.supply) + '/' + p.cap; $('clock').textContent = m + ':' + String(se).padStart(2, '0');
      $('sup').parentNode.classList.toggle('low', p.supply >= p.cap - 1 && p.cap < K.MAX_SUPPLY);
      const acts = this.acts = this.makeActs(), b = this.building(), poor = (c) => c && (p.ore < c.ore || p.gas < c.gas);
      const sig = this.bsel + ':' + this.wsel + acts.map((a) => (a.type || a.g || 'b' + a.badge) + a.name + (a.n || '') + (a.no ? 'x' : '') + (a.on ? 'o' : '') + (a.rep ? 'r' : '') + (poor(a.cost) ? '$' : '')).join('|');
      if (sig !== this.sig) {
        this.sig = sig;
        $('acts').innerHTML = acts.map((a, i) => `<button data-i="${i}" class="${a.no && !a.on ? 'no' : ''} ${poor(a.cost) ? 'poor' : ''} ${a.on ? 'on' : ''} ${a.rep ? 'rep' : ''}">${a.type ? `<img src="${this.icon(a.type)}" alt="">` : a.badge ? `<strong>${a.badge}</strong>` : G[a.g]}<b>${a.name}</b>${a.cost ? price(a.cost) : ''}${a.n ? `<s>${a.n}</s>` : ''}</button>`).join('');
      }
      const st = $('status'); let txt = '';
      if (this.mode) txt = this.mode === 'rally' ? 'Tap where new units should go' : this.mode === 'blink' ? 'Tap where to jump' : 'Tap where to go. They will not stop to fight';
      else if (b) { const q = b.queue[0]; txt = `<b>${b.def.name}</b> ${life(b)}` + (!b.done ? ', building' : b.powered === false ? ', <em>no power</em>' : q ? `, ${q.k === 'up' ? K.upName(this.f.id, q.type) : K.UNITS[q.type].name}<span class="bar"><i style="width:${Math.min(1, q.t / q.time) * 100}%"></i></span>` : ''); if (!b.done) txt += `<span class="bar"><i style="width:${b.prog * 100}%"></i></span>`; }
      else if (this.worker()) { const w = this.worker(), h = this.site(w), on = acts.find((a) => a.on); txt = `<b>${w.def.name}</b> ${life(w)}, ${h ? 'building ' + (h.type ? K.BUILDINGS[h.type].name : (s.get(h.id) || w).def.name) : on ? { ore: 'gathering gems', gas: 'gathering magic', repair: 'repairing' }[on.g] : 'waiting'}`; }
      if (st.innerHTML !== txt && this.stTxt !== txt) { this.stTxt = txt; st.innerHTML = txt; }
      st.hidden = !txt || !!this.ghost; $('acts').hidden = !!this.ghost;
      const sq = [0, 1, 2].map((n) => { const l = this.inSquad(n), c = {}; for (const u of l) c[u.type] = (c[u.type] || 0) + u.def.supply; const top = Object.keys(c).sort((x, y) => c[y] - c[x])[0]; return { l, top, on: !this.bsel && !this.wsel && this.squads.has(n), hit: l.some((u) => s.time - u.lastHit < 2) }; });
      const qs = sq.map((q) => q.l.length + (q.top || '') + q.on + q.hit).join();
      if (qs !== this.sqSig) { this.sqSig = qs; $('squads').innerHTML = sq.map((q, n) => `<button data-n="${n}" class="${q.on ? 'on' : ''} ${q.hit ? 'hit' : ''}" aria-label="Squad ${n + 1}"><strong>${n + 1}</strong>${q.top ? `<img src="${this.icon(q.top)}" alt="">` : ''}<b>${q.l.length || ''}</b></button>`).join('') + `<button data-n="all" class="all">All</button>`; }
      if (this.bbStop !== !!this.ghost) { this.bbStop = !!this.ghost; $('buildb').innerHTML = this.ghost ? HALT + '<b>Cancel</b>' : HAMMER + '<b>Build</b>'; $('buildb').classList.toggle('stop', this.bbStop); }
      if (this.drawer) this.drawDrawer();
      while (this.tips.length && this.tips[0][1]()) this.tips.shift();
      const full = p.supply >= p.cap - 1.5 && p.cap < K.MAX_SUPPLY && !this.plans.some((q) => K.BUILDINGS[q.type].supply) && !s.blds.some((q) => q.owner === ME && !q.done && q.def.supply);
      const tip = full && s.time > 8 ? `Everyone is home and the house is full. Build a ${K.BUILDINGS[this.f.b.depot].name} to train more` : this.tips.length ? this.tips[0][0] : '';
      $('tip').hidden = !tip || !!this.ghost; $('tipx').hidden = full; if ($('tipt').textContent !== tip) $('tipt').textContent = tip;
    }
    message(text, kind = 'info', x, y) {
      const log = $('log'); let d = [...log.children].find((n) => n.dataset.k === text);
      if (!d) { d = document.createElement('div'); d.dataset.k = text; d.textContent = text; log.append(d); } d.className = kind; clearTimeout(d.to); d.to = setTimeout(() => d.remove(), kind === 'alert' || kind === 'wave' ? 5000 : Math.max(2400, text.length * 60));
      while (log.children.length > 2) log.firstChild.remove();
      if (kind === 'error') K.audio.play('error');
      if (kind === 'wave') { K.audio.play('alert', 0.7); this.pings.push({ x, y, t: 0 }); }
      if (kind === 'alert') { K.audio.play('alert'); buzz([30, 40, 30]); this.alertAt = { x, y, t: this.sim.time }; this.pings.push({ x, y, t: 0 }); }
    }
    event(e) {
      if (e.e === 'msg' && e.pid === ME) this.message(e.msg + (e.kind === 'alert' ? '. Tap to look' : ''), e.kind, e.x, e.y);
      if (e.pid !== ME) return;
      if (e.e === 'ready') { K.audio.play('ready', 0.6); const u = this.sim.get(e.id); if (u && !u.def.worker && !u.orders.length) this.sim.cmd(ME, { c: 'amove', ids: [u.id], ...this.home }); }
      if (e.e === 'built') { K.audio.play('built', 0.8); this.message(K.BUILDINGS[e.type].name + ' ready'); }
      if (e.e === 'research') { K.audio.play('built'); this.message(K.upName(this.f.id, e.type) + (K.UPGRADES[e.type].max > 1 ? ' ' + e.level : '') + ' researched'); }
    }

    // ---- per frame ----
    frame(dt) {
      const R = this.R, g = this.ghost;
      for (const p of this.pings) p.t += dt * 1.2; this.pings = this.pings.filter((p) => p.t < 5);
      if (g && g.drag) { // carried by a finger: float above it, and scroll near the edges
        const q = g.drag, d = K.BUILDINGS[g.type], E = 44, v = 620 * dt / R.cam.z; let mx = 0, my = 0;
        if (q.x < E) mx = -1; if (q.x > R.w - E) mx = 1; if (q.y < E) my = -1; if (q.y > R.h - E) my = 1; if (mx || my) { R.cam.x += mx * v; R.cam.y += my * v; R.clamp(); }
        const p = R.toWorld(q.x, q.y - (q.carry ? 46 + (d.w + d.h) * T / 2 * I.KY * R.cam.z : 0)); if (q.carry) this.aimGhost(p.x, p.y); else this.aimGhost(p.x + q.dx, p.y + q.dy);
      }
      const pl = $('place'); pl.hidden = !g || !!(g.drag && g.drag.carry);
      if (!pl.hidden) {
        const d = K.BUILDINGS[g.type], x = R.toScreen((g.tx + d.w / 2) * T, (g.ty + d.h / 2) * T).x, y = Math.max(62, Math.min(R.h - 62, R.toScreen((g.tx + d.w) * T, (g.ty + d.h) * T).y + 10));
        const low = y > R.h - 124, x0 = low ? 320 : 70, x1 = R.w - (low ? 180 : y < 130 ? 270 : 70); // clear of the squads, the Build button and the minimap
        pl.style.transform = `translate(${Math.max(x0, Math.min(x1, x)) - 62}px, ${y}px)`; $('yes').classList.toggle('no', !g.ok);
      }
      const why = $('why'); why.hidden = !g; if (g) { const d = K.BUILDINGS[g.type], t = g.ok ? `${d.name}: ${d.desc}` : g.why; if (why.textContent !== t) why.textContent = t; why.classList.toggle('bad', !g.ok); }
      this.fast += dt; if (this.fast > 0.1) { this.fast = 0; if (g && !g.drag) this.aimGhost(g.x, g.y); this.hud(); R.drawMini(this.mg, this.mm.width, this.mm.height, this.view(), this.pings); }
    }
    view() { const b = this.building(); return { me: ME, sel: new Set(b ? [b.id] : this.worker() ? [this.worker().inside || this.wsel] : this.chosen().map((u) => u.id)), hover: 0, overlay: (g) => this.overlay(g) }; }
    // Drawn on the ground, in world coordinates; stand() draws a see-through building on top.
    overlay(g) {
      const s = this.sim, R = this.R, z = R.cam.z, b = this.building();
      const stand = (type, x, y, al) => { const d = K.BUILDINGS[type]; R.up(g); g.globalAlpha = al; I.draw(g, I.sheet(type, ME), 0, 0, I.x(x + d.w * T / 2, y + d.h * T / 2), I.y(x + d.w * T / 2, y + d.h * T / 2)); g.globalAlpha = 1; R.flat(g); };
      if (b && b.rally) { g.setLineDash([6 / z, 5 / z]); g.lineWidth = 1.6 / z; g.strokeStyle = '#d9ffe0'; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.rally.x, b.rally.y); g.stroke(); g.setLineDash([]); R.up(g); const fx = I.x(b.rally.x, b.rally.y), fy = I.y(b.rally.x, b.rally.y); g.fillStyle = '#d9ffe0'; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx, fy - 26); g.lineTo(fx + 15, fy - 20); g.lineTo(fx + 1.8, fy - 13); g.fill(); R.flat(g); }
      for (const q of this.plans) { const d = K.BUILDINGS[q.type]; stand(q.type, q.tx * T, q.ty * T, 0.45); g.strokeStyle = '#ffe9a8'; g.lineWidth = 1.5 / z; g.setLineDash([5, 4]); g.strokeRect(q.tx * T, q.ty * T, d.w * T, d.h * T); g.setLineDash([]); }
      const range = (x, y, r, c = 'rgba(255,226,160,.7)') => { g.strokeStyle = c; g.lineWidth = 1.8 / z; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
      if (b && (b.def.w1 || b.def.aura)) range(b.x, b.y, (b.def.w1 || b.def.aura).range * T);
      const h = this.ghost; if (!h) return;
      const d = K.BUILDINGS[h.type], x = h.tx * T, y = h.ty * T;
      if (s.needsPower(d) || d.power) for (const q of s.blds) if (q.owner === ME && q.def.power && q.done) { g.fillStyle = 'rgba(143,227,255,.1)'; g.beginPath(); g.arc(q.x, q.y, q.def.power * T, 0, 7); g.fill(); range(q.x, q.y, q.def.power * T, 'rgba(143,227,255,.6)'); }
      if (d.power || d.bloom) range(x + d.w * T / 2, y + d.h * T / 2, (d.power || d.bloom) * T);
      if (d.w1 || d.aura) range(x + d.w * T / 2, y + d.h * T / 2, (d.w1 || d.aura).range * T);
      if (d.onGas) for (const r of s.res) if (r.type === 'gas' && !r.ext) range(r.x, r.y, 44, '#ffe9a8');
      if (d.drop) for (const q of s.map.bases) if (s.canPlace(ME, h.type, q.tx, q.ty)) { g.strokeStyle = '#ffe9a8'; g.lineWidth = 2 / z; g.setLineDash([8, 6]); g.strokeRect(q.tx * T, q.ty * T, 4 * T, 3 * T); g.setLineDash([]); }
      for (let i = 0; i < d.w; i++) for (let j = 0; j < d.h; j++) { g.fillStyle = h.ok ? 'rgba(90,230,120,.34)' : 'rgba(255,60,70,.5)'; g.fillRect(x + i * T + 1, y + j * T + 1, T - 2, T - 2); }
      stand(h.type, x, y, h.ok ? 0.75 : 0.5);
    }
  };
})(globalThis.K);
