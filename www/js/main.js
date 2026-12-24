// Start-up, menus and the game loop.
(function (K) {
  const $ = (id) => document.getElementById(id);
  const store = { get(k, d) { try { return localStorage.getItem('rbb.' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('rbb.' + k, v); } catch { /* fine */ } } };
  const R = new K.Renderer($('view')), ui = new K.UI(R), FOES = { random: { name: 'Random' }, ...K.FACTIONS };
  const { steward, ...LEVELS } = K.LEVELS;
  const opt = { mode: store.get('mode', 'full'), map: store.get('map', 'ember'), level: store.get('level', 'easy'), race: store.get('race', 'vanguard'), foe: store.get('foe', 'random') };
  const best = () => ({ waves: +store.get('best.waves', 0), time: +store.get('best.time', 0) }), said = (b) => `${b.waves} wave${b.waves === 1 ? '' : 's'} in ${Math.floor(b.time / 60)}:${String(b.time % 60).padStart(2, '0')}`; // survival
  const done = () => +store.get('missions', 0); // missions are won in order
  opt.mission = Math.min(K.MISSIONS.length, done() + 1);
  if (!K.MODES[opt.mode]) opt.mode = 'full'; if (!K.MAPS[opt.map]) opt.map = 'ember'; if (!LEVELS[opt.level]) opt.level = 'easy'; if (!K.FACTIONS[opt.race]) opt.race = 'vanguard'; if (!FOES[opt.foe]) opt.foe = 'random';
  const any = () => { const l = Object.keys(K.FACTIONS); return l[Math.random() * l.length | 0]; };
  const screen = (s) => { document.body.dataset.screen = s; };
  const bar = (v) => { const n = Math.round(v * 100), x = 8.2 * n; if (n === bar.at) return; bar.at = n; $('loadb').setAttribute('aria-valuenow', n); // the lightning grows from 590 to 1410 in the picture, with sparks at its tip
    $('loadi').style.transform = `translateX(590px) scaleX(${x / 590}) translateX(-590px)`; $('loads').style.transform = `translateX(${x - 590}px)`; };
  const art = Promise.race([Promise.all(['forest', 'heroes', 'title', 'loadbar'].map((n) => { const i = new Image(); i.src = `art/${n}.webp`; return i.decode().catch(() => {}); })), new Promise((r) => setTimeout(r, 1500))]), OLD = {}; // OLD: this load was replaced by a newer one

  let last = performance.now();
  const game = K.game = {
    sim: null, ais: [], demo: true, paused: false, acc: 0, ui, R,
    players() { return [{ name: 'You', faction: opt.race }, { name: 'Enemy', faction: opt.foe === 'random' ? any() : opt.foe }]; },
    // Get a new match ready before showing any of it: make(rest) returns the match, rest(share) moves the bar and
    // lets the page breathe. show: with the loading screen, otherwise the old picture stays until all is ready.
    async load(show, make, then) {
      const id = this.job = (this.job || 0) + 1; this.busy = true; ui.active = false; if (show) { bar(0); screen('load'); }
      let t = performance.now(); const rest = async (v, now) => { bar(v); if (now || performance.now() - t > 25) { await new Promise((r) => setTimeout(r)); t = performance.now(); } if (this.job !== id) throw OLD; };
      try {
        if (show) { await art; await new Promise((r) => { setTimeout(r, 400); requestAnimationFrame(() => requestAnimationFrame(r)); }); }
        const s = await make(rest); await K.ISO.prepare(s.players.map((p) => p.faction), (v) => rest(0.12 + v * 0.4)); for (const v of K.groundWork(s.map)) await rest(0.52 + v * 0.4); this.sim = s; this.over = this.paused = false; this.acc = 0;
        R.load(s); await rest(0.94, true); then(s);
        this.show(0); await rest(1, true);
        if (show) await new Promise((r) => setTimeout(r, 220)); // let the bar reach the end
        if (this.job !== id) return; this.busy = false; last = performance.now(); screen(this.demo ? 'menu' : 'game'); if (!this.demo) { ui.active = true; if (document.hidden || this.asleep) this.pause(true); }
      } catch (e) { if (e !== OLD) throw e; }
    },
    // A computer-against-computer match plays behind the menu.
    attract(show) {
      return this.load(show, async (rest) => {
        const s = new K.Sim({ map: opt.map, seed: 1 + (Math.random() * 1e6 | 0), players: this.players() }), ais = [new K.AI(s, 0, 'hard'), new K.AI(s, 1, 'hard')], n = 30 * 75;
        for (let i = 0; i < n; i++) { s.step(); ais.forEach((a) => a.update()); s.events.length = 0; await rest(0.02 + 0.1 * i / n); }
        this.ais = ais; return s;
      }, (s) => { this.demo = true; ui.closeDrawer(); R.cam.z = 1; const b = s.players[0].start; this.look = { x: b.x, y: b.y }; this.action = null; });
    },
    start() {
      const m = opt.mode === 'campaign' ? K.MISSIONS[opt.mission - 1] : null, level = m ? m.level : opt.mode === 'survival' ? 'normal' : opt.level; // survival is the same for everyone, so that scores compare
      return this.load(true, async () => {
        const s = new K.Sim({ mode: m || opt.mode, map: m ? m.map : opt.map, seed: 1 + (Math.random() * 1e6 | 0), players: m ? [{ name: 'You', faction: m.race }, { name: 'Enemy', faction: m.foe }] : this.players() });
        this.ais = [s.mode.waves ? new K.Waves(s, level) : new K.AI(s, 1, level)]; if (s.mode.convoy) this.ais.push(new K.Convoy(s)); return s;
      }, (s) => { this.demo = false; $('goalp').hidden = !m; $('goalp').textContent = m ? m.brief : ''; R.cam.z = 1.15; R.resize(); ui.start(s); });
    },
    // Draw the match as it stands.
    show(dt) {
      if (this.demo) { R.center(this.look.x, this.look.y); R.draw({ me: 0, sel: new Set(), reveal: true, still: true }, this.acc / K.DT, dt); }
      else { if (ui.active) ui.frame(dt); R.draw(this.over ? { me: 0, sel: new Set(), reveal: true } : ui.view(), this.over || this.paused ? 1 : this.acc / K.DT, this.paused ? 0 : dt); }
    },
    pause(on) { if (this.busy || this.demo || this.over) return; this.paused = on; screen(on ? 'pause' : 'game'); ui.active = !on; ui.touch.clear(); },
    finish(winner) {
      const win = winner === 0, s = this.sim;
      this.over = true; ui.active = false; ui.ghost = null; ui.closeDrawer(); for (const id of ['place', 'why']) $(id).hidden = true; screen('over'); K.audio.play(win ? 'win' : 'lose');
      const [a, b] = this.sim.players.map((p) => p.stats), t = this.sim.time, [you, foe] = this.sim.players.map((p) => p.f.name);
      $('overt').textContent = win ? 'Victory' : 'Defeat';
      $('over').classList.toggle('won', win); $('over').classList.toggle('lost', !win && !(s.wave && !s.mode.id)); // the colour of the ribbon
      let why = '';
      $('again').textContent = 'Play again';
      const m = s.mode;
      if (m.id) {
        $('overt').textContent = win ? 'Mission complete' : 'Mission failed';
        why = win ? (m.id === K.MISSIONS.length ? 'You have finished the campaign. ' : '') : { core: 'You lost your last main building. ', all: 'You lost every building. ', time: 'Time ran out. ', trucks: 'Too many wagons got away. ' }[s.how] || '';
        if (win && m.id > done()) store.set('missions', m.id);
        const more = win && m.id < K.MISSIONS.length; $('again').textContent = more ? 'Next mission' : win ? 'Play again' : 'Try again'; if (more) opt.mission = m.id + 1; missions();
      } else if (s.wave) {
        const n = s.wave.beaten, was = best(), top = n > was.waves || (n === was.waves && t > was.time); if (top) { store.set('best.waves', n); store.set('best.time', Math.floor(t)); }
        $('overt').textContent = `${n} wave${n === 1 ? '' : 's'} beaten`; why = top ? (was.time ? `New best, up from ${said(was)}. ` : 'Your first score to beat. ') : `Your best is ${said(was)}. `; tell();
      }
      $('overs').textContent = `${why}${you} against ${foe}, ${m.id ? m.name : s.wave ? K.MAPS[opt.map].name : LEVELS[opt.level].name}, ${Math.floor(t / 60)} min ${Math.floor(t % 60)} s`;
      $('stats').innerHTML = '<tr><td></td><th>You</th><th>Enemy</th></tr>' + [['Gems gathered', 'ore'], ['Units trained', 'made'], ['Units destroyed', 'killed'], ['Buildings destroyed', 'razed']].filter(([, k]) => !s.wave || k === 'killed').map(([n, k]) => `<tr><th>${n}</th><td>${Math.round(a[k]).toLocaleString()}</td><td>${Math.round(b[k]).toLocaleString()}</td></tr>`).join('');
    },
  };
  // Called by the Android app.
  K.back = () => { if (game.busy && !game.demo) return true; if (game.demo) return false; if (game.over) game.attract(true); else if (ui.ghost) ui.ghost = null; else if (ui.drawer) ui.closeDrawer(); else game.pause(!game.paused); return true; };
  K.sleep = () => { game.asleep = true; game.pause(true); K.audio.sleep(true); }; K.wake = () => { game.asleep = false; K.audio.sleep(false); };
  document.addEventListener('visibilitychange', () => (document.hidden ? K.sleep() : K.wake()));

  function events() {
    const s = game.sim, vis = game.demo ? null : s.players[0].vis, c = R.toWorld(R.w / 2, R.h / 2), span = R.w / R.cam.z;
    for (const e of s.events) {
      const seen = e.e !== 'msg' && R.event(e, vis);
      if (game.demo) { if (e.e === 'shot') game.action = { x: e.x, y: e.y, t: s.time }; continue; }
      ui.event(e);
      if (seen) {
        const d = Math.hypot(e.x - c.x, e.y - c.y), v = Math.max(0, 1 - d / (span * 0.9)) * 0.7, pan = K.ISO.x(e.x - c.x, e.y - c.y) / span;
        if (e.e === 'shot') K.audio.play(e.fx, v, pan); else if (e.e === 'hit' && (e.fx === 'siege' || e.fx === 'nova')) K.audio.play('boom', v, pan);
        else if (e.e === 'die') K.audio.play(e.bld && !e.living ? 'collapse' : e.bio || e.living ? 'squish' : 'boom', v, pan); else if (e.e === 'blink' || e.e === 'anchor') K.audio.play(e.e, v, pan);
      }
      if (e.e === 'over') game.finish(e.winner);
    }
    s.events.length = 0;
  }
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!game.busy && !document.hidden) {
      if (!game.paused && !game.over) { game.acc += dt; while (game.acc >= K.DT) { game.acc -= K.DT; game.sim.step(); for (const a of game.ais) a.update(); if (!game.demo) ui.tick(); events(); if (game.over) break; } }
      if (game.demo) {
        const a = game.action && game.sim.time - game.action.t < 6 ? game.action : null; if (a) { game.look.x += (a.x - game.look.x) * dt * 0.35; game.look.y += (a.y - game.look.y) * dt * 0.35; }
        if (game.sim.winner !== null) game.attract();
      }
      if (!game.busy) game.show(dt);
    }
    requestAnimationFrame(frame);
  }

  // ---- menus ----
  const tell = () => { document.body.dataset.mode = opt.mode; $('moden').textContent = K.MODES[opt.mode].note + (opt.mode === 'survival' && best().time ? ` Best: ${said(best())}.` : ''); $('racen').textContent = K.FACTIONS[opt.race].note; $('leveln').textContent = LEVELS[opt.level].note; $('mapn').textContent = K.MAPS[opt.map].note; };
  const face = (k) => `<span class="face">${k === 'random' ? '?' : `<img src="art/${{ vanguard: 'robots', mycel: 'treants', lumen: 'golems' }[k]}.png" alt="">`}</span>`; // race portraits
  const choices = (id, src, key, pic) => {
    $(id).innerHTML = Object.entries(src).map(([k, v]) => `<label><input type="radio" name="${key}" value="${k}" ${opt[key] === k ? 'checked' : ''}>${pic ? pic(k) : ''}<b>${v.name}</b></label>`).join('');
    $(id).addEventListener('change', (e) => { opt[key] = e.target.value; store.set(key, e.target.value); tell(); if (key === 'map') setTimeout(() => game.attract(), 60); });
  };
  const missions = () => {
    const n = done(), l = K.MISSIONS;
    $('missions').innerHTML = l.map((m) => `<label><input type="radio" name="mission" value="${m.id}" ${m.id === opt.mission ? 'checked' : ''} ${m.id > n + 1 ? 'disabled' : ''}><i>${m.id <= n ? '✓' : m.id}</i><b>${m.name}</b></label>`).join('');
    const m = l[opt.mission - 1]; $('campn').textContent = `${n} of ${l.length} done`; $('mname').textContent = `${m.id}. ${m.name}`; $('mwho').textContent = `${K.FACTIONS[m.race].name} against ${K.FACTIONS[m.foe].name} on ${K.MAPS[m.map].name}`; $('mbrief').textContent = m.brief;
  };
  $('missions').addEventListener('change', (e) => { opt.mission = +e.target.value; missions(); }); missions();
  // Small previews: rock, gems and where both sides start.
  const preview = (id) => {
    const m = K.makeMap(id), c = K.canvas(K.N, K.N), g = c.getContext('2d'), d = m.def, put = (r, col, e = 0) => { g.fillStyle = col; g.fillRect(r.tx - e, r.ty - e, r.w + 2 * e, r.h + 2 * e); };
    g.fillStyle = `rgb(${d.ground[1]})`; g.fillRect(0, 0, K.N, K.N); g.fillStyle = `rgb(${d.rock})`; for (let i = 0; i < K.N * K.N; i++) if (m.wall[i]) g.fillRect(i % K.N, (i / K.N) | 0, 1, 1);
    for (const b of m.bases) { for (const r of b.ore) put(r, b.rich ? '#ffcf4a' : '#36c4bd', 0.5); if (b.main) put(b, K.TEAMS[b.side].main, 2); }
    return c;
  };
  choices('modes', K.MODES, 'mode'); choices('races', K.FACTIONS, 'race', face); choices('foes', FOES, 'foe', face); choices('levels', LEVELS, 'level'); choices('maps', K.MAPS, 'map'); tell();
  for (const i of $('maps').querySelectorAll('input')) i.after(preview(i.value));
  for (const id of ['play', 'again']) $(id).addEventListener('click', () => { K.audio.unlock(); game.start(); });
  for (const b of document.querySelectorAll('.tomenu')) b.addEventListener('click', () => game.attract(true));
  $('menub').addEventListener('click', () => game.pause(true)); $('resume').addEventListener('click', () => game.pause(false));
  $('vol').value = K.audio.volume; $('vol').addEventListener('input', (e) => { K.audio.volume = +e.target.value; });
  window.addEventListener('resize', () => { R.resize(); if (R.sim) R.clamp(); if (game.busy && R.sim && game.sim) try { game.show(0); } catch { /* between two matches */ } });
  game.attract(true); requestAnimationFrame((t) => { last = t; frame(t); });
})(globalThis.K);
