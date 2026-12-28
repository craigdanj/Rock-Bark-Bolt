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
  const MODES = { ...K.MODES, wifi: { name: 'Wi\u2011Fi', note: 'Two to four players on the same Wi\u2011Fi, each on their own phone.' } }, SOLO = Object.fromEntries(Object.entries(K.MAPS).filter(([, m]) => !m.corners)); if (!MODES[opt.mode]) opt.mode = 'full'; if (!K.MAPS[opt.map] || K.MAPS[opt.map].corners) opt.map = 'ember'; if (!LEVELS[opt.level]) opt.level = 'easy'; if (!K.FACTIONS[opt.race]) opt.race = 'vanguard'; if (!FOES[opt.foe]) opt.foe = 'random';
  const any = () => { const l = Object.keys(K.FACTIONS); return l[Math.random() * l.length | 0]; };
  const screen = (s) => { document.body.dataset.screen = s; K.audio.music(s === 'load' || s === 'menu'); };
  const bar = (v) => { const n = Math.round(v * 100), x = 8.2 * n; if (n === bar.at) return; bar.at = n; $('loadb').setAttribute('aria-valuenow', n); // the lightning grows from 590 to 1410 in the picture, with sparks at its tip
    $('loadi').style.transform = `translateX(590px) scaleX(${x / 590}) translateX(-590px)`; $('loads').style.transform = `translateX(${x - 590}px)`; };
  const HUD = 'pause bar wave wave-gear map squad badge all key key-on status tip alert alert-sign warn info crest herald no yes build cancel drawer card panel panel-end paused victory victory-blank defeat defeat-blank waves-blank gold dark slot knob gem drop crew clock gears close sound i-warn i-info i-wave i-move i-retreat i-split i-join i-weapons i-plating i-overdrive i-rally i-cancel i-ore i-gas i-repair s-ore s-made s-killed s-razed'.split(' '); // loaded early, so that no button appears late
  const art = Promise.race([Promise.all(['forest', 'heroes', 'title', 'loadbar', ...'back logo wood plaque paper card-robots card-treants card-golems card-orcs card-random card-robots-red ring-blue ring-red mode-on mode play easy-on easy fair merciless map-on map tab-on tab tick'.split(' ').map((n) => 'menu/' + n), ...HUD.map((n) => 'hud/' + n)].map((n) => { const i = new Image(); i.src = `art/${n}.webp`; return i.decode().catch(() => {}); })), new Promise((r) => setTimeout(r, 1500))]), OLD = {}; // OLD: this load was replaced by a newer one

  let last = performance.now();
  const game = K.game = {
    sim: null, table: null, room: null, me: 0, demo: true, // table: the match and its players. room: the others, over Wi-Fi. me: which player this phone is
    paused: false, acc: 0, ui, R,
    players() { return [{ name: 'You', faction: opt.race }, { name: 'Enemy', faction: opt.foe === 'random' ? any() : opt.foe }]; },
    // Get a new match ready before showing any of it: make(rest) returns the match, rest(share) moves the bar and
    // lets the page breathe. show: with the loading screen, otherwise the old picture stays until all is ready.
    async load(show, make, then) {
      const id = this.job = (this.job || 0) + 1; this.busy = true; ui.active = false; if (show) { bar(0); screen('load'); }
      let t = performance.now(); const rest = async (v, now) => { bar(v); if (now || performance.now() - t > 25) { await new Promise((r) => setTimeout(r)); t = performance.now(); } if (this.job !== id) throw OLD; };
      try {
        if (show) { await art; await new Promise((r) => { setTimeout(r, 400); requestAnimationFrame(() => requestAnimationFrame(r)); }); }
        const s = await make(rest); await K.ISO.prepare((s ? s.players : this.players()).map((p) => p.faction), (v) => rest(s ? 0.12 + v * 0.4 : v)); if (s) await K.ISO.prepareLand(s.map.art); if (s) for (const v of K.groundWork(s.map)) await rest(0.52 + v * 0.4); this.sim = s; this.over = this.paused = this.sheet = false; this.acc = 0;
        if (s) { R.load(s); await rest(0.94, true); } then(s);
        if (s) this.show(0); await rest(1, true);
        if (show) await new Promise((r) => setTimeout(r, 220)); // let the bar reach the end
        if (this.job !== id) return; this.busy = false; last = performance.now(); screen(this.demo ? 'menu' : 'game'); if (!this.demo) { ui.active = true; if (!this.room && (document.hidden || this.asleep)) this.pause(true); }
      } catch (e) { if (e !== OLD) throw e; }
    },
    // The selection screen. The chosen races' pictures load now, so that a match starts sooner.
    menu() { return this.load(true, () => null, () => { this.demo = true; this.table = null; ui.closeDrawer(); if (opt.mode === 'wifi') lobby.look(); }); },
    start() {
      const m = opt.mode === 'campaign' ? K.MISSIONS[opt.mission - 1] : null, level = m ? m.level : opt.mode === 'survival' ? 'normal' : opt.level; // survival is the same for everyone, so that scores compare
      return this.load(true, async () => {
        const [you, foe] = m ? [{ name: 'You', faction: m.race }, { name: 'Enemy', faction: m.foe }] : this.players(); this.room = null; this.me = 0;
        this.table = new K.Table({ mission: m ? m.id : 0, mode: opt.mode, map: m ? m.map : opt.map, seed: 1 + (Math.random() * 1e6 | 0), players: [{ ...you, human: true }, { ...foe, level }] }); return this.table.sim;
      }, (s) => { this.demo = false; $('goalp').hidden = !m; $('goalp').textContent = m ? m.brief : ''; R.cam.z = 1.15; R.resize(); ui.start(s); });
    },
    // A match with others over Wi-Fi. All phones get the same setup, and start once every one of them has loaded.
    startRoom(room, setup, me) {
      return this.load(true, async () => { this.room = room; this.me = me; this.table = new K.Table(setup); return this.table.sim; }, (s) => { this.demo = false; $('goalp').hidden = false; $('goalp').textContent = 'The match carries on while this is open.'; R.cam.z = 1.15; R.resize(); ui.start(s, me); room.ready(); });
    },
    // An order from the player on this phone.
    send(c) { if (!this.table || this.over) return; if (this.room) this.room.order(c); else this.table.cmd(0, c); },
    // The room is gone. A match that has ended can still be looked at.
    lost(why) { if (!this.room) return; const over = this.over; this.room = null; if (!over || this.busy) this.menu(); else $('again').textContent = 'Main menu'; },
    quit() { if (this.room || lobby.room) lobby.leave(); this.room = null; this.menu(); },
    // Draw the match as it stands.
    show(dt) {
      if (ui.active) ui.frame(dt); document.body.classList.toggle('net', !!this.room); R.draw(this.over ? { me: this.me, sel: new Set(), reveal: true } : ui.view(), this.over || this.paused ? 1 : this.acc / K.DT, this.paused ? 0 : dt);
    },
    pause(on) { if (this.busy || this.demo || this.over) return; this.paused = on && !this.room; this.sheet = on; // over Wi-Fi the match can't stop
      screen(on ? 'pause' : 'game'); ui.active = !on; ui.touch.clear(); },
    finish(winner) {
      const s = this.sim, me = this.me, win = winner >= 0 && s.ally(winner, me), net = !!this.room; if (net) this.room.over();
      this.over = true; ui.active = false; ui.ghost = null; ui.closeDrawer(); for (const id of ['place', 'why']) $(id).hidden = true; screen('over'); K.audio.play(win ? 'win' : 'lose');
      const t = this.sim.time, [you, foe] = this.sim.players.map((p) => p.f.name); $('wait').hidden = true;
      $('overt').textContent = win ? 'Victory' : 'Defeat'; $('overt').dataset.b = win ? 'victory' : 'defeat'; // which banner
     
      let why = '';
      $('again').textContent = net ? 'Back to room' : 'Play again';
      const m = s.mode;
      if (m.id) {
        $('overt').textContent = win ? 'Mission complete' : 'Mission failed'; $('overt').dataset.b += '-blank';
        why = win ? (m.id === K.MISSIONS.length ? 'You have finished the campaign. ' : '') : { core: 'You lost your last main building. ', all: 'You lost every building. ', time: 'Time ran out. ', trucks: 'Too many wagons got away. ' }[s.how] || '';
        if (win && m.id > done()) store.set('missions', m.id);
        const more = win && m.id < K.MISSIONS.length; $('again').textContent = more ? 'Next mission' : win ? 'Play again' : 'Try again'; if (more) opt.mission = m.id + 1; missions();
      } else if (s.wave) {
        const n = s.wave.beaten, was = best(), top = !net && (n > was.waves || (n === was.waves && t > was.time)); if (top) { store.set('best.waves', n); store.set('best.time', Math.floor(t)); }
        $('overt').textContent = `${n} wave${n === 1 ? '' : 's'} beaten`; $('overt').dataset.b = 'waves'; why = net ? '' : top ? (was.time ? `New best, up from ${said(was)}. ` : 'Your first score to beat. ') : `Your best is ${said(was)}. `; tell();
      }
      const min = `${Math.floor(t / 60)} min ${Math.floor(t % 60)} s`, l = net ? s.players.filter((p) => p.id !== s.wild) : s.players; if (net && !s.wave && winner >= 0) why = `${s.players.filter((p) => s.ally(p.id, winner)).map((p) => p.name).join(' and ')} won. `;
      $('overs').textContent = net ? `${why}${K.MAPS[s.map.id].name}, ${min}` : `${why}${you} against ${foe}, ${m.id ? m.name : s.wave ? K.MAPS[opt.map].name : LEVELS[opt.level].name}, ${Math.floor(t / 60)} min ${Math.floor(t % 60)} s`;
      $('stats').innerHTML = `<tr><td></td>${l.map((p) => `<th ${net ? `style="color:${K.TEAMS[p.id].light || K.TEAMS[p.id].main}"` : ''}>${net ? `${p.name}${p.id === me ? '<br>(you)' : ''}` : p.id ? 'Enemy' : 'You'}</th>`).join('')}</tr>` + [['Gems gathered', 'ore'], ['Units trained', 'made'], ['Units destroyed', 'killed'], ['Buildings destroyed', 'razed']].filter(([, k]) => !s.wave || k === 'killed').map(([n, k]) => `<tr><th><img src="art/hud/s-${k}.webp" alt="">${n}</th>${l.map((p) => `<td>${Math.round(p.stats[k]).toLocaleString()}</td>`).join('')}</tr>`).join('');
    },
  };
  // Called by the Android app.
  K.back = () => { if (game.busy && !game.demo) return true; if (game.demo) return false; if (game.over) game.menu(); else if (ui.ghost) ui.ghost = null; else if (ui.drawer) ui.closeDrawer(); else game.pause(!game.sheet); return true; };
  K.sleep = () => { game.asleep = true; if (!game.room) game.pause(true); K.audio.sleep(true); }; K.wake = () => { game.asleep = false; K.audio.sleep(false); };
  document.addEventListener('visibilitychange', () => (document.hidden ? K.sleep() : K.wake()));

  function events() {
    const s = game.sim, vis = s.players[game.me].vis, c = R.toWorld(R.w / 2, R.h / 2), span = R.w / R.cam.z;
    for (const e of s.events) {
      const seen = e.e !== 'msg' && R.event(e, vis);
      ui.event(e);
      if (seen) {
        const d = Math.hypot(e.x - c.x, e.y - c.y), v = Math.max(0, 1 - d / (span * 0.9)) * 0.7, pan = K.ISO.x(e.x - c.x, e.y - c.y) / span;
        if (e.e === 'shot') K.audio.play(e.fx, v, pan); else if (e.e === 'hit' && (e.fx === 'siege' || e.fx === 'nova')) K.audio.play('boom', v, pan);
        else if (e.e === 'die') K.audio.play(e.bld && !e.living ? 'collapse' : e.bio || e.living ? 'squish' : 'boom', v, pan); else if (e.e === 'blink' || e.e === 'anchor' || e.e === 'jeer') K.audio.play(e.e, v, pan);
      }
      if (e.e === 'over') game.finish(e.winner);
    }
    s.events.length = 0;
  }
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!game.busy && !game.demo && !document.hidden) {
      if (!game.paused && !game.over) {
        const net = game.room; game.acc += dt * (net ? net.pace() : 1);
        while (game.acc >= K.DT) { if (net && !net.before(game.table)) { game.acc = K.DT; break; } game.acc -= K.DT; game.table.step(); ui.tick(); events(); if (game.over || game.busy) break; }
        if (net && !game.over && !game.busy) { const w = net.waiting(dt); $('wait').hidden = !w; if (w) { $('waitn').textContent = `Waiting for ${w.who}`; $('waitb').hidden = !w.drop; } } else $('wait').hidden = true;
      }
      if (!game.busy) game.show(dt);
    }
    requestAnimationFrame(frame);
  }

  // ---- menus ----
  const tell = () => { document.body.dataset.mode = opt.mode; $('moden').textContent = MODES[opt.mode].note; lobby.show(opt.mode === 'wifi'); if (opt.mode !== 'wifi') { $('play').textContent = 'Play'; $('play').classList.remove('off'); } $('bestn').hidden = opt.mode !== 'survival' || !best().time; $('bestn').textContent = `Your best: ${said(best())}`; $('racen').textContent = K.FACTIONS[opt.race].note; $('leveln').textContent = LEVELS[opt.level].note; $('mapn').textContent = K.MAPS[opt.map].note; };
  const choices = (id, src, key, pic) => {
    $(id).innerHTML = Object.entries(src).map(([k, v]) => `<label><input type="radio" name="${key}" value="${k}" ${opt[key] === k ? 'checked' : ''}>${pic ? pic(k) : ''}<b>${v.name}</b></label>`).join('');
    $(id).addEventListener('change', (e) => { opt[key] = e.target.value; store.set(key, e.target.value); tell(); });
  };
  const missions = () => {
    const n = done(), l = K.MISSIONS;
    $('missions').innerHTML = l.map((m) => `<label><input type="radio" name="mission" value="${m.id}" ${m.id === opt.mission ? 'checked' : ''} ${m.id > n + 1 ? 'disabled' : ''}><i>${m.id <= n ? '✓' : m.id}</i><b>${m.name}</b></label>`).join('');
    const m = l[opt.mission - 1]; $('campn').textContent = `${n} of ${l.length} done`; $('mname').textContent = `${m.id}. ${m.name}`; $('mwho').textContent = `${K.FACTIONS[m.race].name} against ${K.FACTIONS[m.foe].name} on ${K.MAPS[m.map].name}`; $('mbrief').textContent = m.brief;
  };
  $('missions').addEventListener('change', (e) => { opt.mission = +e.target.value; missions(); }); missions();
  const thumb = (k) => `<img src="art/menu/thumb-${k}.webp" alt="">`;
  const lobby = game.lobby = new K.Lobby(game, store); choices('modes', MODES, 'mode'); choices('races', K.FACTIONS, 'race'); choices('foes', FOES, 'foe'); choices('levels', LEVELS, 'level'); choices('maps', SOLO, 'map', thumb); tell();
  for (const id of ['play', 'again']) $(id).addEventListener('click', () => { K.audio.unlock(); if (opt.mode !== 'wifi') game.start(); else if (id === 'play') lobby.play(); else game.menu(); });
  for (const b of document.querySelectorAll('.tomenu')) b.addEventListener('click', () => game.quit()); $('waitb').addEventListener('click', () => game.room?.goOn());
  for (const e of ['pointerup', 'keydown']) window.addEventListener(e, () => K.audio.unlock()); // browsers allow sound only after a tap; the Android app does not wait
  $('menub').addEventListener('click', () => game.pause(true)); $('resume').addEventListener('click', () => game.pause(false));
  const vol = () => $('vol').style.setProperty('--v', $('vol').value); $('vol').value = K.audio.volume; vol(); $('vol').addEventListener('input', (e) => { K.audio.volume = +e.target.value; vol(); });
  window.addEventListener('resize', () => { R.resize(); if (R.sim) R.clamp(); if (game.busy && R.sim && game.sim) try { game.show(0); } catch { /* between two matches */ } });
  game.menu(); requestAnimationFrame((t) => { last = t; frame(t); });
})(globalThis.K);
