// Team colours, button icons and the texture of Mycel ground. Units and buildings are modelled in iso-*.js.
(function (K) {
  const TAU = Math.PI * 2;
  K.TEAMS = [
    { name: 'blue', main: '#2f6bff', dark: '#173a9c', light: '#8fb2ff', css: '#2f6bff', mini: '#4c86ff' },
    { name: 'red', main: '#e5304a', dark: '#8c1329', light: '#ff9aa6', css: '#e5304a', mini: '#ff4a5f' },
  ];
  K.canvas = function (w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // A square icon for buttons and portraits: the model, with units facing the viewer's left.
  K.icon = function (type, team, size) {
    const c = K.canvas(size * 2, size * 2), g = c.getContext('2d'), d = K.UNITS[type] || K.BUILDINGS[type], I = K.ISO, s = I.sheet(type, team); g.scale(2, 2); g.translate(size / 2, size / 2);
    const a = d.bld ? 0 : Math.PI * 0.625, t = K.MODELS[type + ':top'] ? I.sheet(type, team, 'top') : s, up = Math.max(s.oy, t.oy), w = s.cw / s.S, h = up + s.ch / s.S - s.oy, k = size * (d.bld ? 1.04 : 1.4) / Math.max(w, h), X = (s.ox - w / 2 + (d.bld ? 0 : w * 0.06)) * k, Y = (up - h / 2) * k;
    I.draw(g, s, a, X, Y, k); if (t !== s) I.draw(g, t, a, X, Y, k); return c;
  };

  const curve = (g, x0, y0, cx, cy, x1, y1, s, lw) => { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.strokeStyle = s; g.lineWidth = lw; g.lineCap = 'round'; g.stroke(); };
  // The living carpet around a base, painted once and masked to shape by the renderer.
  let tex = null;
  K.bloomTexture = function () {
    if (tex) return tex;
    const n = 256; tex = K.canvas(n, n); const g = tex.getContext('2d'); g.fillStyle = '#4d2f46'; g.fillRect(0, 0, n, n);
    const wrap = (x, y, r, f) => { for (const a of [-n, 0, n]) for (const b of [-n, 0, n]) if (x + a > -r && x + a < n + r && y + b > -r && y + b < n + r) f(x + a, y + b); };
    for (let i = 0; i < 260; i++) { const r = 5 + K.hash(i, 3, 2) * 15; wrap(K.hash(i, 1, 2) * n, K.hash(i, 2, 2) * n, r, (x, y) => { g.fillStyle = ['rgba(104,60,88,.35)', 'rgba(46,26,44,.35)', 'rgba(128,78,96,.22)'][i % 3]; g.beginPath(); g.ellipse(x, y, r, r * 0.7, i, 0, TAU); g.fill(); }); }
    for (let i = 0; i < 70; i++) { const a = K.hash(i, 4, 2) * TAU, l = 24; wrap(K.hash(i, 5, 2) * n, K.hash(i, 6, 2) * n, 30, (x, y) => curve(g, x, y, x + Math.cos(a + 0.5) * l * 0.6, y + Math.sin(a + 0.5) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l, 'rgba(154,100,112,.4)', 1.6)); }
    for (let i = 0; i < 60; i++) wrap(K.hash(i, 7, 2) * n, K.hash(i, 8, 2) * n, 4, (x, y) => { g.fillStyle = 'rgba(214,170,140,.5)'; g.beginPath(); g.arc(x, y, 1 + K.hash(i, 9, 2) * 1.600, 0, TAU); g.fill(); });
    return tex;
  };
})(globalThis.K);
