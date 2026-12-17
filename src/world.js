// Everything you can see and bump into. Buildings are placed by x / z;
// each one adds its drawing to the sketch and its shape to `solids`.
import * as THREE from "three";
import { Sketch, lettering, LiveStrokes, U } from "./ink.js";
import { Blocks, SIZE, TALL } from "./blocks.js";
import { Sky } from "./sky.js";

export const SPAWN = { x: -1, z: -4 };            // above the welcome, with the internship statues in view (see `zoom` in input.js)
const HUB = { x: 0, z: 5 };                       // where the paths meet

export function buildWorld(content, scene) {
  const s = new Sketch(), solids = [], places = [], captions = [], islands = [];

  // ── helpers ──────────────────────────────────────────────
  const block = (x, y, z, w, h, d) => solids.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: y, top: y + h });
  const box = (x, y, z, w, h, d, o) => { s.box(x, y, z, w, h, d, o); block(x, y, z, w, h, d); };
  const post = (x, z, r, y0, top) => solids.push({ x, z, r, y0, top });
  const wallText = (t, x, y, z, h, max) => { const m = lettering(t, h, max); m.position.set(x, y, z + 0.03); scene.add(m); };
  const floorText = (t, x, z, h, max, weight) => { const m = lettering(t, h, max, weight); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.04, z); m.renderOrder = 1; scene.add(m); for (let q = 1.1 - max / 2; q < max / 2; q += 2.2) taken.push([x + q, z, 1.5]); };
  const ring = (x, z, r) => {
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 0.62) / 12 * 6.283; s.line([x + Math.cos(a) * r, 0.04, z + Math.sin(a) * r], [x + Math.cos(b) * r, 0.04, z + Math.sin(b) * r], 0.06); }
  };
  // A round bar between any two points.
  const rod = (a, b, ra, rb, n = 10) => {
    const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A).normalize(), P = new THREE.Vector3(0, 1, 0).cross(D).normalize(), Q = D.clone().cross(P), v = [], ids = [...Array(n).keys()];
    for (const [c, R] of [[a, ra], [b, rb]]) ids.forEach(i => { const p = Math.cos(i / n * 6.283) * R, q = Math.sin(i / n * 6.283) * R; v.push([c[0] + P.x * p + Q.x * q, c[1] + P.y * p + Q.y * q, c[2] + P.z * p + Q.z * q]); });
    s.solid(v, [ids, ids.map(i => i + n), ...ids.map(i => [i, (i + 1) % n, n + (i + 1) % n, n + i])], { w: 0.04 });
  };
  // Clouds of leaves: `lobes` are balls (across, up, forward, radius), `k` the size of a leaf. Only pen marks: a blank
  // shape hides what's behind it, and the marks thin out on the lit side and crowd together in the shade.
  const lit = (a, b, c) => a * -0.42 + b * 0.84 + c * 0.34;
  const foliage = (x, z, k, lobes) => {
    const cast = [];
    for (const [lx, ly, lz, R] of lobes) {
      const ball = (b, a, q) => [x + lx + Math.cos(b) * Math.cos(a) * q, ly + Math.sin(b) * q, z + lz + Math.cos(b) * Math.sin(a) * q], at = (i, j) => ball(-1.571 + i * 0.5236, j * 0.6283, R * 0.93);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 10; j++) s.poly(i ? [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)] : [at(1, j), at(1, j + 1), at(0, 0)], -1, [0, 1, 0]);
      for (let j = 0; j < 12; j++) cast.push(ball(0, j * 0.5236, R), ball(0.7, j * 0.5236, R));
      const n = Math.round(150 * R * R / k / k);
      for (let i = 0; i < n; i++) {
        const v = 1 - (i + 0.5) / n * 1.9, b = Math.asin(Math.max(-1, v)), a = i * 2.39996 + s.rand() * 0.5, l = lit(Math.cos(b) * Math.cos(a), v, Math.cos(b) * Math.sin(a));
        const p = ball(b, a, R);
        if (s.rand() < 0.2 + l * 0.75) continue;                                       // sunlit side stays mostly paper
        if (lobes.some(o => o[0] !== lx && Math.hypot(p[0] - x - o[0], p[1] - o[1], p[2] - z - o[2]) < o[3] * 0.95)) continue;
        for (let m = l < 0.1 ? 2 : 1; m > 0; m--) {                                      // a leaf: one small curl
          const t = s.rand() * 6.283, e = (0.065 + s.rand() * 0.06) / R * k, o = (f, g) => ball(b + Math.sin(t + f) * e * g, a + Math.cos(t + f) * e * g / Math.max(0.3, Math.cos(b)), R * (1 + s.rand() * 0.06));
          s.path([o(0, 1.2), o(0.8, 1), o(1.6, 0.95), o(2.4, 1), o(3.2, 1.2)], 0.034);
        }
      }
    }
    s.shadow(cast);
  };
  // What stands on a job's plinth, by its `gear`.
  const EXHIBIT = {
    nozzle(x, y, z) { [[0.85, 0], [0.74, 0.4], [0.52, 0.85], [0.18, 1.35], [0.38, 1.65], [0.38, 2.15]].forEach(([r, h], i, a) => a[i + 1] && s.prism(12, x, y + h, z, r, a[i + 1][0], a[i + 1][1] - h, { w: 0.04 })); },
    fan(x, y, z) {                                         // the same engine as in gear.js: level, with the guide vanes close behind the rotor
      const K = 2, c = y + 1.5, n = 10, ids = [...Array(n).keys()], C = Math.cos(0.75), S = -Math.sin(0.75);
      const at = (u, v, f) => { f = f * K + 0.35; return [x + u * K * C + f * S, c + v * K, z - u * K * S + f * C]; };   // across, up, forward
      const ring = (r, f) => ids.map(i => at(Math.cos(i / n * 6.283) * r, Math.sin(i / n * 6.283) * r, f));
      const hub = (f0, r0, f1, r1) => s.solid([...ring(r0, f0), ...(r1 ? ring(r1, f1) : [at(0, 0, f1)])],
        [ids, ...(r1 ? [ids.map(i => i + n)] : []), ...ids.map(i => r1 ? [i, (i + 1) % n, n + (i + 1) % n, n + i] : [i, (i + 1) % n, n])], { w: 0.04 });
      const blades = (count, r, chord, twist, f, w) => {
        for (let i = 0; i < count; i++) {
          const a = i / count * 6.283, A = Math.cos(a), B = Math.sin(a), p = [];
          for (const [q, wide, sweep] of [[0.2, 0.6, 0], [0.55, 1, 0.02], [1, 0.55, 0.13]]) for (const e of [-1, 1]) {
            const u = r * q, v = e * chord * wide + sweep; p.push(at(u * A - v * B, u * B + v * A, f + e * chord * wide * twist * (1.2 - q * 0.6)));
          }
          s.poly([p[0], p[1], p[3], p[2]], -1, [S, 0, C]); s.poly([p[2], p[3], p[5], p[4]], -1, [S, 0, C]); s.path([p[0], p[2], p[4], p[5], p[3], p[1]], w);
        }
      };
      rod([x + S * -0.8, y, z + C * -0.8], at(0, 0, -0.55), 0.16, 0.12);
      hub(-0.9, 0.07, -0.55, 0.2); hub(-0.55, 0.2, -0.05, 0.17); hub(0.05, 0.16, 0.3, 0);
      blades(10, 0.58, 0.035, -1.9, -0.27, 0.04); blades(9, 0.68, 0.085, 1.1, 0, 0.055);
    },
    hypersonic(x, y, z) {
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = (r, h) => [x + a * r, y + h, z + b * r], f = [p(0.24, 0.1), p(0.8, 0.1), p(0.7, 0.4), p(0.24, 0.95)]; s.poly(f, 0, [b, 0, a]); s.path(f, 0.05, true); }
      s.prism(10, x, y, z, 0.27, 0.27, 1.5, { w: 0.04 }); s.prism(10, x, y + 1.5, z, 0.27, 0, 1.2, { w: 0.04 }); s.prism(10, x, y + 1.2, z, 0.28, 0.28, 0.16, { tone: 2, edges: false, shadow: false });
    },
  };
  // What a click lands on. Everything solid that was added since the last claim belongs to `id`;
  // `picks` holds the things you can click but not bump into.
  const picks = []; let claimed = 0;
  const claim = id => { for (; claimed < solids.length; claimed++) solids[claimed].id = id; };
  const sign = (id, x, z, h, max) => { const w = Math.min(max, content[id].sign.length * h * 0.5) / 2; floorText(content[id].sign, x, z, h, max); picks.push({ id, x0: x - w, x1: x + w, z0: z - h * 0.6, z1: z + h * 0.6, y0: 0, top: 0.1 }); };
  // A spot on the ground that offers to open a page. `front` is the z of whatever it stands
  // in front of, so every circle keeps the same gap.
  const GAP = 0.75;
  const place = (id, label, x, front, opts = {}) => { const size = opts.small ? 0.9 : 1.25, z = front + GAP + size; ring(x, z, size); picks.push({ id, x, z, r: size, y0: 0, top: 0.1 }); places.push({ id, label, x, z, r: size + 0.65, ...opts }); };

  const pathTo = (x, z, bend = 2) => {
    const x0 = HUB.x, z0 = HUB.z, dx = x - x0, dz = z - z0, len = Math.hypot(dx, dz), n = Math.floor(len / 1.75);
    for (let i = 2; i < n; i++) {
      const t = i / n, k = Math.sin(t * Math.PI) * bend, px = x0 + dx * t - dz / len * k, pz = z0 + dz * t + dx / len * k;
      if (Math.abs(px) < 9.6 && pz > -2.2 && pz < 3.2) continue;      // keep the welcome clear
      if (solids.some(c => !c.r && px > c.x0 - 0.5 && px < c.x1 + 0.5 && pz > c.z0 - 0.5 && pz < c.z1 + 0.5)) continue;
      if (places.some(q => Math.hypot(q.x - px, q.z - pz) < 1.9)) continue;
      const c = Math.cos(t * Math.PI) * Math.PI * bend / len, hx = (dx - dz * c) / len, hz = (dz + dx * c) / len, l = 0.5 / Math.hypot(hx, hz);   // a dash along the curve
      s.line([px - hx * l, 0.03, pz - hz * l], [px + hx * l, 0.03, pz + hz * l], 0.05);
      taken.push([px, pz, 1]);
    }
  };
  const taken = [];

  // ── ground ───────────────────────────────────────────────
  const island = (cx, cz, reach, n, depth) => {            // reach: how far the land goes, at even steps clockwise from the right
    const r = [...Array(n)].map((_, i) => { const a = i / n * 6.283; const u = i / n * reach.length, k = Math.floor(u), f = (1 - Math.cos((u - k) * 3.1416)) / 2, R = reach[k] + (reach[(k + 1) % reach.length] - reach[k]) * f; return [a, R * (1 + 0.02 * Math.sin(5 * a))]; });
    const at = (k, y, j) => r.map(([a, q], i) => [cx + Math.cos(a) * q * k, y - (j ? s.rand() * j : 0), cz + Math.sin(a) * q * k]);
    const top = at(1, 0), mid = at(0.93, -depth * 0.4, depth * 0.12), low = at(0.6, -depth, depth * 0.3);
    s.poly([[cx, 0, cz], ...top, top[0]], 0, [0, 1, 0]);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, am = r[i][0] + 3.1416 / n, nrm = [Math.cos(am), -0.35, Math.sin(am)];
      s.poly([top[i], top[j], mid[j], mid[i]], 0, nrm); s.poly([mid[i], mid[j], low[j], low[i]], 0, nrm);
      s.line(top[i], top[j], 0.1); s.line(top[i], mid[i], 0.05); s.line(mid[i], mid[j], 0.05); s.line(mid[i], low[i], 0.05); s.line(low[i], low[j], 0.05);
    }
    islands.push(top.map(p => [p[0], p[2]]));
  };
  island(0, -3, [34, 31, 30, 27, 29, 34, 42, 43, 38, 32, 33, 40.5], 36, 7);
  const islet = [33.5, 11.9];
  island(...islet, [3.6], 9, 4);

  // ── the name, where you land ─────────────────────────────
  floorText(content.welcome, 0, -0.4, 2.5, 18, 400);
  floorText(content.tagline, 0, 2.1, 0.75, 13, 400);

  // ── About: a magical tree ────────────────────────────────
  // After the Nanotale tree: a dark trunk spiralling up out of its roots, under wide white layers of leaves stacked
  // like a pyramid, with lanterns and stars hanging on threads and sparks circling (see `update`).
  // Everything is placed by: across, back (as first seen on screen), and up.
  const tree = [14, 8];
  {
    const [x, z] = tree, put = (u, v, y) => [x + u * 0.878 - v * 0.479, y, z - u * 0.479 - v * 0.878];
    const limb = (pts, n, m, grain) => {                     // a bending, tapering branch through [across, back, up, thickness]
      const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...put(...p)))), f = curve.computeFrenetFrames(n);
      const way = (k, j) => { const c = Math.cos(j / m * 6.283), d = Math.sin(j / m * 6.283), N = f.normals[k], B = f.binormals[k]; return [N.x * c + B.x * d, N.y * c + B.y * d, N.z * c + B.z * d]; };
      const thick = [], rings = [...Array(n + 1)].map((_, k) => {
        const p = curve.getPointAt(k / n), e = curve.getUtoTmapping(k / n) * (pts.length - 1), q = Math.min(pts.length - 2, Math.floor(e)), r = pts[q][3] + (pts[q + 1][3] - pts[q][3]) * (e - q); thick.push(r);
        return [...Array(m)].map((_, j) => { const o = way(k, j); return [p.x + o[0] * r, Math.max(0, p.y + o[1] * r), p.z + o[2] * r]; });
      });
      for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) { const g = (j + 1) % m, o = way(k, j + 0.5); s.poly([rings[k][j], rings[k][g], rings[k + 1][g], rings[k + 1][j]], lit(...o) > 0.12 ? -1 : 2, o); }
      for (let j = 0; j < m; j++) for (let k = 0; k < n; k += 2) if (s.rand() < grain && (thick[k] > 0.2 || j % 4 === 0)) s.line(rings[k][j], rings[Math.min(n, k + 2)][j], 0.045, 0);      // the grain of the bark
      for (let k = 0; k < n; k += 4) s.shadow([...rings[k], ...rings[Math.min(n, k + 4)]]);
    };
    const round = 60, up = 16, top = 3.4;
    // height, how thick, how far the ridges stick out, how narrow they are
    const shape = [[0, 0.95, 2, 2.8], [0.2, 0.9, 1.2, 2.2], [0.6, 0.8, 0.55, 1.6], [1.3, 0.66, 0.28, 1.1], [2.3, 0.56, 0.2, 1], [top, 0.72, 0.16, 1]];
    const skin = [...Array(up + 1)].map((_, k) => {
      const y = top * (k / up) ** 1.5, i = Math.min(4, shape.findLastIndex(q => q[0] <= y)), f = (y - shape[i][0]) / (shape[i + 1][0] - shape[i][0]), [, R, out, thin] = shape[i].map((v, q) => v + (shape[i + 1][q] - v) * f), sway = 0.28 * Math.sin(y * 1.9);
      return [...Array(round)].map((_, j) => { const a = j / round * 6.283 + 0.3 + y * 0.95, q = R + out * ((1 + Math.cos(j / round * 31.416)) / 2) ** thin * (y < 0.4 ? 0.82 + 0.18 * Math.sin(Math.round(j / 12) * 2.3) : 1); return put(Math.cos(a) * q + sway, -Math.sin(a) * q, y); });
    });
    for (let k = 0; k < up; k++) for (let j = 0; j < round; j++) {
      const g = (j + 1) % round, q = [skin[k][j], skin[k + 1][j], skin[k + 1][g], skin[k][g]], u = q[1].map((v, i) => v - q[0][i]), v = q[3].map((w, i) => w - q[0][i]);
      s.poly(q, k > 0 && Math.cos((j + 0.5) / round * 31.416) < 0.25 ? 2 : -1, [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);      // dark bark, with a pale ridge winding round it
    }
    for (let j = 0; j < round; j++) for (let k = 0; k < up; k += 2) if (s.rand() > (j % 12 ? 0.5 : 0)) s.line(skin[k][j], skin[k + 2][j], j % 12 ? 0.035 : 0.05, 0);      // the grain of the bark
    for (let j = 0; j < round; j++) s.line(skin[0][j], skin[0][(j + 1) % round], 0.07, 0);
    s.shadow(skin.flat());

    const base = 0.28 * Math.sin(top * 1.9);
    // A layer of leaves: small clumps heaped up in the middle, left as bare paper. Only leafy edges are drawn, over a ragged black underside.
    const layer = (u, v, y, w, R) => {
      const flat = 0.75, n = Math.round(5 + w * R * 6), W = w + R * 0.35, D = R * 0.95, lobes = [];
      for (let i = 0; i < n; i++) { const q = Math.sqrt((i + 0.3) / n), a = i * 2.39996 + 0.5; lobes.push([u + Math.cos(a) * q * W, v + Math.sin(a) * q * D, y + (1 - q * q) * R * 0.5 + s.rand() * 0.12, R * (0.58 - 0.2 * q) * (0.85 + s.rand() * 0.3)]); }
      const fringe = [...Array(64)].map((_, i) => { const a = i / 64 * 6.283, q = (i % 2 ? 1.03 + s.rand() * 0.16 : 0.97) + 0.05 * Math.sin(i * 0.59); return put(u + Math.cos(a) * (W + 0.15) * q, v + Math.sin(a) * (D + 0.12) * q, y - R * 0.26 - (i % 2) * 0.06); });
      s.poly([put(u, v, y - R * 0.26), ...fringe, fringe[0]], 2, [0, -1, 0]);
      for (const [U, V, Y, Q] of lobes) {
        const ball = (b, a, k = 1) => [U + Math.cos(b) * Math.cos(a) * Q * 1.2 * k, V + Math.cos(b) * Math.sin(a) * Q * k, Y + Math.sin(b) * Q * flat * k], at = (i, j) => put(...ball(-1.571 + i * 0.5236, j * 0.6283, 0.95));
        for (let i = 0; i < 6; i++) for (let j = 0; j < 10; j++) s.poly([at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], -1, [0, 1, 0]);
        for (let i = 0, N = Math.round(170 * Q); i < N; i++) {
          const h = 1 - (i + 0.5) / N * 1.6, b = Math.asin(h), a = i * 2.39996 + s.rand() * 0.5, o = ball(b, a), edge = Math.abs(h * 0.8 - Math.cos(b) * Math.sin(a) * 0.6) < 0.3, low = h < -0.05;      // `edge`: the outline, as first seen
          if (s.rand() > (edge ? 0.75 : low ? 0.7 : 0.1)) continue;
          if (lobes.some(l => l[0] !== U && Math.hypot((o[0] - l[0]) / 1.2, o[1] - l[1], (o[2] - l[2]) / flat) < l[3] * 0.95)) continue;
          const lean = (s.rand() - 0.5) * 1.4, e = (0.1 + s.rand() * 0.05) / Q, out = 1.15 + s.rand() * 0.2, leaf = [put(...ball(b, a - e, 0.98)), put(...ball(b - 0.12 + lean * 0.3, a + lean * 0.35, out)), put(...ball(b, a + e, 0.98))];      // one pointed leaf, sticking out
          s.poly(leaf, low && s.rand() < 0.55 ? 2 : -1, [0, 1, 0]); s.path(leaf, 0.04);
        }
      }
      s.shadow(lobes.flatMap(([U, V, Y, Q]) => [0, 1, 2, 3, 4, 5].map(i => put(U + Math.cos(i * 1.047) * Q, V + Math.sin(i * 1.047) * Q, Y))));
      picks.push({ id: "about", x: put(u, v)[0], z: put(u, v)[2], r: (w + R) * 0.7, y0: y - R * 0.6, top: y + R * 0.6 });
    };
    // where each layer is, how wide, how plump, and how thick its branch is
    for (const [u, v, y, w, R, thick] of [[-2.8, 0, 4.2, 1.8, 1.05, 0.34], [2.9, 0.1, 4.4, 1.7, 1, 0.34], [-1.6, 1.1, 5.2, 1.6, 1.05, 0.3], [1.7, 1.1, 5.4, 1.5, 1, 0.3], [0, 1.2, 6.4, 1.1, 1.05, 0.3]]) {
      limb([[base * 0.6, 0, top - 0.8, thick * 1.2], [base + Math.sign(u) * 0.3, 0.1, top + 0.1, thick], [base + (u - base) * 0.55, v * 0.6, y - 0.75, thick * 0.6], [u, v, y - 0.2, thick * 0.3]], 14, 9, 0.8);
      layer(u, v, y, w, R);
    }
    for (const [from, mid, u, v, y] of [[[-1.1, -0.5], [-2.7, -0.7, 0.6], -2.9, -1, 2], [[1.1, -0.4], [3.1, -0.5, 0.7], 3.3, -0.7, 2.1]]) {      // a young one growing from a root on each side
      limb([[...from, 0.25, 0.2], [...mid, 0.13], [u - Math.sign(u) * 0.25, v, y - 0.5, 0.09], [u, v, y, 0.05]], 14, 7, 0.8); layer(u, v, y, 0.55, 0.55);
    }
    [[-4.2, -0.3, 3.8, 1], [-3.5, -0.6, 3.7, 1.5], [-2.7, -0.5, 3.7, 0.8], [-1.9, -0.6, 3.7, 1.3], [1.7, -0.5, 3.9, 1.5], [2.4, -0.6, 3.9, 0.9], [3.3, -0.5, 3.9, 1.3], [4.1, -0.2, 4, 1.8], [4.5, 0.2, 4.1, 0.9]].forEach(([u, v, y, l], i) => {      // lanterns and stars on threads
      const Y = y - l - 0.45, p = (a, b, c) => put(u + a, v + b, Y + c); s.line(put(u, v, y), p(0, 0, 0.2), 0.03, 0);
      if (i % 3) return s.solid([p(0, 0, 0.24), p(0, 0, -0.2), p(0.14, 0, 0), p(0, 0.14, 0), p(-0.14, 0, 0), p(0, -0.14, 0)], [0, 1, 2, 3].flatMap(k => [[0, 2 + k, 2 + (k + 1) % 4], [1, 2 + k, 2 + (k + 1) % 4]]), { tone: -1, w: 0.05, shadow: false });
      for (const [c, d] of [[1, 0], [0, 1]]) { const tip = k => { const q = k % 2 ? 0.08 : 0.28, b = k * 0.7854; return p(Math.cos(b) * q * c, Math.cos(b) * q * d, Math.sin(b) * q); }; for (let k = 0; k < 8; k += 2) s.poly([p(0, 0, 0), tip(k + 7), tip(k), tip(k + 1)], 2, [d, 0, c]); }
    });
    post(x, z, 1.15, 0, 3.4);
    sign("about", x + 4, z + 5.2, 1.4, 6);
    place("about", content.about.sign, x, z + 2.8, { bend: 2.5 });
  }

  claim("about");

  // ── Projects: a rocket, half built. Finished at the bottom, bare frame in the middle,
  //    still only a drawing at the top. With an easel for each project ─
  {
    const x = 9, z = -17, R = 1.6, n = 14, zf = z + 2.9;
    const at = (i, q, y, m = n) => { const a = i / m * 6.283; return [x + Math.cos(a) * q, y, z + Math.sin(a) * q]; }, hoop = (q, y, w) => s.path([...Array(20)].map((_, i) => at(i, q, y, 20)), w, true);
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785, p = (q, y) => [x + Math.cos(a) * q, y, z + Math.sin(a) * q]; s.line(p(2.3, 0), p(1.5, 1.9), 0.09); }        // stand
    s.prism(n, x, 0.5, z, 1.05, 0.45, 1.2, { w: 0.045 });                                          // engine bell
    s.prism(n, x, 1.8, z, R, R, 3.8, { w: 0.045 }); s.prism(n, x, 4.7, z, R + 0.02, R + 0.02, 0.45, { tone: 2, edges: false, shadow: false });
    for (let i = 0; i < 4; i++) {                                                                  // fins
      const a = i * 1.5708, c = Math.cos(a), d = Math.sin(a), p = (q, y) => [x + c * q, y, z + d * q], f = [p(R, 1.9), p(R + 1.3, 1.3), p(R + 1.2, 2.3), p(R, 3.7)];
      s.poly(f, 0, [-d, 0, c]); s.path(f, 0.07, true);
    }
    s.prism(n, x, 5.6, z, 1, 1, 1.9, { w: 0.035 }); s.prism(n, x, 7.5, z, 1, 0.45, 0.4, { w: 0.035 });     // a tank, in view until the skin goes on
    for (const y of [6.3, 7, 7.7, 8.4]) hoop(R, y, 0.06);
    for (let i = 0; i < 10; i++) s.line(at(i, R, 5.6, 10), at(i, R, 8.4, 10), 0.045, 1);
    const ogive = u => [R * Math.sqrt(1 - u * u), 8.4 + u * 3.4], dash = (a, b) => s.line(a, b, 0.035, 0);
    for (let i = 0; i < 6; i++) for (let k = 0; k < 12; k += 2) { const [q, y] = ogive(k / 12), [p, Y] = ogive((k + 1.1) / 12); dash(at(i, q, y, 6), at(i, p, Y, 6)); }
    for (const u of [0.35, 0.7]) { const [q, y] = ogive(u); for (let i = 0; i < 20; i += 2) dash(at(i, q, y, 20), at(i + 1.1, q, y, 20)); }
    s.guide([x, 11.8, z], [x, 13, z], 0.8);
    post(x, z, R, 0.5, 8.4);

    const gx = x + 3.6, gz = z - 0.6, g = 0.55, top = 9.2, rows = 8;                                // the service tower
    for (const a of [-g, g]) for (const b of [-g, g]) s.line([gx + a, 0, gz + b], [gx + a, top, gz + b], 0.06, 1);
    for (let i = 0; i < rows; i++) { const q = i % 2 ? g : -g, y = i * top / rows, Y = y + top / rows; s.line([gx + q, y, gz + g], [gx - q, Y, gz + g], 0.035, 0); s.line([gx + g, y, gz + q], [gx + g, Y, gz - q], 0.035, 0); }
    for (const y of [5.5, 8.3]) s.box(gx - 0.75, y, gz, 2.7, 0.12, 1.3, { shadow: false });
    solids.push({ x0: gx - g, x1: gx + g, z0: gz - g, z1: gz + g, y0: 0, top });
    sign("projects", x + 5.2, zf + 2.2, 1.4, 6);
    place("projects", content.projects.sign, x, zf);

    claim("projects");
    const items = content.projects.items.slice(0, 6), gap = 4.1;
    items.forEach((p, i) => {
      const ex = x + (i - (items.length - 1) / 2) * gap, ez = -6.6, ew = 2.7, eh = 1.9, y = 1.05, f = ez + 0.08;
      for (const q of [-1, 1]) { s.line([ex + q * 1.05, 0, ez + 0.3], [ex + q * 0.85, y, ez], 0.09); s.line([ex + q * 0.4, y + eh, ez], [ex + q * 0.3, y + eh + 0.45, ez - 0.1], 0.09); } s.line([ex, 0, ez - 1], [ex, y + eh, ez], 0.08);
      s.box(ex, y, ez, ew, eh, 0.14); block(ex, 0, ez, ew, y + eh, 0.5);
      picture(p.sketch, ex, y + 0.5, f, 1.9, 1.2);
      wallText(p.name, ex, y + 0.24, f, 0.3, ew - 0.3);
      claim("project:" + i); place("project:" + i, p.name, ex, ez + 0.25, { small: true });
    });
  }
  function picture(kind, x, y, z, w, h) {
    const P = (u, v) => [x + (u - 0.5) * w, y + v * h, z], go = (pts, c) => s.path(pts.map(p => P(...p)), 0.04, c);
    const circle = (u, v, r, n = 10) => go([...Array(n)].map((_, i) => [u + Math.cos(i / n * 6.283) * r * h / w, v + Math.sin(i / n * 6.283) * r]), true);
    const rect = (a, b, c, d) => go([[a, b], [c, b], [c, d], [a, d]], true);
    if (kind === "chart") { go([[0, 1], [0, 0], [1, 0]]); go([[0.05, 0.15], [0.3, 0.45], [0.5, 0.32], [0.72, 0.7], [0.98, 0.95]]);[0.12, 0.34, 0.56, 0.78].forEach((u, i) => rect(u, 0, u + 0.12, 0.12 + i * 0.1)); }
    else if (kind === "game") { go([[0.08, 0.2], [0.02, 0.5], [0.16, 0.82], [0.84, 0.82], [0.98, 0.5], [0.92, 0.2], [0.74, 0.36], [0.26, 0.36]], true); go([[0.2, 0.6], [0.36, 0.6]]); go([[0.28, 0.48], [0.28, 0.72]]); circle(0.68, 0.54, 0.06, 6); circle(0.78, 0.67, 0.06, 6); }
    else if (kind === "phone") { rect(0.32, 0, 0.68, 1); go([[0.44, 0.92], [0.56, 0.92]]); rect(0.38, 0.5, 0.62, 0.82); go([[0.38, 0.38], [0.62, 0.38]]); go([[0.38, 0.26], [0.55, 0.26]]); }
    else if (kind === "robot") { rect(0.3, 0.1, 0.7, 0.75); circle(0.42, 0.5, 0.08, 7); circle(0.58, 0.5, 0.08, 7); go([[0.4, 0.26], [0.6, 0.26]]); go([[0.5, 0.75], [0.5, 0.95]]); go([[0.3, 0.4], [0.18, 0.25]]); go([[0.7, 0.4], [0.82, 0.25]]); }
    else if (kind === "airfoil") {
      go([[0.2, 0.5], [0.24, 0.62], [0.36, 0.69], [0.55, 0.64], [0.84, 0.44], [0.55, 0.44], [0.32, 0.42], [0.22, 0.45]], true);
      for (const [h, up] of [[0.98, 0.04], [0.8, 0.1], [0.28, -0.08], [0.1, -0.03]]) go([0, 0.15, 0.3, 0.45, 0.6, 0.75, 1].map(u => [u, h + up * Math.sin(u * 3.14) - (h > 0.5 ? 0.1 : 0.03) * u]));
    }
    else if (kind === "rocket") { go([[0.4, 0.22], [0.4, 0.7], [0.45, 0.9], [0.5, 1], [0.55, 0.9], [0.6, 0.7], [0.6, 0.22]], true); go([[0.4, 0.45], [0.28, 0.16], [0.4, 0.24]]); go([[0.6, 0.45], [0.72, 0.16], [0.6, 0.24]]); go([[0.4, 0.36], [0.6, 0.36]]); circle(0.5, 0.68, 0.07, 8); go([[0.44, 0.2], [0.47, 0.02], [0.5, 0.14], [0.53, 0.02], [0.56, 0.2]]); }
    else if (kind === "nozzle") { for (const q of [-1, 1]) { const e = (u, v) => [0.5 + q * u, v]; go([e(0.1, 1), e(0.1, 0.84), e(0.04, 0.74), e(0.1, 0.62), e(0.16, 0.46), e(0.2, 0.28)]); go([e(0.13, 0.2), e(0.15, 0)]); go([e(0.05, 0.2), e(0.06, 0.06)]); } go([[0.4, 1], [0.6, 1]]); go([[0.3, 0.28], [0.7, 0.28]]); }
    else if (kind === "mountain") { go([[0, 0.05], [0.3, 0.75], [0.45, 0.42], [0.65, 0.95], [1, 0.05]], true); circle(0.14, 0.8, 0.12, 9); }
    else { rect(0, 0, 1, 1); go([[0, 0.82], [1, 0.82]]);[0.05, 0.11, 0.17].forEach(u => circle(u, 0.91, 0.03, 5)); rect(0.07, 0.3, 0.45, 0.7); go([[0.54, 0.65], [0.92, 0.65]]); go([[0.54, 0.5], [0.92, 0.5]]); go([[0.54, 0.35], [0.75, 0.35]]); go([[0.07, 0.15], [0.92, 0.15]]); }
  }

  // ── Internships: a tall tower ────────────────────────────
  // Drawn from the front as one outline with two openings, then given depth. The strip
  // left between the openings is the band that sweeps across it.
  {
    const x = -10, z = -26, zf = z + 1.5, zb = z - 1.7, deep = 0.9;
    const P = (p, Z) => [x + p[0], p[1], Z];
    const body = [[-2.4, 0], [3.6, 0], [3.6, 0.4], [2.85, 0.75], [2.25, 1.4], [1.85, 2.3], [1.6, 3.4], [1.6, 6.3], [2.1, 7.2], [2.1, 10.3], [2.32, 10.45], [2.4, 10.7], [2.4, 14.1], [2.3, 14.5], [2, 14.65], [1.6, 14.5], [-1.45, 12.5], [-1.45, 11.3], [-1.6, 10.3], [-1.95, 9.4], [-2.4, 8.8]];
    const upper = [[-0.25, 9.6], [1.65, 10.3], [1.65, 7.4], [1.15, 6.6], [1.15, 5.45], [0.6, 5.65], [0.1, 6.05], [-0.25, 6.5]];
    const lower = [[-1.7, 0.7], [-1.7, 5.3], [-0.65, 6], [-0.3, 5.6], [0.2, 5.2], [0.95, 4.95], [0.95, 0.7]];
    const points = [...body, ...upper, ...lower], all = [body, upper, lower].map(l => l.map(p => new THREE.Vector2(...p)));
    for (const t of THREE.ShapeUtils.triangulateShape(all[0], all.slice(1))) s.poly(t.map(i => P(points[i], zf)), 0, [0, 0, 1]);
    for (const t of THREE.ShapeUtils.triangulateShape(all[0], [])) s.poly(t.map(i => P(body[i], zb)), 0, [0, 0, -1]);
    body.forEach((p, i) => {
      const q = body[(i + 1) % body.length], o = body[(i + body.length - 1) % body.length], turn = Math.atan2(q[1] - p[1], q[0] - p[0]) - Math.atan2(p[1] - o[1], p[0] - o[0]);
      s.poly([P(p, zf), P(q, zf), P(q, zb), P(p, zb)], 0, [q[1] - p[1], p[0] - q[0], 0]);
      s.line(P(p, zf), P(q, zf), i ? 0.07 : 0.1, 1); s.line(P(p, zb), P(q, zb), 0.06, 0);
      if (Math.abs(Math.sin(turn)) > 0.6) s.line(P(p, zf), P(p, zb), 0.06, 1);              // only real corners get a line
    });
    for (const [h, tone] of [[upper, 3], [lower, 1]]) {
      s.poly([h[h.length - 1], ...h.slice(0, -1)].map(p => P(p, zf - deep)), tone, [0, 0, 1]);
      h.forEach((p, i) => { const q = h[(i + 1) % h.length]; s.poly([P(p, zf), P(q, zf), P(q, zf - deep), P(p, zf - deep)], 0, [p[1] - q[1], q[0] - p[0], 0]); s.line(P(p, zf), P(q, zf), 0.06, 1); s.line(P(p, zf - deep), P(q, zf - deep), 0.035, 0); });
    }
    for (let i = 0; i < 6; i++) s.box(x - 0.4, 1.5 + i * 0.6, zf - deep + 0.2, 1.1, 0.3, 0.4, { shadow: false, w: 0.04 });                  // louvres
    s.path([P([-1.45, 11.75], zf), P([1.6, 13.75], zf), P([2, 13.9], zf), P([2.4, 13.4], zf), P([2.4, 13.4], zb)], 0.05);                    // the cap
    for (const [u, y0, y1] of [[-1.1, 8.2, 11.6], [-1.9, 2, 7.6], [0.5, 10.6, 12.6], [1.75, 11, 13.2], [-1, 6.9, 7.7]]) s.line(P([u, y0], zf), P([u, y1], zf), 0.03, 0);
    s.guide(P([-1.45, 12.5], zf), P([2, 14.75], zf), 1.6); s.guide(P([-2.4, 8.8], zf), P([-2.4, 12.4], zf), 1);
    s.shadow([zf, zb].flatMap(Z => body.map(p => P(p, Z))));
    block(x, 0, z - 0.1, 4.8, 14, zf - zb); block(x + 2.9, 0, z - 0.1, 1.4, 0.75, zf - zb);

    for (let i = 0; i < 4; i++) box(x - 0.6, 0, zf + (1.5 - i * 0.38) / 2, 3.6, 0.17 * (i + 1), 1.5 - i * 0.38, { shadow: false, w: 0.045 });      // steps up to the opening
    for (const [w, y, h] of [[2.7, 0, 0.7], [2.2, 0.7, 1.1]]) { box(x - 2.4 - w / 2, y, z - 0.1, w, h, 2.4); for (let v = 0.3; v < h; v += 0.3) s.line([x - 2.4 - w, y + v, z + 1.1], [x - 2.4, y + v, z + 1.1], 0.035, 0); }
    for (const [u, h] of [[-4.4, 5], [-3.9, 2.8], [-3.1, 3.6]]) s.line([x + u, 1.8, z - 0.3], [x + u, h, z - 0.3], 0.07, 1);                  // masts
    for (const [u, dz, q, h] of [[3.5, -1, 0.3, 4.4], [4.3, -0.4, 0.36, 5.4]]) { s.prism(6, x + u, 0, z + dz, q, q, h, { w: 0.045 }); s.prism(6, x + u, h, z + dz, q, 0, 0.9, { w: 0.045 }); s.line([x + u, h + 0.9, z + dz], [x + u, h + 1.7, z + dz], 0.04, 0); post(x + u, z + dz, q, 0, h); }
    sign("experience", x + 9.5, z + 8.5, 1.3, 6);
    place("experience", content.experience.sign, x + 1.5, z + 3);

    claim("experience");
    const jobs = content.experience.items.slice(0, 5).map((j, i) => [j, i]).reverse(), gap = 4.3, py = 1, pz = z + 7.9;     // oldest on the left
    jobs.forEach(([j, i], n) => {
      const px = x + (n - (jobs.length - 1) / 2) * gap;
      box(px, 0, pz, 2.3, py, 1.8); wallText(j.company, px, py / 2, pz + 0.9, 0.42, 2.1);
      if (EXHIBIT[j.gear]) { EXHIBIT[j.gear](px, py, pz); post(px, pz, 0.6, py, py + 2.2); }
      claim("job:" + i); place("job:" + i, j.company, px, pz + 0.9, { small: true });
    });
  }

  // ── School: BU's Center for Computing & Data Sciences ────
  // A wide louvred base with the tower stacked on its left. Boxes with upright fins
  // alternate with darker ones that hang out over them, wrapped in slanted fins.
  {
    const x = 26, z = -18, zf = z + 3;
    const fins = (x0, x1, y, h, Z, d, slant, gap, w) => {           // front face, then the right-hand side (mirrored, so they meet in a V)
      const lean = slant * h;
      for (const [len, at] of [[x1 - x0, (q, v) => [x1 - q, y + v * h, Z + d / 2]], [d, (q, v) => [x1, y + v * h, Z + d / 2 - q]]])
        for (let q = gap / 2 - lean; q < len; q += gap) {
          const a = lean ? Math.max(0, -q / lean) : 0, b = lean ? Math.min(1, (len - q) / lean) : 1;
          if (b - a > 0.08) s.line(at(q + lean * a, a), at(q + lean * b, b), w, 0);
        }
    };
    // left, right, bottom, height, pushed forward, depth, fins: 1 slanted, 0 upright
    for (const [l, r, y, h, dz, d, slanted] of [
      [-5.9, 5.8, 1, 1.7, 0, 6, 1], [-5.6, -1, 2.7, 0.9, -0.3, 5, 0], [-4.6, 0.2, 3.6, 2.1, -0.5, 4.8, 0], [-4.8, 0.6, 5.7, 1.4, 0.1, 5.4, 1],
      [-6.2, -1, 7.1, 1.9, 0.3, 5.4, 1], [-5.7, -1.4, 9, 0.5, -0.1, 4.6, 0], [-4.6, 0.2, 9.5, 2.1, -0.4, 4.8, 0]]) {
      const x0 = x + l, x1 = x + r;
      box((x0 + x1) / 2, y, z + dz, x1 - x0, h, d, { guide: slanted ? 1 : 0, w: slanted ? 0.075 : 0.06 });
      fins(x0, x1, y, h, z + dz, d, slanted ? 0.55 : 0, slanted ? 0.3 : 0.36, slanted ? 0.05 : 0.03);
      if (h > 1) for (let f = 1; f < Math.round(h / 0.65); f++) { const Y = y + f * h / Math.round(h / 0.65), F = z + dz + d / 2; s.line([x0, Y, F], [x1, Y, F], 0.035, 0); s.line([x1, Y, F], [x1, Y, F - d], 0.035, 0); }
    }
    box(x, 0, z - 0.1, 11, 1, 5.2); s.glass([x - 5.4, 0, zf - 0.485], [x + 5.4, 0, zf - 0.485], 1);                      // glassy ground floor, set back behind columns
    for (let i = 0; i < 7; i++) { const c = x - 5.6 + i * 1.85; s.line([c, 0, zf - 0.1], [c, 1, zf - 0.1], 0.08, 1); }
    box(x + 2.8, 2.7, z - 0.6, 4, 0.55, 3.6);                                                                            // pavilion on the terrace
    captions.push({ x0: x - 4.6, x1: x + 0.2, z0: z - 2.8, z1: z + 2, y: 11.6, text: content.education.building });
    sign("education", x - 3, zf + 2.2, 1.4, 6);
    place("education", content.education.sign, x + 2, zf);
  }

  claim("education");

  // ── Research: a wind tunnel ──────────────────────────────
  let spinner;
  {
    const x = -12, z = 15, y = 2.3, seg = (a, b, ra, rb) => { rod([x + a, y, z], [x + b, y, z], ra, rb, 16); solids.push({ x0: x + a, x1: x + b, z0: z - Math.min(ra, rb), z1: z + Math.min(ra, rb), y0: 0, top: y + (ra + rb) / 2 }); };
    for (const q of [-4.6, -1.9, 1.5, 4.9]) s.box(x + q, 0, z, 0.35, 1.5, 2);                       // saddles
    seg(-5.6, -5.2, 2.1, 1.95); seg(-5.2, -2.2, 1.95, 1); seg(1.8, 4.4, 1, 1.8); seg(4.4, 5.6, 1.8, 1.8);      // inlet, diffuser, fan housing
    box(x - 0.2, y - 1.2, z, 4, 2.4, 2.4, { guide: 1.3 });                                         // test section, with a wing in the window
    s.frame(x - 0.2, y - 0.75, z + 1.2, 3.2, 1.5); picture("airfoil", x - 0.2, y - 0.6, z + 1.21, 2.9, 1.2);
    s.poly([...Array(16)].map((_, i) => [x + 5.62, y + Math.cos(i / 16 * 6.283) * 1.72, z + Math.sin(i / 16 * 6.283) * 1.72]), 3, [1, 0, 0]);
    spinner = [x + 5.7, y, z, 1.6];
    for (const [dy, dz] of [[0.9, 0.9], [0, 1.5], [-0.8, 0.9]]) s.path([[x - 9, y + dy * 1.5, z + dz * 1.2], [x - 7.5, y + dy * 1.45, z + dz * 1.15], [x - 5.6, y + dy, z + dz]], 0.035);      // air going in
    sign("research", x - 2.6, z + 3.9, 1.4, 6);
    place("research", content.research.sign, x + 2.4, z + 1.8, { bend: -6 });
  }

  claim("research");

  // ── Leadership: two towers curved around a public fountain, after Toronto City Hall ─
  const plaza = [-26, 4];
  {
    const [x, z] = plaza, n = 8;
    const y0 = 2.5, y1 = 4.1;                              // two floors left blank all the way round, where the name goes
    const tower = (from, to, h, name) => {                   // angles in degrees: 0 is right, 90 is towards the camera
      const at = (i, out, y, off = 0) => { const t = i / n, a = (from + (to - from) * t) / 57.296, q = 4.3 + (out ? 0.5 + Math.sin(t * Math.PI) * 0.9 : 0) + off; return [x + Math.cos(a) * q, y, z + Math.sin(a) * q]; };
      const up = (p, w) => { for (const [a, b] of [[0, y0], [y1, h]]) s.line([p[0], a, p[2]], [p[0], b, p[2]], w, 0); };
      for (let i = 0; i < n; i++) {
        const j = i + 1, a = (from + (to - from) * (i + 0.5) / n) / 57.296, c = Math.cos(a), d = Math.sin(a), wall = (out, a, b) => [at(i, out, a), at(j, out, a), at(j, out, b), at(i, out, b)];
        for (const [a, b, tone] of [[0, y0, 0], [y0, y1, -1], [y1, h, 0]]) { s.poly(wall(0, a, b), tone, [-c, 0, -d]); s.poly(wall(1, a, b), tone, [c, 0, d]); } s.poly([at(i, 0, h), at(j, 0, h), at(j, 1, h), at(i, 1, h)], -1, [0, 1, 0]);
        for (const out of [0, 1]) { s.line(at(i, out, h), at(j, out, h), 0.075, 1); s.line(at(i, out, 0), at(j, out, 0), 0.09, 0); }
        for (let y = 0.9; y < h - 0.3; y += 0.8) if (Math.abs(y - 3.3) > 0.1) s.line(at(i, 0, y), at(j, 0, y), 0.03, 0);             // glass inside the curve
        for (const y of [y0, y1, (y1 + h) / 2]) s.line(at(i, 1, y), at(j, 1, y), 0.07, 0);                  // ribbed concrete outside
        if (i) up(at(i, 0, 0), 0.035); up(at(i + 0.5, 1, 0), 0.035); if (i) up(at(i, 1, 0), 0.035);
        s.shadow([at(i, 0, 0), at(j, 0, 0), at(i, 1, 0), at(j, 1, 0), at(i, 0, h), at(j, 0, h), at(i, 1, h), at(j, 1, h)]);
        const m = at(i + 0.5, 0, 0), o = at(i + 0.5, 1, 0); post((m[0] + o[0]) / 2, (m[2] + o[2]) / 2, 0.65, 0, h);
      }
      for (const i of [0, n]) {
        s.poly([at(i, 0, 0), at(i, 1, 0), at(i, 1, h), at(i, 0, h)], 0); s.line(at(i, 0, h), at(i, 1, h), 0.075, 1);
        for (const out of [0, 1]) { const p = at(i, out, 0); s.line(p, [p[0], h, p[2]], 0.075, 1); }
      }
      for (const out of [0, 1]) {                            // the name, inside and out, bent to follow the wall
        const m = lettering(name, 0.95, Infinity, 400), { width, height } = m.geometry.parameters, g = m.geometry = new THREE.PlaneGeometry(width, height, 24, 1), v = g.attributes.position, way = out ? 1 : -1, mid = n / 2;
        const a = at(mid - 0.5, out, 0), b = at(mid + 0.5, out, 0), per = Math.hypot(a[0] - b[0], a[2] - b[2]);      // wall length per step, in the middle
        for (let k = 0; k < v.count; k++) v.setXYZ(k, ...at(mid - way * v.getX(k) / per, out, (y0 + y1) / 2 + v.getY(k), way * 0.06));
        scene.add(m);
      }
    };
    const [first, second] = content.leadership.items;
    tower(160, 245, 7.6, second.company); tower(-65, 20, 10, first.company);
    s.prism(16, x, 0, z, 1.7, 2.1, 0.65, { w: 0.05 }); s.prism(16, x, 0.66, z, 1.85, 1.85, 0.01, { w: 0.035, shadow: false }); post(x, z, 2, 0, 0.65);      // the fountain
    s.prism(10, x, 0.65, z, 0.28, 0.2, 1, { w: 0.04, shadow: false }); s.prism(16, x, 1.65, z, 0.25, 1, 0.35, { w: 0.045 }); post(x, z, 0.6, 0.65, 2);
    sign("leadership", x - 4.4, z + 4.4, 1.2, 6);
    place("leadership", content.leadership.sign, x, z + 2.1);
  }

  claim("leadership");

  // ── Skills: a neat pile of blocks, and the rest lying about. They can all be pushed (blocks.js) ─
  let blocks;
  {
    const { pile, loose } = content.skills, W = Math.ceil(Math.sqrt(pile.items.length)), x = -29.5, z = -16, list = [];
    for (let row = 0; row < W; row++) for (let c = 0; c < 2 * (W - row) - 1 && list.length < pile.items.length; c++) list.push([pile.items[list.length], x + (c - (W - row - 1)) * SIZE, row * TALL, z]);
    // across, forward, how high up (in blocks), and turned by how much
    const mess = [[-7.75, 0.1, 0, 0.3], [7.6, -0.3, 0, -0.25], [-8.3, 3.4, 0, -0.3], [-7.6, 7.5, 0, -0.15], [7.2, 4.6, 0, 0.15], [-7.5, 0.3, 1, -0.2], [7.8, -0.1, 1, 0.3], [-4, 6.7, 0, 0.4], [9.3, -3, 0, 0.2]];
    loose.items.slice(0, mess.length).forEach((name, i) => { const [dx, dz, up, yaw] = mess[i]; list.push([name, x + dx, up * TALL, z + dz, yaw]); taken.push([x + dx, z + dz, 2]); });
    blocks = new Blocks(list, solids, inside, scene);
    const mx = x + 5.6, mz = z - 3.8, my = 10.8, g = 0.3, ux = x - mx, uz = z - mz, l = Math.hypot(ux, uz), jib = (q, y) => [mx + ux / l * q, y, mz + uz / l * q];   // a crane, bringing the next one
    for (const a of [-g, g]) for (const b of [-g, g]) s.line([mx + a, 0, mz + b], [mx + a, my, mz + b], 0.05, 0);
    for (let i = 0; i < 12; i++) { const q = i % 2 ? g : -g, Y = i * my / 12, Z = Y + my / 12; s.line([mx + q, Y, mz + g], [mx - q, Z, mz + g], 0.035, 0); s.line([mx + g, Y, mz + q], [mx + g, Z, mz - q], 0.035, 0); }
    s.line(jib(-3, my), jib(l + 2, my), 0.07); s.line(jib(0, my + 0.6), jib(l + 2, my + 0.1), 0.045); s.line(jib(0, my + 1.6), jib(l, my + 0.3), 0.035, 0); s.line(jib(0, my + 1.6), jib(-3, my), 0.035, 0); s.line(jib(0, my), jib(0, my + 1.6), 0.06);
    for (let i = 0; i < 10; i++) { const q = (l + 2) * i / 10; s.line(jib(q, my), jib(q + (l + 2) / 20, my + 0.6 - 0.5 * (i + 0.5) / 10), 0.03, 0); s.line(jib(q + (l + 2) / 20, my + 0.6 - 0.5 * (i + 0.5) / 10), jib(q + (l + 2) / 10, my), 0.03, 0); }
    const cw = jib(-2.6, my - 0.8); s.box(cw[0], cw[1], cw[2], 0.9, 0.8, 0.9, { tone: 2 }); post(mx, mz, 0.5, 0, my);
    s.line([x, 9.2, z], [x, my, z], 0.04, 0); for (const a of [-0.8, 0.8]) s.line([x + a, 8.4, z], [x, 9.2, z], 0.04, 0);
    s.box(x, 6.9, z, 1.9, 1.5, 1.9);
    sign("skills", x - 3.6, z + 3.1, 1.5, 5);
    place("skills", content.skills.sign, x + 1.2, z + 1.125);
  }

  claim("skills");

  // ── Contact: a cluster of open, trumpet-shaped towers, floating off the edge of the land ─
  const air = new Sketch(), hover = { value: 0 };            // its own sketch, so it can drift up and down
  {
    // A ring held up by three ribs that sweep together into a stem and trail off below it.
    const trumpet = (to, cx, cz, R, top, foot, turn, deck) => {       // a deck is filled in, to stand on
      const n = 28, at = (a, q, y) => [cx + Math.cos(a) * q, y, cz + Math.sin(a) * q], A = i => i / n * 6.283;
      const rib = [[0.95, 0.12], [0.72, 0.3], [0.48, 0.58], [0.3, 0.95], [0.2, 1.4]].map(([q, y]) => [q * R, top - y * R]), stem = 0.2 * R;
      for (let i = 0; i < 3; i++) {
        const a = turn + i * 2.0944, pts = [...rib, [stem, foot + i * 0.5]], w = [0.5, 0.34, 0.24, 0.2, 0.18, 0.15].map(v => v * R * 0.5);
        const edge = (k, q) => { const p = at(a, ...pts[k]); return [p[0] - Math.sin(a) * w[k] * q, p[1], p[2] + Math.cos(a) * w[k] * q]; };
        for (let k = 0; k < pts.length - 1; k++) {
          to.poly([edge(k, -1), edge(k, 1), edge(k + 1, 1), edge(k + 1, -1)], 0, [Math.cos(a), -0.3, Math.sin(a)]);
          for (const q of [-1, 1]) to.line(edge(k, q), edge(k + 1, q), q > 0 ? 0.08 : 0.05, 0);
        }
        const tip = at(a, stem, foot + i * 0.5); to.line(tip, [tip[0], tip[1] - 0.8 - i * 0.45, tip[2]], 0.06, 0);
      }
      const hoops = [[1, 0], [1.02, -0.09], [0.8, 0], [0.74, -0.16]].map(([q, y]) => i => at(A(i), q * R, top + y * R));
      for (let i = 0; i < n; i++) {
        const c = Math.cos(A(i + 0.5)), d = Math.sin(A(i + 0.5)), band = (p, q, tone, nrm) => to.poly([p(i), p(i + 1), q(i + 1), q(i)], tone, nrm);
        band(hoops[0], hoops[2], -1, [0, 1, 0]); band(hoops[0], hoops[1], 0, [c, 0, d]); band(hoops[2], hoops[3], 1, [-c, 0, -d]);
        hoops.forEach((h, k) => to.line(h(i), h(i + 1), [0.1, 0.06, 0.07, 0.035][k], 0));
      }
      if (deck) { to.poly([...Array(n)].map((_, i) => hoops[2](i)), -1, [0, 1, 0]); post(cx, cz, R, -0.5, 0); }
    };
    // The widest one is filled in, and you land on it: its throat is the circle. The rest grow around it,
    // kept low, because the camera looks down and tall things leave the top of the screen.
    const x = -5, z = -47.5, R = 4.4;
    trumpet(s, x, z, R, 0, -8, 0.9, true);
    for (const [dx, dz, r, top, foot, turn] of [[-5.7, -2.6, 2.4, 3, -5, 2], [-2, -6.4, 3, 5.4, -4.5, 1.1], [3.2, -6, 2, 8, -3, 0.2], [5.8, -3.4, 1.7, 2, -5, 0.7], [-4.9, 4, 1.9, -2.4, -7.5, 1.5], [2.8, 5.4, 1.5, -3.8, -8, 0.4]]) { trumpet(air, x + dx, z + dz, r, top, foot, turn); picks.push({ id: "contact", x: x + dx, z: z + dz, r, y0: foot, top }); }
    for (const [dx, dz, a, b] of [[-2.1, -6.3, 3, 11], [-1.8, -6.6, 2, 9.4], [3.2, -6, 6, 11.4], [-5.7, -2.6, 1, 5.6]]) air.line([x + dx, a, z + dz], [x + dx, b, z + dz], 0.05, 0);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + 0.196, c = Math.cos(a), d = Math.sin(a); if (d < 0.5) s.line([x + c * 1.5, 0.03, z + d * 1.5], [x + c * R * 0.78, 0.03, z + d * R * 0.78], 0.035, 0); }      // ribs running down into the throat, clear of the sign
    trumpet(s, 9.2, -44.3, 2.5, 0, -3.8, 0.5, true);             // a smaller one on the way. Each gap is too wide for a jump alone: it takes a jump and a dash
    sign("contact", x, z + 2.25, 1.1, 5);
    place("contact", content.contact.sign, x, z - GAP - 1.25, { noPath: true });
  }

  claim("contact");

  // ── secret island ────────────────────────────────────────
  captions.push({ x0: islet[0] - 4.5, x1: islet[0] + 4.5, z0: islet[1] - 4, z1: islet[1] + 4, y: 0, text: content.secret });
  { const x = islet[0] + 0.8, z = islet[1] - 1, f = [[x, 2.4, z], [x + 1.2, 2.05, z], [x, 1.7, z]]; s.line([x, 0, z], [x, 2.4, z], 0.08); s.poly(f, 2, [0, 0, 1]); s.path(f, 0.05, true); }

  // ── paths, trees, grass ──────────────────────────────────
  for (const p of places) taken.push([p.x, p.z, 2.6]);
  for (const p of places) if (!p.small && !p.noPath) pathTo(p.x, p.z, p.bend || (p.x < 0 ? 2.2 : -2.2));
  const blank = { edges: false, tone: -1 };
  const pine = (x, z, k) => {
    s.prism(5, x, 0, z, 0.13 * k, 0.1 * k, 0.9 * k, { w: 0.045, shadow: false });
    s.prism(9, x, 0.75 * k, z, 1.0 * k, 0, 3.0 * k, blank);
    for (let tier = 0; tier < 8; tier++) {
      const u = tier / 8, y = (0.62 + u * 2.95) * k, R = 1.28 * (1 - u * 0.93) * k, n = Math.round(19 - u * 13);
      for (let i = 0; i < n; i++) {
        const a = (i + s.rand() * 0.8) / n * 6.283, c = Math.cos(a), d = Math.sin(a), shade = lit(c, 0, d) < 0.05;
        if (!shade && s.rand() < 0.3) continue;
        for (let m = shade ? 2 : 1; m > 0; m--) {
          const b = a + (s.rand() - 0.5) * 0.3, q = R * (0.85 + s.rand() * 0.25), C = Math.cos(b), D = Math.sin(b), h = (0.4 + s.rand() * 0.15) * k * (1 - u * 0.4);
          s.path([[x + C * q * 0.5, y + h, z + D * q * 0.5], [x + C * q * 0.82, y + h * 0.35, z + D * q * 0.82], [x + C * q, y + h * 0.12, z + D * q]], 0.04);
        }
      }
    }
    s.line([x, 3.1 * k, z], [x, 4 * k, z], 0.05, 1);
    post(x, z, 0.35 * k, 0, 3.4 * k); taken.push([x, z, 1.6]);
  };
  const round = (x, z, k) => {
    const lobes = [[0, 3.1, -0.05, 0.82], [0.78, 2.5, 0.25, 0.68], [-0.78, 2.55, 0.05, 0.7], [0.15, 2.4, -0.75, 0.62], [-0.1, 2.2, 0.68, 0.56]].map(l => l.map(v => v * k));
    s.prism(5, x, 0, z, 0.13 * k, 0.09 * k, 1.9 * k, { w: 0.045, shadow: false });
    foliage(x, z, k, lobes);
    post(x, z, 0.35 * k, 0, 2 * k); taken.push([x, z, 1.6]);
  };
  [[-19, -29, 1.2], [16.5, -26, 1.2], [18, -22.5, 0.95], [30.5, -1, 1], [-24, 14.5, 1.2], [7, 19, 1.2], [26.5, 3, 1.1]].forEach(a => pine(...a));
  [[-9, -10, 1.1], [20, -4, 0.9], [-15, 3, 0.9], [1, 20, 1], [islet[0] - 0.5, islet[1] + 1.4, 0.7]].forEach(a => round(...a));

  const free = (x, z) => inside(x, z) && !taken.some(t => Math.hypot(x - t[0], z - t[1]) < t[2])
    && !solids.some(c => c.r ? Math.hypot(x - c.x, z - c.z) < c.r + 0.6 : x > c.x0 - 0.8 && x < c.x1 + 0.8 && z > c.z0 - 0.8 && z < c.z1 + 0.8)
    && !(Math.abs(x) < 8 && z > -3 && z < 3.4);
  for (let i = 0; i < 140; i++) {                         // grass
    const a = s.rand() * 6.283, r = Math.sqrt(s.rand()) * 40, x = Math.cos(a) * r, z = -3 + Math.sin(a) * r;
    if (!free(x, z)) continue;
    for (let j = -1; j <= 1; j++) s.line([x + j * 0.1, 0, z], [x + j * 0.2 + 0.04, 0.26 + s.rand() * 0.16, z], 0.04);
  }

  // ── Coursework: a patch of sky behind the school, with a constellation per course ─
  const sky = new Sky(content.education.items.flatMap(i => i.courses || []), air, hover, scene); picks.push(...sky.picks);

  scene.add(...s.build(), ...air.build(hover));

  // ── the things that move: the wind tunnel fan, the fountain, the sparks round the tree, the floating towers ─
  const SPARKS = 14, live = new LiveStrokes(29 + SPARKS * 2); scene.add(live.mesh);
  const update = time => {
    hover.value = Math.sin(time * 0.8) * 0.18;
    const seen = (x, y, z) => U.uDraw.value > Math.hypot(x - U.uOrigin.value.x, z - U.uOrigin.value.y) + y * 0.8 + 5;    // not before the opening animation gets there
    for (let i = 0; i < 5; i++) {
      const [x, y, z, r] = spinner, a = time * 2.2 + i * 1.2566, c = Math.cos(a), d = Math.sin(a);
      live.set(i, x, y + c * 0.12, z + d * 0.12, x, y + c * r, z + d * r, seen(x, y, z) ? 0.6 : 0);
    }
    const wet = seen(plaza[0], 2, plaza[1]) ? 0.07 : 0, arc = (a, u) => [plaza[0] + Math.cos(a) * (0.1 + 1.6 * u), 2.15 + 1.7 * u - 3.15 * u * u, plaza[1] + Math.sin(a) * (0.1 + 1.6 * u)];
    for (let i = 0; i < 24; i++) {                           // eight jets, three drops each
      const a = (i % 8) * 0.7854 + 0.2, u = (time * 0.9 + (i >> 3) / 3 + (i % 2) * 0.17) % 1;
      live.set(5 + i, ...arc(a, u), ...arc(a, Math.min(1, u + 0.2)), wet);
    }
    const awake = seen(tree[0], 4, tree[1]);
    for (let i = 0; i < SPARKS; i++) {                       // small twinkles, circling slowly upwards
      const u = (time * 0.05 + i / SPARKS) % 1, a = i * 2.4 + time * 0.25, r = 3 + 2.2 * Math.sin(u * 3 + i), x = tree[0] + Math.cos(a) * r, y = 0.4 + u * 7, z = tree[1] + Math.sin(a) * r;
      const l = 0.2 * Math.sin(u * 3.1416) * (0.65 + 0.35 * Math.sin(time * 3 + i * 1.7)), w = awake ? 0.05 : 0;
      live.set(29 + i * 2, x, y - l, z, x, y + l, z, w); live.set(30 + i * 2, x - l * 0.7, y, z + l * 0.4, x + l * 0.7, y, z - l * 0.4, w);
    }
    live.flush(); sky.update(time);
  };

  // ── questions the player asks about the world ────────────
  function inside(x, z) {
    for (const p of islands) {
      let hit = false;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++)
        if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
      if (hit) return true;
    }
    return false;
  }
  // What a line of sight hits first: `o` is where it starts, `d` its direction.
  function pick(o, d) {
    let best = null, near = 1e9;
    const slab = (p, v, a, b) => { if (Math.abs(v) < 1e-9) { if (p < a || p > b) t1 = -1; return; } const m = (a - p) / v, n = (b - p) / v; t0 = Math.max(t0, Math.min(m, n)); t1 = Math.min(t1, Math.max(m, n)); };
    let t0, t1;
    for (const list of [solids, picks]) for (const c of list) {
      if (!c.id) continue;
      t0 = 0; t1 = 1e9;
      if (c.R) {                                             // a flat panel
        const n = c.N, q = c.at, dn = d.x * n[0] + d.y * n[1] + d.z * n[2], t = ((q[0] - o.x) * n[0] + (q[1] - o.y) * n[1] + (q[2] - o.z) * n[2]) / dn, e = [o.x + d.x * t - q[0], o.y + d.y * t - q[1], o.z + d.z * t - q[2]], dot = a => a[0] * e[0] + a[1] * e[1] + a[2] * e[2];
        if (t < 0 || Math.abs(dot(c.R)) > c.w || Math.abs(dot(c.T)) > c.h) continue; t0 = t;
      } else {
        slab(o.y, d.y, c.y0, c.top);
        if (c.push) { const x = o.x - c.x, z = o.z - c.z; slab(x * c.c - z * c.s, d.x * c.c - d.z * c.s, -c.half, c.half); slab(x * c.s + z * c.c, d.x * c.s + d.z * c.c, -c.half, c.half); }
        else if (c.r) { slab(o.x, d.x, c.x - c.r, c.x + c.r); slab(o.z, d.z, c.z - c.r, c.z + c.r); }
        else { slab(o.x, d.x, c.x0, c.x1); slab(o.z, d.z, c.z0, c.z1); }
      }
      if (t0 <= t1 && t0 < near) { near = t0; best = c.id; }
    }
    return best;
  }
  return { pick, picks, sky, solids, islands, places, captions, inside, update, blocks };
}
