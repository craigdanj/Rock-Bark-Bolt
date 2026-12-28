// The isometric view: how the flat world maps to the screen, and the painted pictures of everything in it.
// The match itself still runs on a flat square map and knows nothing about this.
(function (K) {
  const TAU = Math.PI * 2, A = Math.SQRT1_2, VZ = 0.816, KY = A * 0.577;
  // "Plane" coordinates are screen pixels before zooming and scrolling.
  const I = K.ISO = {
    A, KY, VZ, ALT: 34, // ALT: how high flyers fly
    LIFT: VZ / (2 * KY), // moving this far along both x and y looks the same as one unit of height
    LIGHT: [-0.55, 0.25, 0.8],
    x: (x, y) => (x - y) * A, y: (x, y, z = 0) => (x + y) * KY - z * VZ,
    world: (X, Y) => ({ x: (X / A + Y / KY) / 2, y: (Y / KY - X / A) / 2 }),
    angle: (a) => Math.atan2((Math.cos(a) + Math.sin(a)) * KY, (Math.cos(a) - Math.sin(a)) * A),
  };
  // Painted ahead of time by tools/paint.js, one script per race. A thing's pictures: n directions of each pose,
  // each cut out of one image: f holds x, y, width, height and the origin's place, six numbers per picture.
  K.PICS = {}; K.LAND = {};
  const BOOK = { vanguard: 'robots', mycel: 'treants', lumen: 'golems', orc: 'orcs' }, opened = new Map(), sheets = new Map();
  const open = (name) => { if (!opened.has(name)) opened.set(name, new Promise((ok, no) => { const s = document.createElement('script'); s.src = `pics/${name}.js`; s.onload = ok; s.onerror = () => { opened.delete(name); no(new Error('No pictures: ' + name)); }; document.head.append(s); })); return opened.get(name); };
  const race = (type) => (K.UNITS[type.split(':')[0]] || K.BUILDINGS[type.split(':')[0]] || {}).faction;
  // The other sides' colours, as shares of how strong the blue was and of what is left without it.
  const DYE = [null, null, [0.16, 0.25, 0.8, 0, 0.1, 0.4], [1, 0, 0.72, 0.1, 0, 0.6], [0.7, 0.1, 0, 0.9, 1, 0]];
  // Get the pictures of these races, in order of their sides (blue, red, green, gold, violet), and forget the others. rest(share) lets the page breathe.
  I.prepare = async function (factions, rest) {
    await Promise.all(['world', ...factions.map((f) => BOOK[f])].map(open));
    const want = []; for (const type of Object.keys(K.PICS)) { const f = race(type); if (!f) want.push([type, 0]); else factions.forEach((g, team) => { if (g === f) want.push([type, team]); }); }
    const keys = new Set(want.map(([type, team]) => type + team)); for (const [k, s] of sheets) if (!keys.has(k)) { s.c.width = s.c.height = 0; sheets.delete(k); }
    const todo = want.filter(([type, team]) => !sheets.has(type + team)); let n = 0;
    for (const [type, team] of todo) {
      const p = K.PICS[type], im = new Image(); im.src = p.src; await im.decode(); const c = K.canvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0);
      if (team) { // everything is painted for blue: red's pictures have the blue turned to red
        const d = g.getImageData(0, 0, c.width, c.height), a = d.data, dye = DYE[team];
        if (p.glow) for (let i = 0; i < a.length; i += 4) { // supplied pictures shade from blue through cyan to white, so the change fades in instead of switching
          const r = a[i], q = a[i + 1], b = a[i + 2]; if (!a[i + 3] || b < 60 || q > b * 1.06) continue; const lo = b > 190 ? 1.06 : 1.26, t = Math.min(1, Math.max(0, (b / (r + 1) - lo) / 0.16));
          if (t < 1 && b < 150 && b > r * 0.9) { const k = Math.min(1, Math.max(0, (b / (q + 1) - 1.15) / 0.2)) * (1 - t); a[i + 2] = b + (q - b) * k; } // blue blended into brown is purple: take the blue out
          if (!t) continue;
          if (dye) { const lo = r + (q - r) * 0.22; a[i] = r + (dye[0] * b + dye[1] * lo - r) * t; a[i + 1] = q + (dye[2] * b + dye[3] * lo - q) * t; a[i + 2] += (dye[4] * b + dye[5] * lo - a[i + 2]) * t; continue; }
          a[i] = r + (b - r) * t; a[i + 1] = q + (r + (q - r) * 0.18 - q) * t; a[i + 2] += (r + (q - r) * 0.28 - a[i + 2]) * t;
        } else for (let i = 0; i < a.length; i += 4) { const r = a[i], q = a[i + 1], b = a[i + 2]; if (a[i + 3] && b > r * 1.35 && b > q * 1.12 && b > 45) { if (dye) { a[i] = dye[0] * b + dye[1] * r; a[i + 1] = dye[2] * b + dye[3] * r; a[i + 2] = dye[4] * b + dye[5] * r; continue; } a[i] = b; a[i + 1] = r + (q - r) * 0.25; a[i + 2] = r + (q - r) * 0.4; } }
        g.putImageData(d, 0, 0);
      }
      sheets.set(type + team, { ...p, src: null, c }); await rest(++n / todo.length);
    }
  };
  // A map's own ground and rock pictures, made by tools/maps.js. Only the latest map's are kept unpacked.
  I.prepareLand = async function (id) {
    if (K.landArt && K.landArt.id === id) return; await open('map-' + id);
    const l = K.LAND[id], unpack = async (src) => { const im = new Image(); im.src = src; await im.decode(); const c = K.canvas(im.width, im.height); c.getContext('2d').drawImage(im, 0, 0); return c; };
    K.landArt = { ...l, id, soil: await unpack(l.soil), rock: await unpack(l.rock) };
  };
  I.sheet = (type, team = 0) => sheets.get(type + team) || sheets.get(type + 0) || sheets.get(type + 1);
  I.has = (type) => !!K.PICS[type];
  I.poses = (type) => K.PICS[type].poses;
  I.frame = (s, a, pose = 0) => (Math.min(pose, s.poses - 1) * s.n + (s.n > 1 ? ((Math.round(a / TAU * s.n) % s.n) + s.n) % s.n : 0)) * 6;
  // Draw it facing a, with its origin at plane position X,Y. from: hide this share of the picture from the top down.
  I.draw = function (g, s, a, pose, X, Y, k = 1, from = 0) {
    if (!s) return; const i = I.frame(s, a, pose), f = s.f, w = f[i + 2], h = f[i + 3], cut = Math.round(h * from), q = k / s.S;
    g.drawImage(s.c, f[i], f[i + 1] + cut, w, h - cut, X - f[i + 4] * q, Y - (f[i + 5] - cut) * q, w * q, (h - cut) * q);
  };
  I.tall = (type) => K.PICS[type].top * (K.UNITS[type] ? K.SCALE : 1);
  I.stats = () => ({ sheets: sheets.size, mb: [...sheets.values()].reduce((a, s) => a + s.c.width * s.c.height * 4, 0) / 1e6 });
})(globalThis.K);
