// Which scenery stands on which map, and where. Scenery is only for looks.
(function (K) {
  const H = K.hash;
  // [tall ones, which stand by the cliffs], [low ones, anywhere]
  const SETS = {
    ember: [['maple', 'maple', 'rocks', 'stump', 'deadtree', 'maple'], ['grassautumn', 'toadstools', 'rocks', 'grassdry', 'log', 'grassautumn']],
    drift: [['pinesnow', 'pinesnow', 'icespikes', 'rocksnow', 'pinesnow', 'pillar'], ['rocksnow', 'grassfrost', 'grassfrost', 'icespikes', 'rocksnow', 'oldgear']],
    crater: [['cactus', 'rocksand', 'deadtree', 'pillar', 'cactus', 'rocksand'], ['grassdry', 'ribs', 'rocksand', 'grassdry', 'oldgear', 'cactus']],
    flats: [['oak', 'oak', 'blossom', 'rocks', 'pillar', 'oak'], ['daisies', 'grass', 'daisies', 'grass', 'rocks', 'log']],
    divide: [['pine', 'oak', 'pine', 'rocks', 'pine', 'stump'], ['grass', 'toadstools', 'log', 'grass', 'rocks', 'oldgear']],
    hollow: [['glowcaps', 'violets', 'blossom', 'glowcaps', 'pillar', 'rocks'], ['grassviolet', 'toadstools', 'violets', 'grassviolet', 'rocks', 'grassviolet']],
  };
  // Never on gems, springs or base sites, and tall things only beside rock.
  K.scatter = function (map) {
    const N = K.N, T = K.TILE, s = map.def.seed, out = [], wall = (x, y) => x >= 0 && y >= 0 && x < N && y < N && map.wall[y * N + x], set = SETS[map.art]; if (!set) return out;
    const taken = (x, y) => map.bases.some((b) => (x > b.tx - 3 && x < b.tx + b.w + 2 && y > b.ty - 3 && y < b.ty + b.h + 2) || [...b.ore, ...b.gas].some((r) => x >= r.tx - 1 && x <= r.tx + r.w && y >= r.ty - 1 && y <= r.ty + r.h));
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      if (wall(x, y) || taken(x, y)) continue; const h = H(x, y, s + 40), rock = wall(x + 1, y) || wall(x - 1, y) || wall(x, y + 1) || wall(x, y - 1), edge = x < 2 || y < 2, patch = K.noise(x / 7, y / 7, s + 41), tall = (rock || edge) && h < 0.24;
      if (!tall && h > 0.2 * (patch > 0.55 ? 2.2 : patch > 0.4 ? 0.6 : 0.12) * 0.55) continue;
      const wx = (x + 0.5 + (H(x, y, s + 42) - 0.5) * 0.5) * T, wy = (y + 0.5 + (H(x, y, s + 43) - 0.5) * 0.5) * T, l = set[tall ? 0 : 1];
      out.push({ type: l[H(x, y, s + 44) * l.length | 0], x: wx, y: wy, tx: x, ty: y, k: 0.8 + H(x, y, s + 45) * 0.45, X: K.ISO.x(wx, wy), Y: K.ISO.y(wx, wy) });
    }
    return out;
  };
})(globalThis.K);
