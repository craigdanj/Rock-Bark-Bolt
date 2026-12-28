// The Wi-Fi page of the menu: finding or hosting a room, and setting up the match in it.
(function (K) {
  const $ = (id) => document.getElementById(id), esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const PIC = { vanguard: 'robots', mycel: 'treants', lumen: 'golems', orc: 'orcs' }, LEVEL = { easy: 'Easygoing', normal: 'Fair Fight', hard: 'Merciless' }, next = (l, v) => l[(l.indexOf(v) + 1) % l.length];

  K.Lobby = class {
    // game: what starts and leaves matches. store: remembered settings.
    constructor(game, store) {
      this.game = game; this.store = store; this.room = null; this.rooms = []; this.address = ''; this.note = '';
      $('who').value = store.get('name', ''); $('who').addEventListener('change', () => { store.set('name', $('who').value.trim().slice(0, 12)); });
      const go = (el, f) => $(el).addEventListener('click', f); go('leaveb', () => { this.leave(); this.look(); });
      go('joinb', () => this.join($('addr').value.trim())); $('addr').addEventListener('keydown', (e) => { if (e.key === 'Enter') { $('addr').blur(); this.join($('addr').value.trim()); } });
      go('rooms', (e) => { const b = e.target.closest('button'); if (b && !b.disabled) this.join(b.dataset.at); });
      go('seats', (e) => { const b = e.target.closest('button'), r = this.room; if (!b || !r) return; const i = +b.dataset.i, s = r.seats[i], a = b.dataset.a; if (a === 'add') r.addComputer(); if (!s) return;
        if (a === 'race') r.setRace(i, next(Object.keys(K.FACTIONS), s.race)); if (a === 'team') r.setTeam(i, (s.team + 1) % 4); if (a === 'level') r.setLevel(i, next(Object.keys(LEVEL), s.level)); if (a === 'out') r.remove(i); if (i === r.you) store.set('race', r.me.race); K.audio.play('click'); });
      go('kinds', (e) => { const b = e.target.closest('button'); if (b && this.room) this.room.setMode(b.dataset.k); }); go('rmaps', (e) => { const b = e.target.closest('button'); if (b && this.room) this.room.setMap(b.dataset.m); });
    }
    link() { return K.openLink({ found: (l) => { this.rooms = l; if (!this.room) this.draw(); }, address: (a) => { this.address = a; this.draw(); }, trouble: (why) => { this.leave(); this.note = why; this.look(); } }); }
    make() {
      this.near?.stop(); this.near = null; this.note = ''; const me = { name: $('who').value || 'Player', race: this.store.get('race', 'vanguard') };
      this.room = new K.Room(this.link(), me, { room: () => this.draw(), go: (setup, id) => this.game.startRoom(this.room, setup, id), gone: (why) => { this.room = null; this.note = why; this.game.lost(why); this.look(); } }); return this.room;
    }
    host() { this.address = ''; this.make().host(); this.draw(); }
    join(at) { if (!at) { this.note = 'Type the address shown on the host\'s phone'; this.draw(); return; } this.make().join(at); this.note = 'Joining…'; this.draw(); }
    leave() { this.room?.leave(); this.room = null; this.note = ''; this.draw(); }
    // Listen for rooms while this page is open and we are not in one.
    look() { if (this.shown && !this.room && !this.near) { this.near = this.link(); this.near.find(); } if ((!this.shown || this.room) && this.near) { this.near.stop(); this.near = null; } this.draw(); }
    show(on) { if (this.shown === on) return; this.shown = on; if (!on && this.room && !this.room.playing) this.leave(); this.look(); }
    play() { const r = this.room; if (!r) this.host(); else if (r.hosting && !r.blocked()) r.start(); }
    draw() {
      const r = this.room, inside = !!r && r.seats.length > 0, set = (id, h) => { const e = $(id); if (e.was !== h) { e.was = h; e.innerHTML = h; } }; $('find').hidden = inside; $('room').hidden = !inside; document.body.dataset.room = inside ? (r.hosting ? 'host' : 'guest') : '';
      $('findn').textContent = this.note || (this.rooms.length ? 'Tap a room to join it.' : 'Looking for rooms nearby…'); $('findn').classList.toggle('bad', !!this.note && this.note !== 'Joining…');
      set('rooms', this.rooms.map((q) => `<button data-at="${esc(q.at)}" ${q.open ? '' : 'disabled'}><b>${esc(q.name)}</b><span>${q.open ? `${q.n} of 4` : 'playing or full'}</span></button>`).join(''));
      if (!inside) { if (this.shown) { $('play').textContent = 'Host'; $('play').classList.remove('off'); } return; }
      const wild = r.mode === 'survival', h = r.hosting, why = r.blocked(), wide = r.wide();
      $('play').textContent = h ? 'Start' : 'Waiting'; $('play').classList.toggle('off', !h || !!why);
      $('roomh').textContent = h ? 'Your room' : `${r.seats[0].name}'s room`; $('roomn').textContent = h ? (why || 'Everyone is ready when you are.') : 'The host sets up the match and starts it.'; $('rooma').textContent = 'Tap your picture to change race.' + (h && this.address ? ` Others can also join by address: ${this.address}` : '');
      const seat = (s, i) => { const mine = i === r.you, own = mine || (h && s.level); return `<div style="--c:${K.TEAMS[i].main}"><button class="face" data-a="race" data-i="${i}" ${own ? '' : 'disabled'} style="background-image:url(art/menu/card-${PIC[s.race]}.webp)" aria-label="${K.FACTIONS[s.race].name}${own ? ', change race' : ''}"></button><p><b>${esc(s.name)}${mine ? ' <i>you</i>' : ''}</b>${s.level && h ? `<button class="level" data-a="level" data-i="${i}">${LEVEL[s.level]}</button>` : `<span>${K.FACTIONS[s.race].name}${s.level ? ', ' + LEVEL[s.level] : ''}</span>`}</p>${wild ? '' : `<button data-a="team" data-i="${i}" ${h ? '' : 'disabled'}>Team ${s.team + 1}</button>`}${h && i ? `<button class="x" data-a="out" data-i="${i}" aria-label="Remove ${esc(s.name)}">×</button>` : ''}</div>`; };
      const open = h && !wild && r.seats.length < 4 ? '<button class="add" data-a="add">Add a computer</button>' : r.seats.length < 4 ? '<p class="add">Open place</p>' : '';
      set('seats', r.seats.map(seat).join('') + open);
      set('kinds', [['full', 'Match'], ['survival', 'Survival']].map(([k, n]) => `<button data-k="${k}" class="${r.mode === k ? 'on' : ''}" ${h ? '' : 'disabled'}>${n}</button>`).join('')); $('kindn').textContent = wild ? 'Everyone defends together against endless waves.' : 'Last team standing wins.';
      set('rmaps', Object.entries(K.MAPS).filter(([k, m]) => (h ? m.corners || !wide : k === r.map)).map(([k, m]) => `<button data-m="${k}" class="${r.map === k ? 'on' : ''}" ${h ? '' : 'disabled'}><img src="art/menu/thumb-${k}.webp" alt=""><b>${m.name}</b></button>`).join('')); $('rmapn').textContent = K.MAPS[r.map].note;
    }
  };
})(globalThis.K);
