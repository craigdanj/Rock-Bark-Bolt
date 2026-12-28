// Every effect is synthesised as it plays. The menu theme is made by tools/music.js.
(function (K) {
  let ac = null, out, noise, last = {}, vol = 0.6, asleep = false, theme = null, want = false, playing = null; // theme: { len, data, then buf }
  try { const v = parseFloat(localStorage.getItem('rbb.volume')); if (v >= 0) vol = v; } catch { /* storage unavailable */ }
  const A = K.audio = {
    get volume() { return vol; },
    set volume(v) { vol = v; if (out) out.gain.value = v * 0.5; try { localStorage.setItem('rbb.volume', v); } catch { /* fine */ } },
    unlock() {
      if (ac) { if (ac.state === 'suspended' && !asleep) ac.resume(); return; }
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      ac = new C(); out = ac.createGain(); out.gain.value = vol * 0.5;
      const cp = ac.createDynamicsCompressor(); out.connect(cp); cp.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      if (asleep) ac.suspend(); tune();
    },
    // The menu theme, in base64: the Android app's pages may not fetch files. It loops after len seconds.
    song(len, data) { theme = { len, data }; tune(); },
    music(on) { want = on; if (on) A.unlock(); tune(); },
    sleep(on) { asleep = on; if (ac) { if (on) ac.suspend(); else ac.resume(); } },
    // name, loudness 0-1, pan -1..1
    play(name, v = 1, pan = 0) {
      if (!ac || vol <= 0 || v < 0.03) return;
      const t = ac.currentTime, s = SOUNDS[name]; if (!s || t - (last[name] || -1) < (s.gap || 0.04)) return;
      last[name] = t;
      const g = ac.createGain(); g.gain.value = v; const p = ac.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); g.connect(p); p.connect(out);
      s.f(t, g);
    },
  };
  function tune() {
    if (!ac || !theme) return;
    if (theme.data) { const s = atob(theme.data), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); theme.data = null; ac.decodeAudioData(b.buffer).then((buf) => { theme.buf = buf; tune(); }, () => { /* the game goes on without it */ }); }
    if (!theme.buf || want === !!playing) return;
    const t = ac.currentTime;
    if (want) {
      const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = theme.buf; n.loop = true; n.loopStart = 0.1; n.loopEnd = 0.1 + theme.len; // the file has a little of each end at the other
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.75, t + 0.4); n.connect(g); g.connect(out); n.start(t, 0.1); playing = { n, g };
    } else { const { n, g } = playing; playing = null; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 1.6); n.stop(t + 1.7); }
  }
  function env(t, to, peak, len, at = 0.002) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + len); g.connect(to); return g; }
  function hiss(t, to, peak, len, f0, f1, type = 'lowpass', q = 0.8) { const n = ac.createBufferSource(); n.buffer = noise; n.loop = true; const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); n.connect(f); f.connect(env(t, to, peak, len)); n.start(t, Math.random() * 0.8); n.stop(t + len); }
  function tone(t, to, peak, len, f0, f1, type = 'sine') { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); o.connect(env(t, to, peak, len)); o.start(t); o.stop(t + len); }
  const R = () => 0.92 + Math.random() * 0.16;
  const SOUNDS = {
    rifle: { gap: 0.05, f(t, g) { hiss(t, g, 0.32, 0.09, 3800 * R(), 500); tone(t, g, 0.2, 0.06, 260 * R(), 70, 'square'); } },
    slug: { gap: 0.07, f(t, g) { hiss(t, g, 0.45, 0.18, 2000 * R(), 200); tone(t, g, 0.4, 0.14, 170 * R(), 45, 'triangle'); } },
    shell: { gap: 0.07, f(t, g) { hiss(t, g, 0.5, 0.22, 1500 * R(), 140); tone(t, g, 0.5, 0.2, 140 * R(), 38); } },
    siege: { gap: 0.09, f(t, g) { hiss(t, g, 0.9, 0.5, 1100 * R(), 70); tone(t, g, 0.9, 0.45, 95 * R(), 28); } },
    laser: { gap: 0.06, f(t, g) { tone(t, g, 0.16, 0.13, 1500 * R(), 280, 'sawtooth'); } },
    beam: { gap: 0.08, f(t, g) { tone(t, g, 0.22, 0.3, 640 * R(), 110, 'sawtooth'); tone(t, g, 0.2, 0.28, 320, 60, 'square'); } },
    chain: { gap: 0.07, f(t, g) { for (let i = 0; i < 4; i++) tone(t + i * 0.035, g, 0.1, 0.07, (1500 + i * 260) * R(), 900, 'triangle'); hiss(t + 0.12, g, 0.3, 0.12, 900 * R(), 250); } },
    ram: { gap: 0.08, f(t, g) { hiss(t, g, 0.6, 0.24, 900 * R(), 120); tone(t, g, 0.7, 0.22, 120 * R(), 38); } },
    howl: { gap: 0.15, f(t, g) { tone(t, g, 0.42, 0.85, 92 * R(), 70, 'sawtooth'); tone(t, g, 0.24, 0.8, 139 * R(), 104, 'sawtooth'); hiss(t, g, 0.3, 0.6, 500, 160); } },
    drip: { gap: 0.1, f(t, g) { hiss(t, g, 0.24, 0.25, 900 * R(), 260, 'bandpass', 2); tone(t, g, 0.16, 0.12, 260 * R(), 90); } },
    jeer: { gap: 0.3, f(t, g) { for (const [d, f0, f1] of [[0, 190, 120], [0.17, 230, 105]]) { tone(t + d, g, 0.3, 0.17, f0 * R(), f1, 'sawtooth'); hiss(t + d, g, 0.3, 0.16, 1100, 500, 'bandpass', 3); } } },
    claw: { gap: 0.06, f(t, g) { hiss(t, g, 0.2, 0.08, 2600 * R(), 700, 'bandpass', 1.5); } },
    blade: { gap: 0.06, f(t, g) { hiss(t, g, 0.16, 0.14, 5200, 1800, 'bandpass', 4); tone(t, g, 0.08, 0.16, 1700 * R(), 1200, 'triangle'); } },
    spit: { gap: 0.06, f(t, g) { hiss(t, g, 0.28, 0.14, 1400 * R(), 380, 'bandpass', 2); tone(t, g, 0.18, 0.1, 340 * R(), 120); } },
    spore: { gap: 0.09, f(t, g) { tone(t, g, 0.5, 0.28, 190 * R(), 60); hiss(t, g, 0.3, 0.25, 700, 160); } },
    burst: { gap: 0.06, f(t, g) { hiss(t, g, 0.7, 0.35, 1900 * R(), 150); tone(t, g, 0.4, 0.2, 220, 50); } },
    bolt: { gap: 0.06, f(t, g) { tone(t, g, 0.17, 0.14, 980 * R(), 420, 'triangle'); tone(t, g, 0.07, 0.1, 2100, 900); } },
    arc: { gap: 0.07, f(t, g) { hiss(t, g, 0.35, 0.2, 5200, 1400, 'highpass'); tone(t, g, 0.14, 0.16, 130 * R(), 90, 'sawtooth'); } },
    lance: { gap: 0.09, f(t, g) { tone(t, g, 0.4, 0.4, 900 * R(), 60, 'sawtooth'); hiss(t, g, 0.35, 0.3, 3000, 200); } },
    ray: { gap: 0.1, f(t, g) { tone(t, g, 0.13, 0.36, 300 * R(), 340, 'sawtooth'); } },
    blink: { gap: 0.1, f(t, g) { tone(t, g, 0.2, 0.16, 400, 1700, 'triangle'); tone(t + 0.1, g, 0.16, 0.16, 1700, 700, 'triangle'); } },
    flame: { gap: 0.12, f(t, g) { hiss(t, g, 0.34, 0.45, 900 * R(), 300, 'bandpass', 0.7); hiss(t, g, 0.16, 0.3, 3200, 900); } },
    web: { gap: 0.07, f(t, g) { hiss(t, g, 0.2, 0.16, 3600 * R(), 1200, 'bandpass', 3); tone(t, g, 0.09, 0.12, 700, 260, 'triangle'); } },
    lash: { gap: 0.08, f(t, g) { hiss(t, g, 0.3, 0.12, 4200, 600, 'bandpass', 2); tone(t + 0.05, g, 0.6, 0.2, 110 * R(), 34); } },
    nova: { gap: 0.09, f(t, g) { tone(t, g, 0.24, 0.35, 900 * R(), 140, 'triangle'); } },
    cut: { gap: 0.1, f(t, g) { hiss(t, g, 0.12, 0.07, 6000, 3000, 'bandpass', 3); } },
    boom: { gap: 0.06, f(t, g) { hiss(t, g, 0.8, 0.6, 1300 * R(), 60); tone(t, g, 0.7, 0.4, 100, 26); } },
    collapse: { gap: 0.2, f(t, g) { hiss(t, g, 1, 1.5, 900, 40); tone(t, g, 0.9, 0.9, 75, 20); hiss(t + 0.2, g, 0.5, 0.8, 2400, 100); } },
    squish: { gap: 0.08, f(t, g) { hiss(t, g, 0.4, 0.2, 900 * R(), 120); } },
    select: { f(t, g) { tone(t, g, 0.13, 0.07, 620, 760, 'triangle'); } },
    order: { f(t, g) { tone(t, g, 0.14, 0.06, 480, 460, 'triangle'); tone(t + 0.06, g, 0.14, 0.08, 720, 700, 'triangle'); } },
    attack: { f(t, g) { tone(t, g, 0.16, 0.08, 420, 340, 'square'); tone(t + 0.07, g, 0.14, 0.1, 300, 240, 'square'); } },
    click: { f(t, g) { tone(t, g, 0.12, 0.04, 900, 700, 'triangle'); } },
    error: { gap: 0.3, f(t, g) { tone(t, g, 0.16, 0.12, 200, 180, 'square'); tone(t + 0.12, g, 0.16, 0.16, 150, 140, 'square'); } },
    alert: { gap: 1, f(t, g) { for (let i = 0; i < 3; i++) tone(t + i * 0.16, g, 0.26, 0.13, 880, 660, 'sawtooth'); } },
    ready: { gap: 0.15, f(t, g) { tone(t, g, 0.12, 0.1, 520, 520, 'triangle'); tone(t + 0.09, g, 0.12, 0.16, 780, 780, 'triangle'); } },
    built: { gap: 0.2, f(t, g) { [392, 523, 659].forEach((f, i) => tone(t + i * 0.08, g, 0.16, 0.2, f, f, 'triangle')); } },
    place: { f(t, g) { hiss(t, g, 0.3, 0.18, 700, 100); tone(t, g, 0.3, 0.14, 120, 60); } },
    stim: { f(t, g) { tone(t, g, 0.14, 0.25, 220, 900, 'sawtooth'); } },
    anchor: { gap: 0.1, f(t, g) { hiss(t, g, 0.25, 0.5, 400, 1600, 'bandpass', 2); tone(t + 0.4, g, 0.4, 0.15, 90, 45); } },
    win: { f(t, g) { [392, 523, 659, 784].forEach((f, i) => tone(t + i * 0.16, g, 0.25, 0.7, f, f, 'triangle')); } },
    lose: { f(t, g) { [330, 277, 220, 165].forEach((f, i) => tone(t + i * 0.22, g, 0.25, 0.8, f, f, 'triangle')); } },
  };
})(globalThis.K);
