// Playing together over Wi-Fi. One phone hosts a room and the others join it. During a match every phone works the whole
// match out for itself: people's orders go to the host, which hands them out again in numbered turns, so all phones
// apply the same orders in the same tick. A link carries the messages: the Android app's, or one between browser tabs.
// Dropping or stopping a link still delivers what was sent before.
(function (K) {
  const TURN = 3, LAG = 30, LONG = 12, MOST = 4; // ticks a turn; turns a phone may fall behind; seconds before someone can be left behind; players
  const LEVELS = ['easy', 'normal', 'hard'], own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  const name = (n) => String(n ?? '').replace(/[^\p{L}\p{N} '.-]/gu, '').trim().slice(0, 12) || 'Player';

  K.Room = class {
    // on: { room(), go(setup, me), gone(why) }
    constructor(link, me, on) {
      this.link = link; this.on = on; this.me = { name: name(me.name), race: me.race }; this.hosting = false; this.seats = []; this.you = -1; this.mode = 'full'; this.map = 'ember'; this.playing = false;
      link.on = { open: (id) => this.opened(id), close: (id, why) => this.closed(id, why), data: (id, t) => this.data(id, t) };
    }
    host() { this.hosting = true; this.guests = new Map(); this.seats = [{ from: 0, name: this.me.name, race: this.me.race, team: 0 }]; this.you = 0; this.link.host(this.me.name); this.changed(); }
    join(at) { this.link.join(at); }
    // Leave, or close the room.
    leave() { this.dead = true; this.link.on = {}; this.link.stop(); }
    fail(why) { if (this.dead) return; this.leave(); this.on.gone(why); }
    send(to, m) { this.link.send(to, JSON.stringify(m)); }
    all(m) { const t = JSON.stringify(m); for (const id of this.guests.keys()) this.link.send(id, t); }

    // ---- in the room ----
    opened(id) { if (this.hosting) this.guests.set(id, { at: 0, ok: false }); else this.send(id, { t: 'hi', v: K.rulesPrint(), name: this.me.name, race: this.me.race }); }
    closed(id, why) {
      if (!this.hosting) { this.fail(why || 'The host has left'); return; }
      const g = this.guests.get(id); this.guests.delete(id); if (!g || !g.ok) return;
      if (this.playing) { this.orders.push([g.pid, { c: 'leave' }]); this.stale = true; }
      this.seats = this.seats.filter((s) => s.from !== id); this.changed();
    }
    drop(id) { this.link.drop(id); this.closed(id); }
    data(id, text) {
      let m; try { m = JSON.parse(text); } catch { return; } if (!m || typeof m !== 'object') return;
      if (this.hosting) this.heard(id, m); else this.told(m);
    }
    heard(id, m) {
      const g = this.guests.get(id); if (!g) return;
      if (m.t === 'hi' && !g.ok) {
        const no = m.v !== K.rulesPrint() ? `${this.me.name} has a different version of the game. Install the same version on both phones` : this.playing ? 'That match has already started' : this.seats.length >= MOST ? 'That room is full' : '';
        if (no) { this.send(id, { t: 'no', why: no }); this.guests.delete(id); this.link.drop(id); return; }
        g.ok = true; let n = name(m.name); for (let i = 2; this.seats.some((s) => s.name === n); i++) n = name(m.name).slice(0, 10) + ' ' + i; // no two alike
        this.seats.push({ from: id, name: n, race: own(K.FACTIONS, m.race) ? m.race : 'vanguard', team: this.freeTeam() }); this.changed(); return;
      }
      if (!g.ok) return; const s = this.seats.find((q) => q.from === id);
      if (m.t === 'race' && s && !this.playing && own(K.FACTIONS, m.race)) { s.race = m.race; this.changed(); }
      if (!this.playing || g.pid === undefined || m.k !== this.match) return;
      if (m.t === 'cmd') { const c = K.cleanOrder(m.c); if (c && this.orders.length < 200) this.orders.push([g.pid, c]); }
      if (m.t === 'ready') g.ready = true;
      if (m.t === 'at' && Number.isInteger(m.n) && m.n <= this.turn) { g.at = Math.max(g.at, m.n); g.away = !!m.away; if (m.h !== undefined && this.prints.has(m.n) && this.prints.get(m.n) !== m.h) { this.all({ t: 'split' }); this.fail(SPLIT); } }
    }
    told(m) {
      if (m.t === 'no') { this.fail(String(m.why).slice(0, 120)); return; }
      if (m.t === 'split') { this.fail(SPLIT); return; }
      if (m.t === 'room' && Array.isArray(m.seats) && m.seats.length <= MOST) {
        this.seats = m.seats.map((s) => ({ name: name(s.name), race: own(K.FACTIONS, s.race) ? s.race : 'vanguard', team: s.team & 3, level: LEVELS.includes(s.level) ? s.level : undefined })); this.you = m.you | 0;
        if (own(K.MAPS, m.map)) this.map = m.map; if (m.mode === 'full' || m.mode === 'survival') this.mode = m.mode; this.on.room();
      }
      if (m.t === 'go' && goodSetup(m.setup) && m.setup.players[m.you]?.human) { this.begin(m.k, m.you); this.turns = []; this.on.go(m.setup, m.you); }
      if (m.t === 'turn' && this.playing && m.k === this.match && m.n === this.next && Array.isArray(m.c)) { this.next++; this.turns.push(m.c); }
      if (m.t === 'wait' && this.playing) this.waits = String(m.who || '').slice(0, 60);
    }
    freeTeam() { for (let t = 0; t < MOST; t++) if (!this.seats.some((s) => s.team === t)) return t; return 0; }
    // Tell everyone how the room stands. Three or more need a map with a corner for each, and so does survival.
    changed() {
      if (!this.hosting || this.dead) return; if (this.wide() && !K.MAPS[this.map].corners) this.map = 'meadow';
      const seats = this.seats.map((s) => ({ name: s.name, race: s.race, team: s.team, level: s.level })); for (const [id, g] of this.guests) if (g.ok) this.send(id, { t: 'room', seats, map: this.map, mode: this.mode, you: this.seats.findIndex((s) => s.from === id) });
      this.link.announce({ name: this.me.name, n: this.seats.length, open: !this.playing && this.seats.length < MOST }); this.on.room();
    }
    wide() { return this.seats.length > 2 || this.mode === 'survival'; }
    setRace(i, race) { const s = this.seats[i]; if (this.hosting && s && (i === 0 || s.level)) { s.race = race; this.changed(); } else if (!this.hosting && i === this.you) this.send(0, { t: 'race', race }); if (i === this.you) this.me.race = race; }
    setTeam(i, team) { if (this.hosting && this.seats[i]) { this.seats[i].team = team & 3; this.changed(); } }
    setLevel(i, level) { if (this.hosting && this.seats[i]?.level) { this.seats[i].level = level; this.changed(); } }
    setMap(map) { if (this.hosting) { this.map = map; this.changed(); } }
    setMode(mode) { if (!this.hosting) return; this.mode = mode; if (mode === 'survival') this.seats = this.seats.filter((s) => !s.level); this.changed(); } // everyone defends together
    addComputer() { if (!this.hosting || this.seats.length >= MOST) return; const F = Object.keys(K.FACTIONS); this.seats.push({ from: -1, name: 'Computer', race: F[Math.random() * F.length | 0], team: this.freeTeam(), level: 'normal' }); this.name(); this.changed(); }
    name() { let i = 0; const l = this.seats.filter((s) => s.level); for (const s of l) s.name = l.length > 1 ? 'Computer ' + ++i : 'Computer'; }
    remove(i) { const s = this.seats[i]; if (!this.hosting || !i || !s) return; if (s.level) { this.seats.splice(i, 1); this.name(); this.changed(); } else { this.send(s.from, { t: 'no', why: 'The host closed your place' }); this.drop(s.from); } }
    // Why the match can't start yet, if anything.
    blocked() { return this.mode === 'survival' ? (this.seats.length < 2 ? 'Waiting for someone to join' : '') : this.seats.length < 2 ? 'Waiting for someone to join, or add a computer' : new Set(this.seats.map((s) => s.team)).size < 2 ? 'Everyone is on one team. Move someone, or play Survival' : ''; }

    // ---- the match ----
    begin(k, me) { this.match = k; this.playing = true; this.turn = 0; this.next = 0; this.pid = me; this.waits = ''; this.stuck = 0; this.still = false; this.loaded = false; }
    start() {
      if (!this.hosting || this.playing || this.blocked()) return; const F = Object.keys(K.FACTIONS), R = (n) => Math.random() * n | 0, wild = this.mode === 'survival';
      const players = this.seats.map((s) => ({ name: s.name, faction: s.race, team: wild ? 0 : s.team, human: !s.level, level: s.level })), corners = K.MAPS[this.map].corners;
      // Allies start next to each other, and two rivals start in opposite corners.
      const order = players.map((_, i) => i).sort((a, b) => players[a].team - players[b].team || a - b), turn = R(4); order.forEach((p, i) => { players[p].seat = corners ? ((order.length === 2 && !wild ? i * 2 : i) + turn) % 4 : (i + turn) % 2; });
      if (wild) players.push({ name: 'Attackers', faction: F[R(F.length)], team: 1, seat: 9, human: false, level: 'normal' });
      const setup = { mode: this.mode, map: this.map, seed: 1 + R(1e6), players }, k = (this.match || 0) + 1; this.begin(k, 0); this.orders = []; this.prints = new Map();
      for (const [id, g] of this.guests) if (g.ok) { g.pid = this.seats.findIndex((s) => s.from === id); g.at = 0; g.ready = g.away = false; this.send(id, { t: 'go', k, setup, you: g.pid }); }
      this.changed(); this.on.go(setup, 0);
    }
    // This phone has loaded the match. Turns begin when all have.
    ready() { this.loaded = true; if (!this.hosting) this.send(0, { t: 'ready', k: this.match }); }
    order(c) { c = K.cleanOrder(c); if (!c || !this.playing) return; if (this.hosting) this.orders.push([this.pid, c]); else this.send(0, { t: 'cmd', k: this.match, c }); }
    // Called before every tick. False when this tick must wait for someone.
    before(table) {
      if (table.sim.tick % TURN) return true;
      if (this.hosting) {
        const slow = [...this.guests.values()].filter((g) => g.ok && g.pid !== undefined && (!g.ready || this.turn - g.at > LAG)); if (slow.length) { this.waits = slow.map((g) => table.sim.players[g.pid].name).join(' and '); this.still = true; return false; }
        const c = this.orders; this.orders = []; this.all({ t: 'turn', k: this.match, n: this.turn, c }); this.run(table, c);
      } else { const c = this.turns.shift(); if (!c) { this.still = true; return false; } this.run(table, c); }
      this.waits = ''; this.still = false; return true;
    }
    run(table, l) {
      for (const [pid, c] of l) { const q = c && c.c === 'leave' ? { c: 'leave' } : K.cleanOrder(c); if (q) table.cmd(pid, q); }
      this.turn++; const n = this.turn, check = n % 50 === 0;
      if (this.hosting) { if (check) { this.prints.set(n, table.print()); this.prints.delete(n - 500); } } else if (n % 5 === 0) this.send(0, { t: 'at', k: this.match, n, h: check ? table.print() : undefined });
    }
    // How fast to play: a phone that has fallen behind catches up.
    pace() { const n = this.hosting ? 0 : this.turns.length; return n > 15 ? 4 : n > 5 ? 1.6 : n > 2 ? 1.12 : 1; }
    // Keep track of a wait. Returns what to show: who for, and whether the host may go on without them.
    waiting(dt) {
      this.stuck = this.still ? this.stuck + dt : 0; if (this.stuck < 0.7) { if (this.said) { this.said = ''; if (this.hosting) this.all({ t: 'wait', who: '' }); } return null; }
      if (this.hosting && this.said !== this.waits) { this.said = this.waits; this.all({ t: 'wait', who: this.waits }); }
      return { who: this.waits || this.seats[0]?.name || 'the host', drop: this.hosting && this.stuck > LONG };
    }
    goOn() { for (const [id, g] of [...this.guests]) if (g.ok && g.pid !== undefined && (!g.ready || this.turn - g.at > LAG)) this.drop(id); }
    // The match is over on this phone: back to the room, for another.
    over() { this.playing = false; if (this.hosting) this.changed(); }
  };
  const SPLIT = 'The phones no longer agree about the match, so it had to stop';
  const goodSetup = (s) => !!s && (s.mode === 'full' || s.mode === 'survival') && own(K.MAPS, s.map) && Number.isInteger(s.seed) && Array.isArray(s.players) && s.players.length > 1 && s.players.length <= MOST + 1
    && s.players.every((p) => p && own(K.FACTIONS, p.faction) && Number.isInteger(p.team) && Number.isInteger(p.seat) && (p.human === true || LEVELS.includes(p.level))) && (s.players = s.players.map((p) => ({ name: name(p.name), faction: p.faction, team: p.team, seat: p.seat, human: p.human === true, level: p.level })), true) && (s.mission = 0, true);
})(globalThis.K);
