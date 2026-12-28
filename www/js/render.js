// Draws the world: ground, things, effects and fog. The ground is drawn flat and tilted by the canvas (flat);
// everything with height stands upright on it (up), sorted from back to front.
(function (K) {
  const T = K.TILE, N = K.N, W = N * T, TAU = Math.PI * 2, hyp = Math.hypot, I = K.ISO, GUN = 11; // GUN: height shots leave from

  K.Renderer = class {
    constructor(cv) {
      this.cv = cv; this.g = cv.getContext('2d', { alpha: false });
      this.cam = { x: 0, y: 0, z: 1 }; this.parts = []; this.fx = []; this.bottom = 0; this.shake = 0;
      this.fogC = K.canvas(N, N); this.fogG = this.fogC.getContext('2d'); this.fogI = this.fogG.createImageData(N, N);
      this.resize();
    }
    resize() {
      this.dpr = Math.min(2, window.devicePixelRatio || 1);
      this.w = window.innerWidth; this.h = window.innerHeight;
      this.cv.width = this.w * this.dpr; this.cv.height = this.h * this.dpr;
    }
    load(sim) {
      this.sim = sim; this.land = K.paintGround(sim.map); this.terrain = this.land.ground; this.dirt = this.g.createPattern(this.land.soil, 'repeat'); this.land.props.forEach((p) => { p.gone = false; }); this.parts = []; this.fx = []; this.fogA = new Float32Array(N * N).fill(1);
      this.decals = K.canvas(W / 4, W / 4); this.decG = this.decals.getContext('2d');
      const m = this.mini = K.canvas(192, 192), g = m.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(this.terrain, 0, 0, 192, 192);
    }
    // The camera's x,y is the top left of the screen in plane coordinates. Keep the middle of the screen on the map.
    clamp() {
      const c = this.cam, hw = this.w / 2 / c.z, hh = (this.h - this.bottom) / 2 / c.z, p = I.world(c.x + hw, c.y + hh), q = (v) => Math.max(-40, Math.min(W + 40, v)), x = q(p.x), y = q(p.y);
      if (x !== p.x || y !== p.y) { c.x = I.x(x, y) - hw; c.y = I.y(x, y) - hh; }
    }
    center(x, y) { this.cam.x = I.x(x, y) - this.w / 2 / this.cam.z; this.cam.y = I.y(x, y) - (this.h - this.bottom) / 2 / this.cam.z; this.clamp(); }
    toWorld(x, y) { return I.world(this.cam.x + x / this.cam.z, this.cam.y + y / this.cam.z); }
    toScreen(x, y, z = 0) { return { x: (I.x(x, y) - this.cam.x) * this.cam.z, y: (I.y(x, y, z) - this.cam.y) * this.cam.z }; }
    zoomAt(x, y, k) {
      const c = this.cam, px = c.x + x / c.z, py = c.y + y / c.z; c.z = Math.max(0.55, Math.min(2.1, c.z * k)); c.x = px - x / c.z; c.y = py - y / c.z; this.clamp();
    }
    // Switch between drawing on the ground (world coordinates) and standing on it (plane coordinates).
    flat(g) { const { k, tx, ty } = this.tf; g.setTransform(I.A * k, I.KY * k, -I.A * k, I.KY * k, tx, ty); }
    up(g) { const { k, tx, ty } = this.tf; g.setTransform(k, 0, 0, k, tx, ty); }
    // Is this ground point covered, on screen, by a building standing on it? Follows the line of sight up;
    // masts and spires don't count.
    covers(e, x, y, from = 0) {
      const x0 = e.tx * T, y0 = e.ty * T, x1 = x0 + e.w * T, y1 = y0 + e.h * T, top = I.tall(e.type) * 0.65 * (e.done === false ? e.prog : 1);
      for (let h = from; h <= top; h += 5) { const s = (h - from) * I.LIFT; if (x + s >= x0 && x + s < x1 && y + s >= y0 && y + s < y1) return true; } return false;
    }

    // ---- effects ----
    puff(wx, wy, n, o) { // world position; o.z is the height
      if (this.parts.length > 900) return; const x = I.x(wx, wy), y = I.y(wx, wy, o.z || 0);
      for (let i = 0; i < n; i++) {
        const a = o.a === undefined ? Math.random() * TAU : I.angle(o.a) + (Math.random() - 0.5) * (o.arc || 0.6), v = (o.v || 60) * (0.3 + Math.random() * 0.9), l = (o.life || 0.5) * (0.6 + Math.random() * 0.7);
        this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * (o.a === undefined ? 0.75 : 1), r: (o.r || 3) * (0.6 + Math.random() * 0.8), grow: o.grow || 0, c: Array.isArray(o.c) ? o.c[(Math.random() * o.c.length) | 0] : o.c, t: 0, l, drag: o.drag || 2.5, line: o.line, chip: o.chip, glow: o.glow, fall: o.fall || 0 });
      }
    }
    boom(x, y, r, z = 6) {
      this.puff(x, y, 8 + r / 3, { c: ['#ffe9b0', '#ffb14f', '#f0642e'], v: r * 5, r: r * 0.3, life: 0.5, grow: -0.5, z, glow: true });
      this.puff(x, y, 4 + r / 5 | 0, { c: ['#3a3238', '#5a4c50', '#241d24'], v: r * 6, r: 1.6 + r * 0.03, life: 0.9, z: z + 6, chip: true, fall: 260, drag: 0.8 });
      this.fx.push({ k: 'glow', x: I.x(x, y), y: I.y(x, y, z), r: r * 2.6, c: '#ffb14f', t: 0, l: 0.4 });
      this.puff(x, y, 5 + r / 6, { c: ['#322a30', '#50464a'], v: r * 1.6, r: r * 0.45, life: 1.5, grow: 1.2, z });
      this.puff(x, y, 4 + r / 5, { c: '#ffe2a0', v: r * 9, r: 1.4, life: 0.5, line: true, z });
      this.fx.push({ k: 'ring', x, y, r, t: 0, l: 0.35, z });
    }
    scorch(x, y, r) {
      const g = this.decG, q = g.createRadialGradient(x / 4, y / 4, 0, x / 4, y / 4, r / 4);
      q.addColorStop(0, 'rgba(20,12,16,.5)'); q.addColorStop(0.6, 'rgba(20,12,16,.25)'); q.addColorStop(1, 'rgba(20,12,16,0)');
      g.fillStyle = q; g.fillRect(x / 4 - r / 4, y / 4 - r / 4, r / 2, r / 2);
    }
    // Turn simulation events into visuals. Only what the viewer can see.
    event(e, vis) {
      if (e.x === undefined || (vis && !vis[this.sim.cell(e.x, e.y)])) return false;
      const PX = I.x, PY = I.y;
      switch (e.e) {
        case 'shot': {
          const z0 = e.airF ? I.ALT : GUN, z1 = e.airT ? I.ALT : 8, x = PX(e.x, e.y), y = PY(e.x, e.y, z0), tx = PX(e.tx, e.ty), ty = PY(e.tx, e.ty, z1), a = I.angle(e.a), c = K.TEAMS[e.owner], at = { z: z1 };
          if (e.fx === 'rifle') {
            const s = () => (Math.random() - 0.5) * (e.tr || 8);
            this.fx.push({ k: 'trace', x, y, tx: tx + s(), ty: ty + s(), t: 0, l: 0.08, c: '#fff0bf', w: 1.6, glow: '#ffb14f' });
            this.fx.push({ k: 'flash', x, y, a, r: 7, t: 0, l: 0.07 }); this.puff(e.tx + s(), e.ty + s(), 2, { c: '#ffe2a0', v: 70, r: 1.1, life: 0.2, line: true, ...at });
          } else if (e.fx === 'laser' || e.fx === 'beam') {
            this.fx.push({ k: 'trace', x, y, tx, ty, t: 0, l: e.fx === 'beam' ? 0.22 : 0.13, c: c.light, w: e.fx === 'beam' ? 5 : 2.6, glow: c.main });
            this.puff(e.tx, e.ty, e.fx === 'beam' ? 7 : 3, { c: [c.light, '#fff'], v: 80, r: 1.6, life: 0.3, ...at });
          } else if (e.fx === 'arc') {
            for (let k = 0; k < 2; k++) this.fx.push({ k: 'bolt', x, y, tx, ty, t: 0, l: 0.2, c: k ? '#fff' : c.light, w: k ? 1.4 : 3.6, s: Math.random() * 99 }); this.puff(e.tx, e.ty, 4, { c: [c.light, '#fff'], v: 90, r: 1.4, life: 0.25, line: true, ...at });
          } else if (e.fx === 'lance' || e.fx === 'ray') {
            const big = e.fx === 'lance'; this.fx.push({ k: 'trace', x, y, tx, ty, t: 0, l: big ? 0.32 : 0.3, c: '#fffbe0', w: big ? 5 : 2.6, glow: c.main }); this.puff(e.tx, e.ty, big ? 10 : 3, { c: [c.light, '#fffbe0'], v: big ? 130 : 60, r: 1.8, life: 0.35, ...at });
          } else if (e.fx === 'flame') {
            this.puff(e.x, e.y, 9, { a: e.a, arc: 0.5, c: ['#ffd27a', '#ff9a3a', '#f0642e'], v: 230, r: 5, life: 0.4, grow: 1.2, z: 9, glow: true }); this.puff(e.tx, e.ty, 3, { c: '#3a2c2a', v: 30, r: 5, life: 0.7, grow: 1, z: 8 });
          } else if (e.fx === 'lash') {
            const q = [x, PY(e.x, e.y, 30), tx, ty]; this.fx.push({ k: 'trace', x: q[0], y: q[1], tx, ty, t: 0, l: 0.2, c: '#a5647f', w: 6 }, { k: 'slash', x: tx, y: ty, a, r: 20, t: 0, l: 0.22, c: '#f1e6c8' }); this.puff(e.tx, e.ty, 8, { c: 'rgba(200,185,165,.5)', v: 80, r: 5, life: 0.5, grow: 1, z: 2 });
          } else if (e.fx === 'chain') {
            this.fx.push({ k: 'chain', x, y, tx, ty, t: 0, l: 0.35 }); this.puff(e.tx, e.ty, 4, { c: ['#7d1f2c', '#cfc19a'], v: 80, r: 1.6, life: 0.3, ...at });
          } else if (e.fx === 'ram') {
            this.fx.push({ k: 'ring', x: e.tx, y: e.ty, r: 30, t: 0, l: 0.25 }); this.puff(e.tx, e.ty, 12, { a: e.a, arc: 1.6, c: 'rgba(200,185,165,.6)', v: 150, r: 5, life: 0.5, grow: 1, z: 4 });
          } else if (e.fx === 'howl') { // a wall of noise, growing as it goes
            for (let k = 1; k <= 7; k++) { const q = k / 7; this.fx.push({ k: 'ring', x: e.x + (e.tx - e.x) * q, y: e.y + (e.ty - e.y) * q, r: 9 + q * 13, t: -0.05 * k, l: 0.3, c: '#f3e6c4' }); this.puff(e.x + (e.tx - e.x) * q, e.y + (e.ty - e.y) * q, 3, { a: e.a, arc: 1, c: 'rgba(205,190,165,.55)', v: 130, r: 5, life: 0.5, grow: 1.2, z: 5 }); }
          } else if (e.fx === 'drip') {
            this.puff(e.x, e.y, 5, { c: ['#93b52c', '#d9f06a'], v: 24, r: 2.6, life: 0.35, z: I.ALT * 0.5 }); this.puff(e.tx, e.ty, 12, { c: ['#93b52c', '#d9f06a', '#5f7a1c'], v: 95, r: 3, life: 0.5, z: 3 });
          } else if (e.fx === 'claw' || e.fx === 'blade') {
            const q = (e.tr || 8) * 0.6; this.fx.push({ k: 'slash', x: tx - Math.cos(a) * q, y: ty - Math.sin(a) * q, a, r: e.fx === 'blade' ? 13 : 9, t: 0, l: 0.14, c: e.fx === 'blade' ? c.light : '#f1e6c8' });
          } else if (e.fx === 'burst') {
            this.puff(e.x, e.y, 26, { c: ['#93b52c', '#d9f06a', '#5f7a1c'], v: 170, r: 4, life: 0.55, z: 6 }); this.fx.push({ k: 'ring', x: e.x, y: e.y, r: 52, t: 0, l: 0.3 }); this.scorch(e.x, e.y, 34);
          } else if (e.fx === 'spit' || e.fx === 'spore' || e.fx === 'bolt' || e.fx === 'web' || e.fx === 'nova') this.puff(e.x, e.y, 2, { a: e.a, arc: 1, c: e.fx === 'web' ? '#efe9f2' : e.fx === 'bolt' || e.fx === 'nova' ? c.light : '#b7e23c', v: 60, r: 2, life: 0.2, z: z0 });
          else if (e.fx === 'cut') this.puff(e.tx, e.ty, 3, { c: '#ffe2a0', v: 60, r: 1.2, life: 0.25, line: true, ...at });
          else { const big = e.fx === 'siege', z = z0 + 6; this.fx.push({ k: 'flash', x, y: y - 6 * I.VZ, a, r: big ? 26 : 13, t: 0, l: 0.1 }); this.puff(e.x, e.y, big ? 7 : 3, { a: e.a, arc: 1, c: 'rgba(220,210,200,.4)', v: 60, r: 4, life: 0.6, grow: 1, z }); }
          break;
        }
        case 'hit': {
          const z = e.air ? I.ALT : 8;
          if (e.fx === 'spore') { this.puff(e.x, e.y, 20, { c: ['rgba(147,181,44,.7)', 'rgba(217,240,106,.6)', 'rgba(95,122,28,.6)'], v: 110, r: 6, life: 0.7, grow: 0.6, z }); this.fx.push({ k: 'ring', x: e.x, y: e.y, r: 40, t: 0, l: 0.3 }); } else if (e.fx === 'spit') this.puff(e.x, e.y, 6, { c: ['#b7e23c', '#d9f06a'], v: 70, r: 2.4, life: 0.35, z });
          else if (e.fx === 'web') this.puff(e.x, e.y, 9, { c: ['#ffffff', '#d8cfe0'], v: 90, r: 1.6, life: 0.5, line: true, z });
          else if (e.fx === 'nova') { this.puff(e.x, e.y, 18, { c: ['#fffbe0', '#8fe3ff', '#fff'], v: 150, r: 5, life: 0.5, grow: 0.8, z, glow: true }); this.fx.push({ k: 'ring', x: e.x, y: e.y, r: 46, t: 0, l: 0.35 }); this.scorch(e.x, e.y, 34); }
          else if (e.fx === 'bolt') this.puff(e.x, e.y, 5, { c: ['#cfeeff', '#fff'], v: 80, r: 1.8, life: 0.25, z });
          else if (e.fx === 'siege') { this.boom(e.x, e.y, 34); this.scorch(e.x, e.y, 40); this.shake = Math.min(6, this.shake + 1.5); } else this.puff(e.x, e.y, 6, { c: ['#ffe9b0', '#ffb14f'], v: 90, r: 2.4, life: 0.3, z });
          break;
        }
        case 'die': {
          const z = e.air ? I.ALT : e.bld ? 14 : 6;
          if (e.living) { const n = e.bld ? 60 : 8 + e.r; this.puff(e.x, e.y, n, { c: ['#6b8420', '#93b52c', '#70445c', '#4a2c40'], v: e.bld ? 190 : 50 + e.r * 4, r: e.bld ? 7 : 2 + e.r * 0.1, life: e.bld ? 1 : 0.6, z }); this.scorch(e.x, e.y, e.bld ? e.w * T * 0.8 : e.r * 2); if (e.bld) this.shake = 6; }
          else if (e.bld) { for (let i = 0; i < e.w * e.h; i++) this.boom(e.x + (Math.random() - 0.5) * e.w * T, e.y + (Math.random() - 0.5) * e.h * T, 30, Math.random() * 30); this.scorch(e.x, e.y, e.w * T * 0.8); this.shake = 8; } else if (e.bio) { this.puff(e.x, e.y, 9, { c: ['#7d1f2c', '#a63440', '#5b1620'], v: 70, r: 2.4, life: 0.6, z }); this.scorch(e.x, e.y, 14); } else { this.boom(e.x, e.y, e.r * 1.5, z); this.scorch(e.x, e.y, e.r * 2); }
          break;
        }
        case 'jeer': this.fx.push({ k: 'ring', x: e.x, y: e.y, r: e.r * 0.68, t: 0, l: 0.45, c: '#ff6a4a' }, { k: 'ring', x: e.x, y: e.y, r: e.r * 0.4, t: 0, l: 0.35, c: '#ffb08a' }); break;
        case 'feed': this.puff(e.x, e.y, 10, { c: ['#7d1f2c', '#a63440', '#cfc19a'], v: 80, r: 2.4, life: 0.6, z: 14 }); break;
        case 'stim': this.puff(e.x, e.y, 6, { c: ['#ff8d6b', '#ffc2a8'], v: 40, r: 2, life: 0.5, z: 10 }); break;
        case 'blink': for (const [x, y] of [[e.x, e.y], [e.tx, e.ty]]) { this.puff(x, y, 12, { c: ['#fff', K.TEAMS[e.owner].light], v: 110, r: 2, life: 0.35, z: 10 }); this.fx.push({ k: 'ring', x, y, r: 20, t: 0, l: 0.3 }); } break;
        case 'anchor': this.puff(e.x, e.y, 8, { c: 'rgba(200,185,165,.45)', v: 60, r: 5, life: 0.7, grow: 1 }); break;
        case 'built': this.puff(e.x, e.y, 14, { c: ['#ffe2a0', '#fff'], v: 120, r: 1.6, life: 0.5, line: true, z: 20 }); break;
      }
      return true;
    }
    mark(x, y, c) { this.fx.push({ k: 'mark', x, y, c, t: 0, l: 0.5 }); }

    // ---- frame ----
    draw(view, al, dt) {
      const g = this.g, c = this.cam, s = this.sim, me = view.me, vis = view.reveal ? null : s.players[me].vis;
      const sh = this.shake; this.shake = Math.max(0, sh - dt * 20);
      const ox = view.still ? 0 : (Math.random() - 0.5) * sh, oy = view.still ? 0 : (Math.random() - 0.5) * sh, k = c.z * this.dpr;
      this.tf = { k, tx: (-c.x + ox) * k, ty: (-c.y + oy) * k };
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#17121a'; g.fillRect(0, 0, this.cv.width, this.cv.height);
      const x0 = c.x - 90, y0 = c.y - 80, x1 = c.x + this.w / c.z + 90, y1 = c.y + this.h / c.z + 130;
      const on = (e) => { const X = I.x(e.x, e.y), Y = I.y(e.x, e.y); return X > x0 && X < x1 && Y > y0 && Y < y1; };
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'low'; // anything finer makes phones keep scaled copies of every picture, hundreds of MB
      this.up(g); this.drawRim(g); this.flat(g);
      // Only the part of the ground that can be on screen.
      const q = this.terrain.width / W, a = Math.max(0, I.world(c.x, c.y).x - 20), b = Math.max(0, I.world(c.x + this.w / c.z, c.y).y - 20), e1 = Math.min(W, I.world(c.x + this.w / c.z, c.y + this.h / c.z).x + 20), e2 = Math.min(W, I.world(c.x, c.y + this.h / c.z).y + 20), aw = e1 - a, bh = e2 - b;
      if (aw > 0 && bh > 0) { const over = this.land.shade, k = 256 / this.land.soil.width; if (!over) g.drawImage(this.terrain, a * q, b * q, aw * q, bh * q, a, b, aw, bh); g.fillStyle = this.dirt; g.save(); g.scale(k, k); g.fillRect(a / k, b / k, aw / k, bh / k); g.restore(); if (over) g.drawImage(over, a * q, b * q, aw * q, bh * q, a, b, aw, bh); g.drawImage(this.decals, a / 4, b / 4, aw / 4, bh / 4, a, b, aw, bh); }
      this.drawBloom(g, view);

      const now = performance.now() / 1000, sel = view.sel;
      const seen = (e) => !vis || e.owner === me || s.canSee(me, e);
      const list = s.units.filter((u) => !u.inside && on(u) && seen(u)), blds = s.blds.filter((e) => on(e) && seen(e)), res = s.res.filter((r) => !r.ext && on(r));
      const ghosts = vis ? [...s.players[me].ghosts.values()].filter((gh) => on(gh) && !(s.get(gh.id) && seen(s.get(gh.id)))) : [];
      for (const u of list) { u.dx = u.px + (u.x - u.px) * al; u.dy = u.py + (u.y - u.py) * al; }
      const walk = list.filter((u) => !u.def.air), fly = list.filter((u) => u.def.air);

      // Marks on the ground.
      for (const r of res) if (sel.has(r.id)) this.ring(g, r.x, r.y, r.w * T / 2 + 4, '#ffe9a8');
      for (const e of [...ghosts, ...blds]) this.drawPad(g, e, sel.has(e.id), view);
      for (const u of list) if (sel.has(u.id)) this.ring(g, u.dx, u.dy, u.r + 4, this.selColor(u, me));
      for (const p of this.fx) if (p.k === 'mark') this.drawMark(g, p);

      // Everything that stands up, from back to front.
      const items = [];
      for (const [t, r] of this.land.rocks) if (r.X < x1 && r.X + r.w > x0 && r.Y < y1 && r.Y + r.h > y0) items.push({ key: r.key, rock: r });
      // Scenery goes for good where a building has been seen.
      for (const p of this.land.props) if (!p.gone && p.X < x1 && p.X > x0 && p.Y < y1 && p.Y > y0) { for (const l of [blds, ghosts]) for (const e of l) if (p.tx >= e.tx - 1 && p.tx <= e.tx + e.w && p.ty >= e.ty - 1 && p.ty <= e.ty + e.h) p.gone = true; if (!p.gone) items.push({ key: p.x + p.y, prop: p }); }
      const solid = [];
      for (const r of res) solid.push({ key: r.x + r.y, res: r, e: r });
      for (const e of ghosts) solid.push({ key: e.x + e.y, bld: e, e, old: true });
      for (const e of blds) solid.push({ key: e.x + e.y, bld: e, e });
      for (const u of walk) {
        let key = u.dx + u.dy;
        for (const o of solid) { // long buildings: compare with the side the unit is on, not with the middle
          const e = o.e, bx = e.tx * T, by = e.ty * T, ex = bx + e.w * T, ey = by + e.h * T; if (Math.abs(u.dx - e.x) > 130 || Math.abs(u.dy - e.y) > 130) continue;
          if (u.dx >= ex || u.dy >= ey) { if (u.dx > bx && u.dy > by) key = Math.max(key, o.key + 0.1); } else if (u.dx <= bx || u.dy <= by) key = Math.min(key, o.key - 0.1);
        }
        items.push({ key, unit: u });
      }
      items.push(...solid); items.sort((p, o) => p.key - o.key); this.up(g);
      const R = this.land.R;
      for (const i of items) {
        if (i.rock) { const r = i.rock; g.drawImage(this.land.atlas, r.sx, r.sy, r.w, r.h, r.X, r.Y, r.w / R, r.h / R); } else if (i.prop) I.draw(g, I.sheet(i.prop.type), 0, 0, i.prop.X, i.prop.Y, i.prop.k); else if (i.unit) this.drawUnit(g, i.unit, now); else if (i.res) this.drawRes(g, i.res, now); else this.drawBld(g, i.bld, now, i.old);
      }
      for (const u of walk) this.drawHidden(g, u, blds);
      for (const u of fly) { g.fillStyle = 'rgba(20,12,24,.3)'; g.beginPath(); g.ellipse(I.x(u.dx, u.dy) + 14, I.y(u.dx, u.dy) + 2, u.r * 1.1, u.r * 0.6, 0, 0, TAU); g.fill(); }
      fly.sort((p, o) => p.dx + p.dy - o.dx - o.dy); for (const u of fly) this.drawUnit(g, u, now);
      this.drawShots(g, vis, al);
      this.drawFx(g, dt);
      if (vis) { this.flat(g); this.drawFog(g, s.players[me], dt); this.up(g); }
      for (const u of list) this.bar(g, u, I.x(u.dx, u.dy), I.y(u.dx, u.dy, I.tall(u.type) + (u.def.air ? I.ALT : 0)) - 7, u.r * 2 + 4, sel.has(u.id) || u.id === view.hover);
      for (const e of blds) this.bar(g, e, I.x(e.x, e.y), this.crown(e), e.w * T * 0.7, sel.has(e.id) || e.id === view.hover);
      if (view.overlay) { this.flat(g); view.overlay(g); }
    }
    // Where a building's bars go: just above its highest point.
    crown(e) { return I.y(e.x, e.y, I.tall(e.type)) - 12; }
    // The map is a thick slab of rock: show its two near edges.
    drawRim(g) {
      const rock = this.sim.map.def.rock, D = 46, l = [I.x(0, W), I.y(0, W)], m = [0, I.y(W, W)], r = [I.x(W, 0), I.y(W, 0)];
      for (const [p, q, k] of [[l, m, 0.95], [m, r, 0.6]]) { g.fillStyle = `rgb(${rock.map((v) => v * k | 0)})`; g.beginPath(); g.moveTo(p[0], p[1] - 1); g.lineTo(q[0], q[1] - 1); g.lineTo(q[0], q[1] + D); g.lineTo(p[0], p[1] + D); g.fill(); g.fillStyle = 'rgba(20,14,24,.45)'; g.beginPath(); g.moveTo(p[0], p[1] + D * 0.45); g.lineTo(q[0], q[1] + D * 0.45); g.lineTo(q[0], q[1] + D); g.lineTo(p[0], p[1] + D); g.fill(); }
    }
    // A unit behind something tall shows through as a pale copy with a team-coloured ring.
    drawHidden(g, u, blds) {
      const mid = 8; let hid = false;
      for (const e of blds) if (Math.abs(e.x - u.dx) < 150 && Math.abs(e.y - u.dy) < 150 && e.x + e.y > u.dx + u.dy && this.covers(e, u.dx, u.dy, mid)) { hid = true; break; }
      for (let t = 5; !hid && t < 20; t += 5) if (this.sim.map.wall[((u.dy + t) / T | 0) * N + ((u.dx + t) / T | 0)]) hid = true;
      if (!hid) return; const X = I.x(u.dx, u.dy), Y = I.y(u.dx, u.dy);
      g.globalAlpha = 0.42; I.draw(g, I.sheet(u.type, u.owner), u.dir, 0, X, Y, K.SCALE); g.globalAlpha = 0.9; g.strokeStyle = K.TEAMS[u.owner].light; g.lineWidth = 1.6; g.beginPath(); g.ellipse(X, Y, u.r + 2, (u.r + 2) * 0.577, 0, 0, TAU); g.stroke(); g.globalAlpha = 1;
    }
    // Bloom is drawn from the buildings the viewer knows about, so it gives nothing away.
    drawBloom(g, view) {
      const s = this.sim;
      if (!s.players.some((p) => p.bloom)) return;
      const src = view.reveal ? s.blds : [...s.blds.filter((b) => s.ally(b.owner, view.me)), ...s.players[view.me].ghosts.values()], P = W / 4;
      const l = src.filter((b) => b.spread > 0), sig = l.map((b) => b.id + ':' + (b.spread * 4 | 0)).join();
      if (!this.bloomC) { this.bloomC = K.canvas(P, P); this.rockC = K.canvas(N, N); }
      if (this.bloomFor !== s) { // rock never carries bloom
        this.bloomFor = s; this.bloomSig = null; const q = this.rockC.getContext('2d'); q.clearRect(0, 0, N, N); for (let i = 0; i < N * N; i++) if (s.map.wall[i]) q.fillRect(i % N, (i / N) | 0, 1, 1);
      }
      if (sig !== this.bloomSig) {
        this.bloomSig = sig; const q = this.bloomC.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, P, P); q.fillStyle = '#000';
        for (const b of l) { q.beginPath(); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, r = (b.spread + 0.35 + (K.noise(Math.cos(a) * 3 + b.id * 7 + 50, Math.sin(a) * 3 + 50, 5) - 0.5) * 1.3) * T / 4; q.lineTo(b.x / 4 + Math.cos(a) * r, b.y / 4 + Math.sin(a) * r); } q.fill(); }
        q.globalCompositeOperation = 'destination-out'; q.imageSmoothingEnabled = true; q.drawImage(this.rockC, 0, 0, P, P);
        q.globalCompositeOperation = 'source-in'; q.fillStyle = q.createPattern(K.bloomTexture(), 'repeat'); q.save(); q.scale(0.5, 0.5); q.fillRect(0, 0, P * 2, P * 2); q.restore();
      }
      g.globalAlpha = 0.86; g.drawImage(this.bloomC, 0, 0, W, W); g.globalAlpha = 1;
    }
    ring(g, x, y, r, c) { g.strokeStyle = 'rgba(15,10,18,.55)'; g.lineWidth = 3.4; g.beginPath(); g.ellipse(x, y, r, r, 0, 0, TAU); g.stroke(); g.strokeStyle = c; g.lineWidth = 1.7; g.stroke(); }
    selColor(e, me) { return e.owner === me ? '#d9ffe0' : e.owner < 0 ? '#ffe9a8' : this.sim.ally(e.owner, me) ? '#9fd8ff' : '#ff7d8b'; }
    bar(g, e, x, y, w, force) {
      const f = e.hp / e.max; if (!force && ((f >= 0.999 && e.sh >= e.shMax) || (e.kind === 'bld' && !e.done))) return;
      if (e.shMax) { g.fillStyle = '#17121a'; g.fillRect(x - w / 2 - 1, y - 5, w + 2, 5); g.fillStyle = '#8fe3ff'; g.fillRect(x - w / 2, y - 4, w * e.sh / e.shMax, 3); }
      g.fillStyle = '#17121a'; g.fillRect(x - w / 2 - 1, y - 1, w + 2, 5);
      g.fillStyle = f > 0.6 ? '#6fdc7c' : f > 0.3 ? '#ffc04d' : '#ff5a4d'; g.fillRect(x - w / 2, y, w * f, 3);
    }
    drawRes(g, r, now) {
      const f = r.amount / r.max, X = I.x(r.x, r.y), Y = I.y(r.x, r.y);
      if (r.type !== 'gas') {
        I.draw(g, I.sheet(r.rich ? 'gold' : 'ore'), 0, (f > 0.6 ? 0 : f > 0.25 ? 1 : 2) + (r.id % 2) * 3, X, Y);
        const t = (now * 0.4 + K.hash(r.id, 3, 1) * 7) % 5; if (t < 1) this.star(g, X + (K.hash(r.id, now * 0.08 | 0, 2) - 0.5) * 34, Y - 8 - K.hash(r.id, now * 0.08 | 0, 4) * 16, 7 * Math.sin(t * Math.PI)); return; // now and then one glints
      }
      I.draw(g, I.sheet('vent'), 0, r.amount > 0 ? 0 : 1, X, Y);
      if (r.amount > 0) for (let i = 0; i < 5; i++) { const t = (now * 0.3 + i / 5) % 1; this.blob(g, X + Math.sin(i * 2 + now * 0.7) * 6 + t * 12, Y - 12 - t * 46, 8 + t * 17, '#e58fd6', 0.5 * (1 - t) * Math.min(1, t * 6)); }
      g.globalAlpha = 1;
    }
    // A soft round spot of one colour, kept as a small picture. With lighter on, it adds light instead of covering.
    blob(g, x, y, r, c, a, lighter) {
      this.spots = this.spots || new Map(); let s = this.spots.get(c);
      if (!s) { s = K.canvas(48, 48); const q = s.getContext('2d'), l = q.createRadialGradient(24, 24, 0, 24, 24, 24); q.fillStyle = c; q.fillRect(0, 0, 48, 48); l.addColorStop(0, 'rgba(0,0,0,1)'); l.addColorStop(0.35, 'rgba(0,0,0,.72)'); l.addColorStop(0.7, 'rgba(0,0,0,.22)'); l.addColorStop(1, 'rgba(0,0,0,0)'); q.globalCompositeOperation = 'destination-in'; q.fillStyle = l; q.fillRect(0, 0, 48, 48); this.spots.set(c, s); }
      g.globalAlpha = Math.max(0, Math.min(1, a)); if (lighter) g.globalCompositeOperation = 'lighter'; g.drawImage(s, x - r, y - r, r * 2, r * 2); if (lighter) g.globalCompositeOperation = 'source-over';
    }
    star(g, x, y, r) { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * 0.16 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }
    // What a building leaves on the ground: the selection frame and its foundations.
    drawPad(g, e, sel, view) {
      const x = e.tx * T, y = e.ty * T, w = e.w * T, h = e.h * T;
      if (sel) { g.strokeStyle = 'rgba(15,10,18,.55)'; g.lineWidth = 5; g.beginPath(); g.roundRect(x - 5, y - 5, w + 10, h + 10, 10); g.stroke(); g.strokeStyle = this.selColor(e, view.me); g.lineWidth = 2.6; g.stroke(); }
      if (!e.done && K.FACTIONS[e.def.faction].build === 'hand') { g.fillStyle = '#4c464a'; g.beginPath(); g.roundRect(x + 2, y + 2, w - 4, h - 4, 6); g.fill(); g.strokeStyle = '#ffd98a'; g.lineWidth = 1.8; g.setLineDash([6, 5]); g.stroke(); g.setLineDash([]); }
    }
    progress(g, e) { const w = e.w * T * 0.7, x = I.x(e.x, e.y) - w / 2, y = this.crown(e); g.fillStyle = '#17121a'; g.fillRect(x, y, w, 5); g.fillStyle = '#ffd98a'; g.fillRect(x + 1, y + 1, (w - 2) * e.prog, 3); }
    drawBld(g, e, now) {
      const X = I.x(e.x, e.y), Y = I.y(e.x, e.y), sh = I.sheet(e.type, e.owner), build = K.FACTIONS[e.def.faction].build, w = e.w * T, h = e.h * T;
      if (!e.done) {
        const p = Math.max(0.05, e.prog);
        if (build === 'morph') { // swells up out of the ground
          const k = 0.35 + 0.65 * p + Math.sin(now * 4 + e.id) * 0.02; I.draw(g, sh, 0, 0, X, Y, k); g.globalAlpha = (1 - p) * 0.7; g.fillStyle = '#93b52c'; g.beginPath(); g.ellipse(X, Y - sh.top * k * 0.5, w * k * 0.4, w * k * 0.27, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
        } else if (build === 'warp') { // gathers out of light
          g.globalAlpha = 0.25 + 0.75 * p * p; I.draw(g, sh, 0, 0, X, Y); g.globalAlpha = (1 - p) * 0.8; g.strokeStyle = K.TEAMS[e.owner].light; g.lineWidth = 2; for (let i = 0; i < 3; i++) { const q = (now * 0.5 + i / 3) % 1, r = Math.max(w, h) * 0.62 * (1 - q * 0.6); g.beginPath(); g.ellipse(X, Y - q * sh.top, r, r * 0.577, 0, 0, TAU); g.stroke(); } g.globalAlpha = 1;
        } else { // rises from the bottom up
          I.draw(g, sh, 0, 0, X, Y, 1, 1 - p);
        }
        this.progress(g, e); return;
      }
      I.draw(g, sh, 0, 0, X, Y);
      if (I.has(e.type + ':top')) I.draw(g, I.sheet(e.type + ':top', e.owner), e.aim, 0, X, Y);
      const top = Y - sh.top * I.VZ;
      if (e.powered === false) { g.fillStyle = 'rgba(22,18,30,.8)'; g.beginPath(); g.arc(X, top, 15, 0, TAU); g.fill(); g.strokeStyle = '#ffd98a'; g.lineWidth = 2.6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(X + 3, top - 10); g.lineTo(X - 5, top + 2); g.lineTo(X + 5, top - 1); g.lineTo(X - 3, top + 11); g.stroke(); }
      if (e.queue.length) { const f = 0.5 + 0.5 * Math.sin(now * 5); g.fillStyle = `rgba(255,226,160,${0.35 + 0.6 * f})`; for (const [a, b] of [[w / 2 - 4, 0], [0, h / 2 - 4]]) { g.beginPath(); g.arc(X + I.x(a, b), Y + I.y(a, b, 6), 2.6, 0, TAU); g.fill(); } }
      const f = e.hp / e.max;
      if (f < 0.6 && !e.ghost && Math.random() < (0.7 - f) * 0.5) {
        const sx = e.x + w * (0.6 * K.hash(e.id, 1, 1) - 0.3), sy = e.y + h * (0.6 * K.hash(e.id, 2, 1) - 0.3), z = sh.top * 0.6, a = -2.36 + 0.2; // drifts up the screen
        this.puff(sx, sy, 1, { a, c: '#2d262c', v: 34, r: 6, life: 1.4, grow: 1.4, drag: 0.4, z });
        if (f < 0.35) this.puff(sx, sy, 1, { a, c: ['#ffb14f', '#f0642e'], v: 34, r: 6, life: 0.5, grow: -0.6, drag: 0.4, z, glow: true });
      }
    }
    drawUnit(g, u, now) {
      const s = this.sim, air = u.def.air, held = u.heldT > s.time, z = air ? I.ALT + Math.sin(now * 2 + u.id) * 1.5 : held ? 17 + Math.sin(now * 16) * 2 : 0, X = I.x(u.dx, u.dy), Y = I.y(u.dx, u.dy, z), n = I.poses(u.type), mid = I.tall(u.type) * 0.55 * I.VZ, a = I.angle(u.dir), light = K.TEAMS[u.owner].light;
      const stride = u.moving && !u.def.siege, floats = !air && (u.type === 'trooper' || u.type === 'rigger' || u.type === 'medic');
      let pose = 0, bob = 0;
      if (u.def.siege) { const f = u.trans > 0 ? (u.transTo ? 1 - u.trans / 1.4 : u.trans / 1.4) : u.sieged ? 1 : 0; pose = Math.round(f * 3); } else if (!air && n > 3 && (s.time - (u.shotT ?? -9) < 0.28 || (!stride && s.time - (u.healT ?? -9) < 0.28))) pose = 3; else if (stride) pose = [1, 0, 2, 0][(now * 7 + u.id) % 4 | 0];
      if (floats) bob = 1 + Math.sin(now * 2.4 + u.id); else if (stride && !air) bob = Math.abs(Math.sin(now * 14 + u.id)) * 1.3;
      if (air && u.def.faction === 'vanguard') { // engines
        const l = u.r * (0.75 + Math.random() * 0.25) * (u.moving ? 1.2 : 0.7), bx = u.dx - Math.cos(u.dir) * u.r, by = u.dy - Math.sin(u.dir) * u.r; g.strokeStyle = light; g.globalAlpha = 0.7; g.lineCap = 'round'; g.lineWidth = 3;
        for (const o of [-1, 1]) { const ex = bx - Math.sin(u.dir) * o * 5, ey = by + Math.cos(u.dir) * o * 5; g.beginPath(); g.moveTo(I.x(ex, ey), I.y(ex, ey, z + 3)); g.lineTo(I.x(ex - Math.cos(u.dir) * l, ey - Math.sin(u.dir) * l), I.y(ex - Math.cos(u.dir) * l, ey - Math.sin(u.dir) * l, z + 3)); g.stroke(); } g.globalAlpha = 1;
      }
      if (u.slowT > 0) { g.strokeStyle = 'rgba(245,240,250,.75)'; g.lineWidth = 1.3; g.beginPath(); for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3, q = u.r + 6; g.moveTo(X, Y); g.lineTo(X + Math.cos(t) * q, Y + Math.sin(t) * q * 0.577); } for (const q of [0.5, 0.95]) { g.moveTo(X + (u.r + 6) * q, Y); g.ellipse(X, Y, (u.r + 6) * q, (u.r + 6) * q * 0.577, 0, 0, TAU); } g.stroke(); }
      if (u.auraAt && s.time - u.auraAt < 0.25 && Math.random() < 0.12) this.puff(u.dx, u.dy, 1, { c: u.shMax ? '#8fe3ff' : '#7ff0b8', v: 26, r: 1.8, life: 0.5, z: z + mid });
      if (u.stim > 0) { g.fillStyle = 'rgba(255,120,80,.35)'; g.beginPath(); g.ellipse(X, Y, u.r + 5, (u.r + 5) * 0.577, 0, 0, TAU); g.fill(); }
      if (stride && !air && !floats && u.r > 12 && Math.random() < 0.12) this.puff(u.dx - Math.cos(u.dir) * u.r, u.dy - Math.sin(u.dir) * u.r, 1, { c: '#cbb894', v: 10, r: 2.6, life: 0.5, grow: 1, z: 2 }); // dust from heavy feet
      if (!air) { const r = u.r + 3; g.fillStyle = g.strokeStyle = K.TEAMS[u.owner].main; g.lineWidth = 2; g.beginPath(); g.ellipse(X, Y, r, r * 0.577, 0, 0, TAU); g.globalAlpha = 0.24; g.fill(); g.globalAlpha = 0.85; g.stroke(); g.globalAlpha = 1; } // whose side it is on
      const top = u.def.turret && I.has(u.type + ':top'); // without a turning top of its own, the whole thing turns to aim
      I.draw(g, I.sheet(u.type, u.owner), u.def.turret && !top ? u.aim : u.dir, pose, X, Y - bob, K.SCALE * (1 + 0.06 * (u.meals || 0)));
      if (u.foulT > s.time && Math.random() < 0.16) this.puff(u.dx, u.dy, 1, { c: ['#93b52c', '#d9f06a'], v: 16, r: 2.2, life: 0.5, z: z + mid }); // coated in acid
      if (u.baitT > s.time && Math.random() < 0.12) this.puff(u.dx, u.dy, 1, { c: '#ff6a4a', v: 30, r: 2, life: 0.4, z: z + mid * 1.8 }); // goaded
      if (top) { const r = s.time - (u.shotT || -9) < 0.12 ? 3 : 0, b = I.angle(u.aim); I.draw(g, I.sheet(u.type + ':top', u.owner), u.aim, 0, X - Math.cos(b) * r, Y - bob - Math.sin(b) * r, K.SCALE); }
      if (u.sh > 0 && s.time - u.lastHit < 0.25) { g.globalAlpha = 1 - (s.time - u.lastHit) / 0.25; g.strokeStyle = '#bff0ff'; g.lineWidth = 2; g.beginPath(); g.ellipse(X, Y - mid, u.r + 4, (u.r + 4) * 0.8, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
      if (u.carry) { const cx = X + Math.cos(a) * 10, cy = Y - 7 + Math.sin(a) * 8; g.fillStyle = u.carry.k === 'ore' ? (u.carry.rich ? '#ffc93d' : '#5fe0d8') : '#d66cc6'; g.strokeStyle = '#1b1b20'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx - 4, cy); g.lineTo(cx, cy - 5); g.lineTo(cx + 4, cy); g.lineTo(cx, cy + 4); g.closePath(); g.fill(); g.stroke(); }
      if (u.cutting && s.time - u.cutting < 0.1 && Math.random() < 0.3) this.puff(u.dx + Math.cos(u.dir) * 14, u.dy + Math.sin(u.dir) * 14, 1, { c: ['#ffe2a0', '#fff'], v: 70, r: 1.2, life: 0.25, line: true, z: 7 });
      if (u.healT && s.time - u.healT < 0.1) { const t = s.get(u.healing); if (t) { const x = X + Math.cos(a) * 8, y = Y - mid + Math.sin(a) * 6, tx = I.x(t.x, t.y), ty = I.y(t.x, t.y, 9); g.strokeStyle = u.def.heal.shield ? 'rgba(143,227,255,.8)' : 'rgba(127,240,184,.75)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + tx) / 2 + Math.sin(now * 9) * 8, (y + ty) / 2, tx, ty); g.stroke(); } }
    }
    drawShots(g, vis, al) {
      for (const s of this.sim.shots) {
        if (vis && !vis[this.sim.cell(s.x, s.y)]) continue;
        const wx = s.px + (s.x - s.px) * al, wy = s.py + (s.y - s.py) * al, d = hyp(s.tx - s.x, s.ty - s.y) || 1, a = I.angle(Math.atan2(s.ty - s.y, s.tx - s.x)), dx = Math.cos(a), dy = Math.sin(a), big = s.w.fx === 'siege';
        const from = this.sim.get(s.src), to = this.sim.get(s.target); s.far = s.far || d; const f = Math.min(1, d / s.far), z0 = from && from.def.air ? I.ALT : GUN + (big ? 5 : 0), z1 = to && to.def.air ? I.ALT : 8;
        const z = z1 + (z0 - z1) * f, x = I.x(wx, wy), y = I.y(wx, wy, z);
        if (s.w.fx === 'spit' || s.w.fx === 'spore' || s.w.fx === 'bolt' || s.w.fx === 'web' || s.w.fx === 'nova') {
          const web = s.w.fx === 'web', nova = s.w.fx === 'nova', bolt = s.w.fx === 'bolt' || nova, r = nova ? 7 :  s.w.fx === 'spore' ? 6 : 3.2; let lift = 0;
          if (s.w.fx === 'spore') { lift = Math.sin(f * Math.PI) * 60; g.fillStyle = 'rgba(20,12,18,.35)'; g.beginPath(); g.ellipse(x, I.y(wx, wy), r, r * 0.6, 0, 0, TAU); g.fill(); }
          g.strokeStyle = bolt ? K.TEAMS[s.owner].light : web ? 'rgba(239,233,242,.6)' : 'rgba(183,226,60,.5)'; g.lineWidth = bolt ? 3 : r; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - dx * 12, y - dy * 12 - lift); g.lineTo(x, y - lift); g.stroke();
          this.blob(g, x, y - lift, r * (bolt ? 4 : 3), bolt ? K.TEAMS[s.owner].main : web ? '#cfc4da' : '#93b52c', 0.8, true); g.globalAlpha = 1; g.fillStyle = bolt || web ? '#fff' : '#d9f06a'; g.beginPath(); g.arc(x, y - lift, bolt && !nova ? 2.2 : r, 0, TAU); g.fill(); continue;
        }
        g.strokeStyle = 'rgba(255,190,110,.5)'; g.lineWidth = big ? 5 : 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - dx * 18, y - dy * 18); g.lineTo(x, y); g.stroke();
        this.blob(g, x, y, big ? 20 : 11, '#ff9a3a', 0.8, true); g.globalAlpha = 1; g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(x, y, big ? 4 : 2.6, 0, TAU); g.fill();
      }
    }
    drawMark(g, p) { const f = Math.min(1, p.t / p.l), r = 15 * (1 - f) + 3; g.globalAlpha = 1 - f; g.strokeStyle = p.c; g.lineWidth = 2.6; g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.beginPath(); g.moveTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); g.lineTo(p.x + Math.cos(a) * (r + 8), p.y + Math.sin(a) * (r + 8)); g.stroke(); } g.globalAlpha = 1; }
    drawFx(g, dt) {
      for (const p of this.parts) {
        p.t += dt; if (p.t >= p.l) continue;
        const f = p.t / p.l, d = Math.exp(-p.drag * dt); p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= d; p.vy *= d;
        g.globalAlpha = 1 - f;
        if (p.chip) { p.vy += p.fall * dt; g.globalAlpha = Math.min(1, (1 - f) * 2.5); g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.t * 9 + p.r * 40); g.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2); g.restore(); } else if (!p.line && p.r > 3) this.blob(g, p.x, p.y, p.r * 1.45 * (1 + p.grow * f), p.c, (1 - f) * (p.glow ? 0.9 : 0.55), p.glow); else if (p.line) { g.strokeStyle = p.c; g.lineWidth = p.r; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); g.stroke(); } else { g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, Math.max(0.2, p.r * (1 + p.grow * f)), 0, TAU); g.fill(); }
      }
      this.parts = this.parts.filter((p) => p.t < p.l);
      for (const p of this.fx) {
        p.t += dt; const f = Math.max(0, Math.min(1, p.t / p.l)); g.globalAlpha = 1 - f;
        if (p.k === 'trace') { g.lineCap = 'round'; if (p.glow) { g.globalCompositeOperation = 'lighter'; g.strokeStyle = p.glow; for (const [w, o] of [[4.4, 0.22], [2.2, 0.45]]) { g.lineWidth = p.w * w; g.globalAlpha = (1 - f) * o; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.tx, p.ty); g.stroke(); } g.globalCompositeOperation = 'source-over'; if (p.w > 2) { this.blob(g, p.tx, p.ty, p.w * 6, p.glow, 1 - f, true); this.blob(g, p.x, p.y, p.w * 3.4, p.glow, (1 - f) * 0.8, true); } g.globalAlpha = 1 - f; } g.strokeStyle = p.c; g.lineWidth = p.w; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.tx, p.ty); g.stroke(); }
        else if (p.k === 'bolt') { // jagged lightning
          const l = hyp(p.tx - p.x, p.ty - p.y) || 1, n = Math.max(3, l / 14 | 0), nx = -(p.ty - p.y) / l, ny = (p.tx - p.x) / l; g.strokeStyle = p.c; g.lineWidth = p.w; g.lineJoin = 'round'; g.beginPath(); g.moveTo(p.x, p.y);
          for (let i = 1; i < n; i++) { const o = (K.hash(i, p.s | 0, 3 + (p.t * 25 | 0)) - 0.5) * 18; g.lineTo(p.x + (p.tx - p.x) * i / n + nx * o, p.y + (p.ty - p.y) * i / n + ny * o); } g.lineTo(p.tx, p.ty); g.stroke();
        } else if (p.k === 'slash') { g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.strokeStyle = p.c; g.lineWidth = 2.6 * (1 - f) + 0.4; g.lineCap = 'round'; g.beginPath(); g.arc(-p.r * 0.6, 0, p.r, -1 + f, 0.2 + f * 0.9); g.stroke(); g.restore(); }
        else if (p.k === 'glow') this.blob(g, p.x, p.y, p.r * (0.7 + f * 0.5), p.c, (1 - f) * 0.85, true); else if (p.k === 'flash') { this.blob(g, p.x, p.y, p.r * 2, '#ffb14f', (1 - f) * 0.8, true); g.globalAlpha = 1 - f; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = '#fff0bf'; g.beginPath(); g.moveTo(0, -p.r * 0.3); g.lineTo(p.r, 0); g.lineTo(0, p.r * 0.3); g.closePath(); g.fill(); g.restore(); }
        else if (p.k === 'chain') { // links, with the hook at the far end
          g.globalAlpha = Math.min(1, (1 - f) * 2.5); g.lineCap = 'round'; for (const [w, c] of [[4.6, '#1d1a1c'], [2.8, '#aeb4bf']]) { g.strokeStyle = c; g.lineWidth = w; g.setLineDash([5, 4.5]); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.tx, p.ty); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(p.tx, p.ty, 5.5, 0.3, 4); g.stroke(); }
        }
        else if (p.k === 'ring' && p.t > 0) { const r = p.r * (0.4 + f * 1.1); g.strokeStyle = p.c || '#ffe2a0'; g.lineWidth = 3 * (1 - f); g.beginPath(); g.ellipse(I.x(p.x, p.y), I.y(p.x, p.y, p.z || 0), r, r * 0.577, 0, 0, TAU); g.stroke(); }
      }
      this.fx = this.fx.filter((p) => p.t < p.l); g.globalAlpha = 1;
    }
    drawFog(g, p, dt) {
      const d = this.fogI.data, A = this.fogA, k = Math.min(1, dt * 7);
      for (let i = 0; i < N * N; i++) { const want = p.vis[i] ? 0 : p.seen[i] ? 0.45 : 0.84; A[i] += (want - A[i]) * k; d[i * 4] = 20; d[i * 4 + 1] = 15; d[i * 4 + 2] = 24; d[i * 4 + 3] = A[i] * 255; }
      this.fogG.putImageData(this.fogI, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(this.fogC, 0, 0, W, W); g.imageSmoothingQuality = 'low';
    }
    // The minimap is the same diamond as the battlefield, so directions match.
    drawMini(g, w, h, view, pings) {
      const s = this.sim, me = view.me, vis = view.reveal ? null : s.players[me].vis, k = w / (2 * W * I.A);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.imageSmoothingEnabled = true; g.setTransform(I.A * k, I.KY * k, -I.A * k, I.KY * k, w / 2, 0); g.drawImage(this.mini, 0, 0, W, W); g.strokeStyle = '#2f9fb0'; g.lineWidth = 3 / k; g.strokeRect(0, 0, W, W);
      for (const r of s.res) { if (r.ext) continue; g.fillStyle = r.type === 'ore' ? (r.rich ? '#ffcf4a' : '#7ff0e6') : '#e07fd0'; g.fillRect(r.tx * T, r.ty * T, r.w * T, r.h * T); }
      if (vis) g.drawImage(this.fogC, 0, 0, W, W);
      const bl = (e) => { g.fillStyle = K.TEAMS[e.owner].mini; g.fillRect(e.tx * T, e.ty * T, e.w * T, e.h * T); };
      if (vis) for (const gh of s.players[me].ghosts.values()) bl(gh);
      for (const e of s.blds) if (!vis || s.ally(e.owner, me)) bl(e);
      g.setTransform(1, 0, 0, 1, w / 2, 0);
      for (const u of s.units) if (!u.inside && (!vis || s.canSee(me, u))) { const q = u.def.supply > 2 ? 5 : 4; g.fillStyle = K.TEAMS[u.owner].mini; g.fillRect(I.x(u.x, u.y) * k - q / 2, I.y(u.x, u.y) * k - q / 2, q, q); }
      for (const p of pings) { const f = (p.t % 1); g.strokeStyle = '#ffe9a8'; g.globalAlpha = 1 - f; g.lineWidth = 2; g.beginPath(); g.arc(I.x(p.x, p.y) * k, I.y(p.x, p.y) * k, 4 + f * 16, 0, TAU); g.stroke(); } g.globalAlpha = 1;
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(this.cam.x * k, this.cam.y * k, this.w / this.cam.z * k, (this.h - this.bottom) / this.cam.z * k);
    }
  };
})(globalThis.K);
