// Maps are drawn for one half and rotated 180 degrees for the other, so both sides are equal. Those with
// corners: true have walls drawn for a quarter and turned three times, for up to four players. Their bases are listed
// for two neighbouring corners, since a base turned by a quarter would have longer walks to its gems.
(function (K) {
  const N = K.N = 64;

  function hash(x, y, s) {
    let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  K.hash = hash;
  K.noise = function (x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };

  // Resource layouts, as offsets from the core's centre cell.
  const WEST = { ore: [[-7, -5], [-9, -4], [-8, -2], [-9, 0], [-8, 2], [-9, 3], [-7, 4], [-5, 5]], gas: [[-4, -7], [-1, 5]] };
  const SOUTH = { ore: [[-6, 5], [-4, 6], [-2, 7], [0, 6], [2, 7], [4, 6], [6, 5], [7, 3]], gas: [[-8, 0]] };
  const flipX = (l) => ({ ore: l.ore.map(([x, y]) => [-2 - x, y]), gas: l.gas.map(([x, y]) => [-2 - x, y]) });
  const flipY = (l) => ({ ore: l.ore.map(([x, y]) => [x, -y]), gas: l.gas.map(([x, y]) => [x, -1 - y]) });
  const oneGas = (l) => ({ ore: l.ore, gas: l.gas.slice(0, 1) });
  const rich = (l) => ({ ore: l.ore, gas: [], rich: true });
  const wobble = (x, y, s) => (K.noise(x * 0.22, y * 0.22, s) - 0.5) * 3; // keeps straight walls from looking ruled

  K.MAPS = {
    ember: {
      name: 'Ember Woods', bloom: ['#ffc46b'], note: 'One ramp into each main base. A good first map.', seed: 11,
      ground: [[118, 104, 50], [156, 136, 64]], tint: [124, 84, 52], rock: [116, 98, 92], top: [186, 122, 52],
      bases: [[11, 50, WEST], [38, 54, oneGas(SOUTH)], [11, 21, oneGas(WEST)]],
      wall(x, y) {
        const dy = 63 - y, d = K.hyp(x, dy), a = K.atan2(dy, x) * 180 / Math.PI;
        return Math.abs(d - 27) < 1.6 && Math.abs(a - 38) > 8.5;
      },
      blobs: [[31.5, 31.5, 4.5], [22, 31, 2.6], [36, 42, 2.6]],
    },
    drift: {
      name: 'White Drift', note: 'Two entrances to defend.', seed: 29,
      ground: [[172, 192, 206], [222, 233, 238]], tint: [146, 172, 194], rock: [104, 112, 136], top: [238, 244, 247],
      bases: [[11, 32, WEST], [17, 54, oneGas(flipX(SOUTH))], [38, 54, oneGas(SOUTH)]],
      wall(x, y) {
        const d = K.hyp(x, y - 32), a = K.atan2(y - 32, x) * 180 / Math.PI;
        return Math.abs(d - 21) < 1.5 && Math.abs(Math.abs(a) - 32) > 11;
      },
      blobs: [[31.5, 31.5, 4], [29, 43, 2.8]],
    },
    crater: {
      name: 'Golden Canyon', note: 'Golden gems in the middle pay 60% more. Fight for them.', seed: 47,
      ground: [[188, 144, 82], [220, 180, 108]], tint: [168, 110, 62], rock: [164, 100, 66], top: [228, 178, 106],
      bases: [[11, 52, WEST], [37, 54, oneGas(SOUTH)], [23, 32, rich(WEST)]],
      wall(x, y) {
        const dy = 63 - y, d = K.hyp(x, dy), a = K.atan2(dy, x) * 180 / Math.PI;
        return Math.abs(d - 26) < 1.5 && Math.abs(a - 42) > 11;
      },
      blobs: [[31.5, 43, 2.8], [10, 27, 3.2]],
    },
    flats: {
      name: 'Buttercup Flats', bloom: ['#fff6dc', '#ffe066', '#ffb3cf'], note: 'No walls anywhere. Expect early attacks from any side.', seed: 63,
      ground: [[104, 148, 56], [142, 180, 70]], tint: [162, 142, 84], rock: [132, 122, 104], top: [152, 188, 80],
      bases: [[11, 52, WEST], [11, 32, oneGas(WEST)], [40, 54, oneGas(SOUTH)]],
      wall: () => false,
      blobs: [[31.5, 31.5, 2.6], [24, 33, 2], [22, 55, 2.2], [36, 41, 2.2], [23, 24, 1.8]],
    },
    divide: {
      name: 'Long Divide', bloom: ['#fff6dc', '#c9b2ff'], note: 'A ridge splits the map. March round either end, or fly over.', seed: 81,
      ground: [[64, 110, 56], [94, 142, 64]], tint: [112, 94, 60], rock: [106, 106, 112], top: [98, 150, 64],
      bases: [[11, 11, WEST], [12, 35, oneGas(WEST)], [36, 9, oneGas(flipY(SOUTH))]],
      wall: (x, y) => Math.abs(x + y - 63) < 4 + wobble(x, y, 81) && Math.abs(x - y) < 27,
      blobs: [[23, 23, 2.4], [51, 5, 1.6], [5, 51, 1.6]],
    },
    hollow: {
      name: 'Twin Hollow', bloom: ['#d7a6ff', '#8ff0e0'], note: 'Two bases behind one gate. Build up safely, then break out.', seed: 97,
      ground: [[72, 88, 112], [100, 116, 136]], tint: [96, 68, 128], rock: [88, 78, 116], top: [126, 104, 164],
      bases: [[11, 52, WEST], [11, 32, oneGas(WEST)], [38, 53, oneGas(SOUTH)]],
      wall(x, y) {
        const w = wobble(x, y, 97) * 0.5;
        return (Math.abs(x - 26 - w) < 1.6 && y > 19 && Math.abs(y - 42) > 4) || (Math.abs(y - 20 - w) < 1.6 && x < 27);
      },
      blobs: [],
    },
    meadow: {
      name: 'Four Meadows', corners: true, art: 'flats', bloom: ['#fff6dc', '#ffe066', '#ffb3cf'], note: 'Room for four. Open fields, so watch every side.', seed: 119,
      ground: [[104, 148, 56], [142, 180, 70]], tint: [162, 142, 84], rock: [132, 122, 104], top: [152, 188, 80],
      bases: [[10, 53, WEST], [29, 55, oneGas(SOUTH)]], next: [[10, 10, flipY(WEST)], [9, 29, oneGas(WEST)]],
      wall: () => false,
      blobs: [[20, 43, 2.4], [31.5, 37, 1.8]],
    },
    gates: {
      name: 'Four Gates', corners: true, art: 'ember', bloom: ['#ffc46b'], note: 'Room for four. Each base has one gate, and golden gems wait outside it.', seed: 137,
      ground: [[118, 104, 50], [156, 136, 64]], tint: [124, 84, 52], rock: [116, 98, 92], top: [186, 122, 52],
      bases: [[10, 53, WEST], [31, 55, { ore: [[-4, 6], [-2, 7], [0, 6], [2, 7], [-6, 5], [4, 6]], gas: [], rich: true }]], next: [[10, 10, flipY(WEST)], [9, 31, { ore: [[-8, -4], [-8, -2], [-9, 0], [-8, 2], [-8, 4], [-7, -5]], gas: [], rich: true }]],
      wall(x, y) {
        const dy = 63 - y, d = K.hyp(x, dy), a = K.atan2(dy, x) * 180 / Math.PI;
        return Math.abs(d - 22) < 1.5 && Math.abs(a - 45) > 10.5;
      },
      blobs: [[31.5, 31.5, 3]],
    },
  };

  K.makeMap = function (id) {
    const def = K.MAPS[id], wall = new Uint8Array(N * N), s = def.seed, sides = def.corners ? [0, 1, 2, 3] : [0, 1];
    // The same cell for each side: turned a quarter at a time with corners, a half without.
    const turned = (x, y) => (def.corners ? [[x, y], [y, N - 1 - x], [N - 1 - x, N - 1 - y], [N - 1 - y, x]] : [[x, y], [N - 1 - x, N - 1 - y]]);
    const half = (x, y) => {
      if (def.wall(x, y)) return true;
      return def.blobs.some(([bx, by, r]) => K.hyp(x - bx, y - by) < r * (0.72 + 0.56 * K.noise(x * 0.45, y * 0.45, s)));
    };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++)
      if (turned(x, y).some(([a, b]) => half(a, b))) wall[y * N + x] = 1;

    const bases = [];
    for (const side of sides) for (const [i, [cx, cy, lay]] of (side % 2 && def.next || def.bases).entries()) {
      const rect = (x, y, w, h) => (side > (def.corners ? 1 : 0) ? { tx: N - x - w, ty: N - y - h, w, h } : { tx: x, ty: y, w, h });
      const core = rect(cx - 2, cy - 1, 4, 3);
      bases.push({
        side, main: i === 0, rich: !!lay.rich, ...core, x: (core.tx + 2) * K.TILE, y: (core.ty + 1.5) * K.TILE,
        ore: lay.ore.map(([x, y]) => rect(cx + x, cy + y, 2, 1)),
        gas: lay.gas.map(([x, y]) => rect(cx + x, cy + y, 2, 2)),
      });
    }
    // Keep every base site and its mining lanes clear, without breaching the main walls.
    for (const b of bases) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++)
      if (K.hyp(x - b.tx - 1.5, y - b.ty - 1) < 10.5 && !turned(x, y).some(([a, b]) => def.wall(a, b))) wall[y * N + x] = 0;
    return { id, def, art: def.art || id, wall, bases };
  };
})(globalThis.K);
