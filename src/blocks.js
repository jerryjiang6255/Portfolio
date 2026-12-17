// The skill blocks: a pile you can push, knock apart and climb.
// They slide, carry each other and fall, but always stay upright, so the words stay readable
// and the tops stay good to stand on. When nothing moves, they cost nothing.
import * as THREE from "three";
import { Sketch, lettering } from "./ink.js";

export const SIZE = 2.25, TALL = 1.75;
const HALF = SIZE / 2;
const MASS = 1.6, LOAD = 0.8;        // how heavy a block is to push, and each one resting on it
const RUB = 22;                      // friction: higher stops them sooner
const FALL = 40, FAST = 16;          // gravity, and the most speed a dash can give one
const AWAY = 32, HIDDEN = 18;        // the pile tidies itself once you are this far from it, and from every moved block
const SPOTS = [-0.9, 0, 0.9].flatMap(a => [-0.9, 0, 0.9].map(b => [a * HALF, b * HALF]));      // where a block feels for support
const NEAR = [], TOPS = [], ON = [];

class Block {
  constructor(name, x, y, z, yaw = 0) {
    this.push = true; this.half = HALF; this.name = name; this.c = Math.cos(yaw); this.s = Math.sin(yaw); this.yaw = yaw;
    this.home = { x, y, z }; this.place(x, y, z);
  }
  place(x, y, z) { this.x = this.px = x; this.y0 = this.py = y; this.z = this.pz = z; this.top = y + TALL; this.vx = this.vy = this.vz = this.load = 0; this.grounded = true; }
  get moved() { const h = this.home; return Math.abs(this.x - h.x) + Math.abs(this.y0 - h.y) + Math.abs(this.z - h.z) > 0.01; }
  // The player runs into it: they share their speed, so a walk shoves it and a dash knocks it away.
  hit(v, nx, nz) {
    const a = v.x * nx + v.z * nz, b = this.vx * nx + this.vz * nz; if (a >= b) return;
    const m = MASS + LOAD * this.load, u = (a + m * b) / (1 + m);
    v.x += nx * (u - a); v.z += nz * (u - a); this.vx += nx * (u - b); this.vz += nz * (u - b);
    const sp = Math.hypot(this.vx, this.vz); if (sp > FAST) { this.vx *= FAST / sp; this.vz *= FAST / sp; }
    this.pile.still = 0;
  }
}

const holds = (c, x, z) => {          // is this spot over a solid?
  if (c.push) { const dx = x - c.x, dz = z - c.z; return Math.abs(dx * c.c - dz * c.s) < HALF && Math.abs(dx * c.s + dz * c.c) < HALF; }
  return c.r ? Math.hypot(x - c.x, z - c.z) < c.r : x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1;
};
const OUT = { x: 0, z: 0, d: 0 };
// How far, and which way, to move block `a` so it no longer overlaps `b` (a block or a fixed box).
function apart(a, b) {
  const box = !b.push, cx = box ? (b.x0 + b.x1) / 2 : b.x, cz = box ? (b.z0 + b.z1) / 2 : b.z, c = box ? 1 : b.c, s = box ? 0 : b.s, hx = box ? (b.x1 - b.x0) / 2 : HALF, hz = box ? (b.z1 - b.z0) / 2 : HALF;
  const dx = a.x - cx, dz = a.z - cz; OUT.d = 1e9;
  for (let i = 0; i < 4; i++) {
    const nx = i === 0 ? a.c : i === 1 ? a.s : i === 2 ? c : s, nz = i === 0 ? -a.s : i === 1 ? a.c : i === 2 ? -s : c;
    const ra = HALF * (Math.abs(nx * a.c - nz * a.s) + Math.abs(nx * a.s + nz * a.c)), rb = hx * Math.abs(nx * c - nz * s) + hz * Math.abs(nx * s + nz * c);
    const q = dx * nx + dz * nz, d = ra + rb - Math.abs(q);
    if (d <= 0.002) return false;
    if (d < OUT.d - 1e-6) { OUT.d = d; OUT.x = q < 0 ? -nx : nx; OUT.z = q < 0 ? -nz : nz; }
  }
  return true;
}
function apartRound(a, b) {           // the same, for a fixed post
  const dx = b.x - a.x, dz = b.z - a.z, lx = dx * a.c - dz * a.s, lz = dx * a.s + dz * a.c, qx = Math.max(-HALF, Math.min(HALF, lx)), qz = Math.max(-HALF, Math.min(HALF, lz));
  const ex = qx - lx, ez = qz - lz, l = Math.hypot(ex, ez); if (l >= b.r || l < 1e-5) return false;
  OUT.x = (ex * a.c + ez * a.s) / l; OUT.z = (-ex * a.s + ez * a.c) / l; OUT.d = b.r - l; return true;
}
const meets = (a, b) => Math.min(a.top, b.top) - Math.max(a.y0, b.y0) > 0.25;      // side by side, rather than one on the other

