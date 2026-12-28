// Team colours, button icons and the texture of Mycel ground. Units and buildings are modelled in iso-*.js.
(function (K) {
  const TAU = Math.PI * 2;
  K.TEAMS = [
    { name: 'blue', main: '#2f6bff', dark: '#173a9c', light: '#8fb2ff', css: '#2f6bff', mini: '#4c86ff' },
    { name: 'red', main: '#e5304a', dark: '#8c1329', light: '#ff9aa6', css: '#e5304a', mini: '#ff4a5f' },
    { name: 'green', main: '#2fae3e', dark: '#17621f', light: '#9df0a2', css: '#2fae3e', mini: '#4fe05e' },
    { name: 'gold', main: '#e8b21e', dark: '#8a6408', light: '#ffe58a', css: '#e8b21e', mini: '#ffd23f' },
    { name: 'violet', main: '#a04be0', dark: '#571d85', light: '#dcb0ff', css: '#a04be0', mini: '#c46bff' },
  ];
  K.canvas = function (w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // A square icon for buttons and portraits: the model, with units facing the viewer's left.
  K.icon = function (type, team, size) {
    const c = K.canvas(size * 2, size * 2), g = c.getContext('2d'), d = K.UNITS[type] || K.BUILDINGS[type], I = K.ISO, a = d.bld ? 0 : Math.PI * 0.625; g.scale(2, 2);
    const parts = [type, type + ':top'].filter(I.has).map((t) => I.sheet(t, team)), box = parts.map((s) => { const i = I.frame(s, a), f = s.f, q = 1 / s.S; return [-f[i + 4] * q, -f[i + 5] * q, (f[i + 2] - f[i + 4]) * q, (f[i + 3] - f[i + 5]) * q]; });
    const x0 = Math.min(...box.map((b) => b[0])), y0 = Math.min(...box.map((b) => b[1])), x1 = Math.max(...box.map((b) => b[2])), y1 = Math.max(...box.map((b) => b[3])), k = size * (d.bld ? 1.02 : 1.12) / Math.max(x1 - x0, y1 - y0);
    for (const s of parts) I.draw(g, s, a, 0, size / 2 - (x0 + x1) / 2 * k + (d.bld ? 0 : size * 0.06), size / 2 - (y0 + y1) / 2 * k, k); return c;
  };

// The moss round a Treant base, painted once and masked to shape by the renderer.
  let tex = null;
  K.bloomTexture = function () {
    if (tex) return tex; const n = 512, c = tex = K.canvas(n, n), g = c.getContext('2d'), H = (i, k) => K.hash(i, k, 77); g.fillStyle = '#5f9a3a'; g.fillRect(0, 0, n, n);
    const wrap = (x, y, r, f) => { for (const a of [-n, 0, n]) for (const b of [-n, 0, n]) if (x + a > -r && x + a < n + r && y + b > -r && y + b < n + r) f(x + a, y + b); };
    for (let i = 0; i < 700; i++) { const r = 8 + H(i, 3) * 22; wrap(H(i, 1) * n, H(i, 2) * n, 34, (x, y) => { g.globalAlpha = 0.34; g.fillStyle = ['#4b8431', '#74b043', '#8cc550', '#5a9038'][i % 4]; g.beginPath(); g.ellipse(x, y, r, r * 0.7, H(i, 4) * 3, 0, TAU); g.fill(); }); }
    g.lineCap = 'round'; for (let i = 0; i < 1500; i++) { const l = 5 + H(i, 5) * 7, a = -2.36 + (H(i, 6) - 0.5) * 1.2; wrap(H(i, 7) * n, H(i, 8) * n, 14, (x, y) => { g.globalAlpha = 0.6; g.strokeStyle = i % 3 ? '#a3d65c' : '#3d6f2a'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }); }
    g.globalAlpha = 1; for (let i = 0; i < 90; i++) { const r = 1.6 + H(i, 9) * 1.4; wrap(H(i, 10) * n, H(i, 11) * n, 8, (x, y) => { g.fillStyle = ['#fff6dc', '#ffd75a', '#ffb7d2', '#c9b2ff'][i % 4]; for (let k = 0; k < 5; k++) { const a = k * 1.257 + i; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.7, 0, TAU); g.fill(); } g.fillStyle = '#e8932c'; g.beginPath(); g.arc(x, y, r * 0.55, 0, TAU); g.fill(); }); }
    return c;
  };
})(globalThis.K);
