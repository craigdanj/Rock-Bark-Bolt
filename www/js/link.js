// Carries messages for room.js. In the Android app the phones talk over Wi-Fi through Wifi.java. In a browser, tabs of the
// same browser can play each other, which is how the game is tried out without a second phone.
(function (K) {
  // found(rooms) gets the rooms nearby, address(text) this phone's own, and trouble(why) anything that went wrong.
  K.openLink = (heard) => (globalThis.Wifi ? new Phone(heard) : new Tabs(heard));
  const parse = (t) => { try { const r = JSON.parse(t); return r && typeof r === 'object' ? r : null; } catch { return null; } };
  class Rooms { // those heard from in the last few seconds
    constructor(tell) { this.l = new Map(); this.tell = tell; }
    add(at, r) { if (!r || this.l.size > 20) return; this.l.set(at, { at, name: String(r.name || '').slice(0, 12), n: r.n | 0, open: !!r.open, t: Date.now() }); this.show(); }
    show() { for (const [k, r] of this.l) if (Date.now() - r.t > 4000) this.l.delete(k); this.tell([...this.l.values()]); }
  }
  class Phone {
    constructor(heard) {
      this.on = {}; this.heard = heard; this.rooms = new Rooms(heard.found);
      K.wifi = (kind, id, text) => { const at = this.host_ ? id : 0;
        if (kind === 'open') { this.far = id; this.on.open?.(at); } else if (kind === 'close') this.on.close?.(at); else if (kind === 'data') this.on.data?.(at, text);
        else if (kind === 'found') { const i = text.indexOf('|'); this.rooms.add(text.slice(0, i), parse(text.slice(i + 1))); } else if (kind === 'address') heard.address(text); else if (kind === 'fail') heard.trouble(text); };
    }
    find() { this.host_ = false; Wifi.find(); this.tick(); } host() { this.host_ = true; clearInterval(this.timer); Wifi.host(); } join(at) { this.host_ = false; clearInterval(this.timer); Wifi.join(at); }
    tick() { clearInterval(this.timer); this.timer = setInterval(() => this.rooms.show(), 1500); }
    announce(o) { Wifi.announce(JSON.stringify(o)); } send(id, t) { Wifi.send(this.host_ ? id : this.far, t); } drop(id) { Wifi.drop(this.host_ ? id : this.far); } stop() { clearInterval(this.timer); Wifi.stop(); }
  }
  class Tabs {
    constructor(heard) { this.on = {}; this.heard = heard; this.id = 1 + Math.floor(Math.random() * 1e9); this.rooms = new Rooms(heard.found); this.peers = new Set(); }
    open() { if (this.ch) return; this.ch = new BroadcastChannel('rbb'); this.ch.onmessage = (e) => { const m = e.data; if (m.k === 'call' && this.mode === 'find') this.rooms.add(m.from, m.o); if (m.to !== this.id) return; const at = this.mode === 'host' ? m.from : 0;
      if (m.k === 'join' && this.mode === 'host') { this.peers.add(m.from); this.post(m.from, 'open'); this.on.open?.(at); } else if (m.k === 'open') this.on.open?.(0); else if (m.k === 'data') this.on.data?.(at, m.t); else if (m.k === 'close') { this.peers.delete(m.from); this.on.close?.(at); } }; }
    post(to, k, t) { this.ch?.postMessage({ from: this.id, to, k, t }); }
    find() { this.open(); this.mode = 'find'; clearInterval(this.timer); this.timer = setInterval(() => this.rooms.show(), 1500); }
    host() { this.open(); this.mode = 'host'; clearInterval(this.timer); this.timer = setInterval(() => this.o && this.ch.postMessage({ from: this.id, k: 'call', o: this.o }), 700); this.heard.address(''); }
    join(at) { this.open(); this.mode = 'join'; clearInterval(this.timer); this.far = +at; this.peers.add(this.far); this.post(this.far, 'join'); }
    announce(o) { this.o = o; } send(id, t) { this.post(this.mode === 'host' ? id : this.far, 'data', t); } drop(id) { const p = this.mode === 'host' ? id : this.far; this.peers.delete(p); this.post(p, 'close'); }
    stop() { clearInterval(this.timer); for (const p of this.peers) this.post(p, 'close'); this.peers.clear(); this.ch?.close(); this.ch = null; this.o = null; }
  }
})(globalThis.K);