export class Blocks {
  constructor(list, solids, inside, scene) {
    this.solids = solids; this.inside = inside; this.still = 1; this.tidy = true;
    this.all = list.map(b => Object.assign(new Block(...b), { pile: this }));
    const mean = k => this.all.reduce((t, b) => t + b[k], 0) / this.all.length; this.x = mean("x"); this.z = mean("z");
    // Each block is drawn where it starts, then shifted by its own entry in `shift`. The second
    // half of the list moves the shadows, which stay on the ground.
    const n = this.all.length, ink = new Sketch(); this.shift = [...Array(n * 2)].map(() => new THREE.Vector3());
    this.words = this.all.map((b, i) => {
      const at = (lx, y, lz) => [b.x + lx * b.c + lz * b.s, y, b.z - lx * b.s + lz * b.c], v = [];
      for (const lx of [-HALF, HALF]) for (const y of [b.y0, b.top]) for (const lz of [-HALF, HALF]) v.push(at(lx, y, lz));
      ink.id = i; ink.solid(v, [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]], { shadow: false });
      ink.id = n + i; ink.shadow(v);
      const m = lettering(b.name, 0.46, SIZE - 0.3); m.rotation.y = b.yaw; m.userData.at = at(0, b.y0 + TALL / 2, HALF + 0.03); m.position.set(...m.userData.at); scene.add(m);
      return m;
    });
    scene.add(...ink.build(undefined, this.shift));
    solids.push(...this.all);
  }

  step(dt, player) {
    if (!this.tidy && Math.hypot(player.x - this.x, player.z - this.z) > AWAY && this.all.every(b => !b.moved || Math.hypot(player.x - b.x, player.z - b.z) > HIDDEN)) {
      for (const b of this.all) b.place(b.home.x, b.home.y, b.home.z);
      this.tidy = true; this.still = 1; this.fresh = true; return;
    }
    if (this.still > 0.4) return;
    this.still += dt; this.tidy = false;
    const all = this.all;
    for (const b of all) { b.px = b.x; b.py = b.y0; b.pz = b.z; b.next = 0; }
    for (const b of all) this.rest(b, dt);
    for (const b of all) { b.load = b.next; b.x += b.vx * dt; b.z += b.vz * dt; if (Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.vz) > 0.03) this.still = 0; }
    for (let k = 0; k < 3; k++) for (let i = 0; i < all.length; i++) {
      const a = all[i];
      for (let j = i + 1; j < all.length; j++) {
        const b = all[j]; if (Math.abs(a.x - b.x) > 3.2 || Math.abs(a.z - b.z) > 3.2 || !meets(a, b) || !apart(a, b)) continue;
        const { x, z, d } = OUT; a.x += x * d / 2; a.z += z * d / 2; b.x -= x * d / 2; b.z -= z * d / 2;
        const u = ((a.vx - b.vx) * x + (a.vz - b.vz) * z) / 2; if (u < 0) { a.vx -= x * u; a.vz -= z * u; b.vx += x * u; b.vz += z * u; }
      }
      if (Math.abs(a.vx) + Math.abs(a.vz) + Math.abs(a.x - a.px) + Math.abs(a.z - a.pz) < 1e-5) continue;
      for (const c of this.solids) {
        if (c.push || !meets(a, c) || !(c.r ? apartRound(a, c) : apart(a, c))) continue;
        a.x += OUT.x * OUT.d; a.z += OUT.z * OUT.d; const u = a.vx * OUT.x + a.vz * OUT.z; if (u < 0) { a.vx -= OUT.x * u; a.vz -= OUT.z * u; }
      }
    }
    for (const b of all) if (b.y0 < -17) {        // off the edge: drop back onto the pile
      const h = b.home; let y = h.y; for (const c of all) if (c !== b && Math.abs(c.x - h.x) < SIZE && Math.abs(c.z - h.z) < SIZE) y = Math.max(y, c.top);
      b.place(h.x, y + 1.5, h.z); b.grounded = false;
    }
  }
  // Gravity, friction, and slipping off an edge when too little of the block is held up.
  rest(b, dt) {
    let g = -99, n = 0, mx = 0, mz = 0, vx = 0, vz = 0, mid = false;
    NEAR.length = 0;
    for (const c of this.solids) if (c !== b && c.top <= b.y0 + 0.05 && c.top > b.y0 - 1 && (c.r || !c.push || Math.abs(c.x - b.x) + Math.abs(c.z - b.z) < 4.6)) NEAR.push(c);
    for (let i = 0; i < 9; i++) {
      const lx = SPOTS[i][0], lz = SPOTS[i][1], x = b.x + lx * b.c + lz * b.s, z = b.z - lx * b.s + lz * b.c;
      let top = b.y0 > -0.05 && b.y0 < 0.5 && this.inside(x, z) ? 0 : -99, on = null;
      for (const c of NEAR) if (c.top > top && holds(c, x, z)) { top = c.top; on = c; }
      TOPS[i] = top; ON[i] = on; g = Math.max(g, top);
    }
    if (g > -50) for (let i = 0; i < 9; i++) if (TOPS[i] > g - 0.02) {
      const lx = SPOTS[i][0], lz = SPOTS[i][1], on = ON[i]; n++; mx += lx * b.c + lz * b.s; mz += -lx * b.s + lz * b.c; if (i === 4) mid = true;
      if (on?.push) { vx += on.vx; vz += on.vz; on.next += 1 / 9; }
    }
    b.vy = Math.max(-20, b.vy - FALL * dt); const y = b.y0 + b.vy * dt;
    if (y <= g) {
      b.y0 = g; b.vy = 0; b.grounded = true;
      vx /= n; vz /= n;
      if (n <= 3 && !mid) { const l = Math.hypot(mx, mz) || 1; b.vx -= mx / l * RUB * dt; b.vz -= mz / l * RUB * dt; }
      else { const dx = vx - b.vx, dz = vz - b.vz, l = Math.hypot(dx, dz), k = l > RUB * dt ? RUB * dt / l : 1; b.vx += dx * k; b.vz += dz * k; }
    } else { b.y0 = y; b.grounded = false; }
    b.top = b.y0 + TALL;
  }

  // Drawing blends between physics steps, like the player.
  render(a) {
    if (this.still > 0.4 && !this.fresh && this.drawn) return;
    this.fresh = false; this.drawn = this.still > 0.4; const n = this.all.length;
    this.all.forEach((b, i) => {
      const h = b.home, x = b.px + (b.x - b.px) * a - h.x, y = b.py + (b.y0 - b.py) * a - h.y, z = b.pz + (b.z - b.pz) * a - h.z, at = this.words[i].userData.at;
      this.shift[i].set(x, y, z); this.shift[n + i].set(x + y * 0.5, y + h.y < -0.1 ? -99 : 0, z - y * 0.36);
      this.words[i].position.set(at[0] + x, at[1] + y, at[2] + z);
    });
  }
}
