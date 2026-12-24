// Pathfinding. One distance field per destination is shared by every unit going there.
(function (K) {
  const N = K.N, T = K.TILE, INF = 1e9;
  const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];

  K.Nav = class {
    constructor(wall) {
      this.blk = Uint8Array.from(wall); // number of things blocking each cell
      this.fields = new Map();
      this.comp = null;
    }
    changed() { this.fields.clear(); this.comp = null; }
    block(r, by) {
      for (let y = r.ty; y < r.ty + r.h; y++) for (let x = r.tx; x < r.tx + r.w; x++) this.blk[y * N + x] += by;
      this.changed();
    }
    free(cx, cy) { return cx >= 0 && cy >= 0 && cx < N && cy < N && !this.blk[cy * N + cx]; }
    freeAt(x, y) { return this.free(Math.floor(x / T), Math.floor(y / T)); }

    // Connected areas, so an unreachable click becomes the nearest reachable spot.
    area(cx, cy) {
      if (!this.comp) {
        const c = this.comp = new Int16Array(N * N), st = [];
        let id = 0;
        for (let i = 0; i < N * N; i++) {
          if (c[i] || this.blk[i]) continue;
          c[i] = ++id; st.push(i);
          while (st.length) {
            const j = st.pop(), x = j % N, y = (j / N) | 0;
            for (let k = 0; k < 4; k++) {
              const nx = x + DX[k], ny = y + DY[k], n = ny * N + nx;
              if (this.free(nx, ny) && !c[n]) { c[n] = id; st.push(n); }
            }
          }
        }
      }
      return this.comp[cy * N + cx];
    }
    nearest(x, y, ok) {
      const cx = Math.max(0, Math.min(N - 1, Math.floor(x / T))), cy = Math.max(0, Math.min(N - 1, Math.floor(y / T)));
      if (ok(cx, cy)) return [cx, cy];
      for (let r = 1; r < N; r++) {
        let best = null, bd = INF;
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx += Math.abs(dy) === r ? 1 : 2 * r) {
          const nx = cx + dx, ny = cy + dy, d = dx * dx + dy * dy;
          if (d < bd && this.free(nx, ny) && ok(nx, ny)) { best = [nx, ny]; bd = d; }
        }
        if (best) return best;
      }
      return null;
    }
    nearestFree(x, y) {
      const c = this.nearest(x, y, (a, b) => this.free(a, b));
      return c ? { x: (c[0] + 0.5) * T, y: (c[1] + 0.5) * T } : { x, y };
    }
    // A reachable point as close as possible to (x, y), for a unit standing at (ux, uy).
    reachable(ux, uy, x, y) {
      const from = this.nearestFree(ux, uy), a = this.area(Math.floor(from.x / T), Math.floor(from.y / T));
      const cx = Math.floor(x / T), cy = Math.floor(y / T);
      if (this.free(cx, cy) && this.area(cx, cy) === a) return { x, y };
      const c = this.nearest(x, y, (p, q) => this.free(p, q) && this.area(p, q) === a);
      return c ? { x: (c[0] + 0.5) * T, y: (c[1] + 0.5) * T } : { x: ux, y: uy };
    }

    // Dijkstra outward from a rectangle, using a ring of cost buckets.
    field(r) {
      const key = r.tx + ',' + r.ty + ',' + r.w + ',' + r.h;
      let f = this.fields.get(key);
      if (f) return f;
      if (this.fields.size > 240) this.fields.delete(this.fields.keys().next().value);
      f = new Int32Array(N * N).fill(INF);
      const B = Array.from({ length: 16 }, () => []);
      let count = 0;
      for (let y = r.ty; y < r.ty + r.h; y++) for (let x = r.tx; x < r.tx + r.w; x++) { f[y * N + x] = 0; B[0].push(y * N + x); count++; }
      for (let d = 0; count > 0; d++) {
        const b = B[d & 15];
        while (b.length) {
          const i = b.pop(); count--;
          if (f[i] !== d) continue;
          const x = i % N, y = (i / N) | 0;
          for (let k = 0; k < 8; k++) {
            const nx = x + DX[k], ny = y + DY[k];
            if (!this.free(nx, ny)) continue;
            if (k > 3 && (!this.free(nx, y) || !this.free(x, ny))) continue;
            const n = ny * N + nx, nd = d + (k > 3 ? 14 : 10);
            if (nd < f[n]) { f[n] = nd; B[nd & 15].push(n); count++; }
          }
        }
      }
      this.fields.set(key, f);
      return f;
    }
    // Can something about 18px wide go straight from a to b? Cells of rect (the target itself) are ignored.
    clear(x0, y0, x1, y1, rect) {
      const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy);
      if (d < 1) return true;
      const n = Math.ceil(d / 9), ox = -dy / d * 9, oy = dx / d * 9;
      for (let i = 1; i <= n; i++) {
        const x = x0 + dx * i / n, y = y0 + dy * i / n;
        for (const s of [1, -1]) {
          const cx = Math.floor((x + ox * s) / T), cy = Math.floor((y + oy * s) / T);
          if (this.free(cx, cy)) continue;
          if (rect && cx >= rect.tx && cy >= rect.ty && cx < rect.tx + rect.w && cy < rect.ty + rect.h) continue;
          return false;
        }
      }
      return true;
    }
    // The next point to walk to: as far down the field as we can see.
    next(x, y, rect) {
      const f = this.field(rect);
      let cx = Math.floor(x / T), cy = Math.floor(y / T), out = null;
      for (let i = 0; i < 12; i++) {
        let bx = -1, by = -1, bd = i ? f[cy * N + cx] : INF;
        if (!i && this.free(cx, cy)) bd = f[cy * N + cx];
        for (let k = 0; k < 8; k++) {
          const nx = cx + DX[k], ny = cy + DY[k];
          if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
          if (k > 3 && this.free(cx, cy) && (!this.free(nx, cy) || !this.free(cx, ny))) continue;
          const v = f[ny * N + nx];
          if (v < bd) { bd = v; bx = nx; by = ny; }
        }
        if (bx < 0) break;
        const px = (bx + 0.5) * T, py = (by + 0.5) * T;
        if (out && !this.clear(x, y, px, py, rect)) break;
        out = { x: px, y: py };
        cx = bx; cy = by;
        if (bd === 0) break;
      }
      return out;
    }
  };
})(globalThis.K);
