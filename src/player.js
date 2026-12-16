// The character: how it moves, and how it is drawn.
// Everything you might want to tune for "feel" is in FEEL.
import * as THREE from "three";
import { U, LiveStrokes } from "./ink.js";
import { SPAWN } from "./world.js";
import { GEAR } from "./gear.js";

export const FEEL = {
  speed: 8.2,          // running speed, units per second
  accel: 13,           // how quickly you reach it (higher = snappier)
  stop: 15,            // how quickly you stop
  air: 6.5,            // steering while in the air
  jump: 12.4,          // take-off speed
  rise: 32,            // gravity going up
  fall: 46,            // gravity coming down (heavier, so jumps don't float)
  hang: 0.55,          // gravity multiplier at the top of a jump
  shortHop: 0.5,      // speed kept when jump is released early
  coyote: 0.11,        // seconds you can still jump after leaving an edge
  buffer: 0.13,        // seconds an early press is remembered
  dash: 23,            // dash speed on foot (gear has its own, in gear.js)
  dashTime: 0.17,
  dashWait: 0.5,
  turn: 16,            // how quickly the body turns
};
const R = 0.42, TALL = 1.7, STEP = 0.36;
const FOOT = { speed: FEEL.dash, time: FEEL.dashTime, wait: FEEL.dashWait };
const damp = (k, dt) => 1 - Math.exp(-k * dt);

export class Player {
  constructor(scene, world) {
    this.world = world;
    this.p = new THREE.Vector3(SPAWN.x, 6, SPAWN.z); this.q = this.p.clone();   // position now / one step ago
    this.v = new THREE.Vector3();
    this.face = 0.55; this.floor = 0; this.grounded = false;
    this.coyote = this.buffer = this.dashBuffer = this.dashT = this.dashCd = this.glideT = 0;
    this.airDash = true; this.dx = 0; this.dz = 1;
    this.squash = 0; this.squashV = 0; this.lift = 0; this.stride = 0; this.lean = 0; this.roll = 0; this.still = false;
    this.view = new THREE.Vector3();
    this.draw(scene);
  }

  // ── movement: always called with the same small dt ────────
  step(dt, mx, mz, held) {
    const F = FEEL, p = this.p, v = this.v, D = this.gear?.dash || FOOT;
    this.q.copy(p);
    this.coyote -= dt; this.buffer -= dt; this.dashBuffer -= dt; this.dashCd -= dt; this.glideT -= dt;
    const push = Math.hypot(mx, mz);

    if (this.dashBuffer > 0 && this.dashCd <= 0 && (this.grounded || this.airDash)) {
      if (push > 0.2) { this.dx = mx / push; this.dz = mz / push; } else { this.dx = Math.sin(this.face); this.dz = Math.cos(this.face); }
      this.dashT = D.time; this.dashCd = D.wait; this.showT = 0; this.dashBuffer = 0; this.airDash = this.grounded;
      this.squashV -= 5; this.burst(D.speed > 40 ? 16 : 6, D.speed > 40 ? 11 : 3);
      this.glideT = D.glide ? D.time + D.glide : 0;
    }
    if (this.dashT > 0) {
      this.dashT -= dt;
      if (D.steer && push > 0.2) { const s = damp(D.steer, dt); this.dx += (mx / push - this.dx) * s; this.dz += (mz / push - this.dz) * s; const l = Math.hypot(this.dx, this.dz) || 1; this.dx /= l; this.dz /= l; }
      const k = this.dashT / D.time, sp = F.speed * 1.25 + (D.speed - F.speed * 1.25) * Math.min(1, Math.max(0, k) * 1.8);
      v.x = this.dx * sp; v.z = this.dz * sp; v.y = this.grounded ? 0 : Math.max(0, v.y * 0.8, (D.lift || 0) * k);
      this.streak();
    } else {
      const k = damp(this.grounded ? (push > 0.05 ? F.accel : F.stop) : (push > 0.05 ? F.air : F.air * 0.4), dt);
      v.x += (mx * F.speed - v.x) * k; v.z += (mz * F.speed - v.z) * k;
      v.y -= (v.y > 0 ? F.rise : F.fall) * (Math.abs(v.y) < 1.6 && held ? F.hang : 1) * (this.glideT > 0 && v.y <= 0 ? 0.16 : 1) * dt;
      if (v.y < -34) v.y = -34;
    }
    if (this.buffer > 0 && this.coyote > 0) {
      v.y = F.jump; this.buffer = this.coyote = 0; this.grounded = false; this.dashT = 0;
      this.rising = true; this.squashV += 7; this.burst(4, 2);
    }
    if (this.rising && !held && v.y > 0) { v.y *= F.shortHop; this.rising = false; }
    if (v.y <= 0) this.rising = false;

    p.x += v.x * dt; p.z += v.z * dt; p.y += v.y * dt;
    this.collide();

    const g = this.floorAt(p.x, p.z, p.y), was = this.grounded;
    if (v.y <= 0 && (p.y <= g || (was && p.y - g < STEP))) {
      if (was) this.lift += p.y - g;                     // glide over steps rather than pop
      else if (v.y < -4) { this.squashV -= Math.min(13, -v.y * 0.6); this.burst(Math.min(9, 2 - v.y * 0.3 | 0), 2.6); }
      p.y = g; v.y = 0; this.grounded = true; this.airDash = true; this.coyote = F.coyote;
    } else this.grounded = false;
    this.floor = g;

    if (p.y < -17) this.drop(SPAWN.x, SPAWN.z, 12);
  }
  drop(x, z, height = 5) {
    this.p.set(x, height, z); this.face = 0.5; this.q.copy(this.p); this.v.set(0, 0, 0); this.grounded = false; this.dashT = this.lift = 0;
  }
  near(c, x, z) {   // closest point of a solid, seen from above
    if (c.r) { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz) || 1e-6, k = Math.min(1, c.r / d); N.x = c.x + dx * k; N.z = c.z + dz * k; }
    else { N.x = Math.min(c.x1, Math.max(c.x0, x)); N.z = Math.min(c.z1, Math.max(c.z0, z)); }
    return N;
  }
  collide() {
    const p = this.p, v = this.v;
    for (const c of this.world.solids) {
      let n = this.near(c, p.x, p.z), dx = p.x - n.x, dz = p.z - n.z, d2 = dx * dx + dz * dz;
      if (d2 >= R * R) continue;
      const top = c.topAt ? c.topAt(n.x, n.z) : c.top;
      if (p.y >= top - STEP || p.y + TALL <= c.y0) continue;
      if (v.y > 0 && this.q.y + TALL <= c.y0 + 0.05) { p.y = c.y0 - TALL; v.y = 0; continue; }   // bumped the ceiling
      let d = Math.sqrt(d2);
      if (d > 1e-5) { dx /= d; dz /= d; p.x = n.x + dx * R; p.z = n.z + dz * R; }
      else if (c.r) { dx = 1; dz = 0; p.x = c.x + c.r + R; }
      else {                                             // centre is inside: leave by the nearest side
        const e = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], m = e.indexOf(Math.min(...e));
        dx = m === 0 ? -1 : m === 1 ? 1 : 0; dz = m === 2 ? -1 : m === 3 ? 1 : 0;
        if (m === 0) p.x = c.x0 - R; else if (m === 1) p.x = c.x1 + R; else if (m === 2) p.z = c.z0 - R; else p.z = c.z1 + R;
      }
      const into = v.x * dx + v.z * dz; if (into < 0) { v.x -= into * dx; v.z -= into * dz; }     // slide along walls
    }
  }
  floorAt(x, z, y) {
    let g = y > -STEP && this.world.inside(x, z) ? 0 : -99;
    for (const c of this.world.solids) {
      const n = this.near(c, x, z), dx = x - n.x, dz = z - n.z;
      if (dx * dx + dz * dz > 0.07) continue;
      const t = c.topAt ? c.topAt(n.x, n.z) : c.top;
      if (t > g && t <= y + STEP) g = t;
    }
    return g;
  }

  // ── gear ─────────────────────────────────────────────────
  equip(id, show = true) {
    this.gearId = GEAR[id] ? id : null; this.gear = GEAR[id] || null;
    for (const k in this.parts) this.parts[k].group.visible = k === this.gearId;
    this.plate.visible = !this.gear; this.dashT = this.glideT = 0;
    this.squashV += 5; this.burst(8, 3);
    if (show && this.gear && !this.still) this.showT = 1.15;      // a quick turn so you can see it
  }

  // ── drawing ──────────────────────────────────────────────
  // One body, two legs, one mount. The body never changes shape for a piece of
  // gear: it only leans into flight (`form` 0 to 1), and the gear does the rest.
  draw(scene) {
    const mat = (colour, vert = "position", extra = {}) => Object.assign(new THREE.ShaderMaterial({ uniforms: U,
      vertexShader: `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(${vert}, 1.); }`,
      fragmentShader: `uniform vec3 ${colour}; void main(){ gl_FragColor = vec4(${colour}, 1.); }` }), extra);
    const ink = mat("uInk", "position", { side: THREE.DoubleSide }), paper = mat("uPaper", "position", { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const rim = mat("uInk", "position + normal * .05", { side: THREE.BackSide });
    // Seen through walls as a dotted silhouette, so you never lose yourself behind a building.
    const ghost = mat("uInk", "position", { depthFunc: THREE.GreaterDepth, depthWrite: false });
    ghost.fragmentShader = `uniform vec3 uInk; void main(){ vec2 c = mod(floor(gl_FragCoord.xy / 2.), 2.); if (c.x + c.y != 0.) discard; gl_FragColor = vec4(uInk, 1.); }`;
    const add = (geo, m, parent, x = 0, y = 0, z = 0) => {
      const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.renderOrder = 3; parent.add(o);
      if (m !== rim) { const g = new THREE.Mesh(geo, ghost); g.renderOrder = 2; o.add(g); }
      return o;
    };

    const root = this.root = new THREE.Group(), body = this.body = new THREE.Group(), turn = new THREE.Group();
    root.add(body); body.add(turn); turn.position.y = -MID; scene.add(root);            // leans about its middle
    const lathe = pts => new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), 24);
    add(lathe([[0, 0.4], [0.2, 0.42], [0.31, 0.52], [0.35, 0.68], [0.355, 0.86]]), ink, turn);
    const dome = lathe([[0.35, 0.86], [0.355, 1.1], [0.33, 1.28], [0.26, 1.42], [0.14, 1.51], [0, 1.54]]);
    add(dome, rim, turn); add(dome, paper, turn);
    const visor = add(new THREE.SphereGeometry(0.29, 20, 14), ink, turn, 0, 1.17, 0.15); visor.scale.set(1, 0.78, 0.88);
    for (const x of [-0.09, 0.09]) add(new THREE.SphereGeometry(0.045, 10, 10), paper, turn, x, 1.28, 0.355).scale.y = 1.4;
    const leg = new THREE.CapsuleGeometry(0.085, 0.34, 3, 8).translate(0, -0.2, 0), foot = new THREE.SphereGeometry(0.12, 10, 8).scale(1, 0.75, 1.5);
    this.legs = [-0.16, 0.16].map(x => { const l = add(leg, ink, turn, x, 0.5, 0); add(foot, ink, l, 0, -0.42, 0.06); return l; });

    this.mount = new THREE.Group(); turn.add(this.mount);
    this.plate = new THREE.Group(); turn.add(this.plate);
    const disc0 = new THREE.CylinderGeometry(0.15, 0.15, 0.07, 16).rotateX(Math.PI / 2);
    add(disc0, rim, this.plate, 0, 0.88, -0.37); add(disc0, paper, this.plate, 0, 0.88, -0.37);
    this.parts = {};
    for (const id in GEAR) { const p = this.parts[id] = GEAR[id].build({ add, ink, paper, rim }); this.mount.add(p.group); }

    const disc = new THREE.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2);
    this.blob = new THREE.Mesh(disc, new THREE.ShaderMaterial({ uniforms: U, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: `varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uInk; varying vec3 vP; void main(){ float v = dot(vP.xz, vec2(.8, .6)) * 8.; if (abs(fract(v) - .5) > .33) discard; gl_FragColor = vec4(uInk, 1.); }` }));
    this.blob.renderOrder = 1; scene.add(this.blob);

    this.live = new LiveStrokes(TRAIL + BITS); this.live.mesh.renderOrder = 4; scene.add(this.live.mesh);
    this.bits = [...Array(BITS)].map(() => ({ life: 0 })); this.nextBit = 0;
    this.form = 0; this.showT = 0; this.tip = new THREE.Vector3(); this.clock = 0; this.penAt = 0;
    // Trails are drawn in their own coordinates: along the flight path, to the side, and up.
    this.pen = (a, s, u, b, t, v, w) => {
      if (this.penAt >= TRAIL) return;
      const { x, y, z } = this.tip, bx = -Math.sin(this.face), bz = -Math.cos(this.face), sx = -bz, sz = bx;
      this.live.set(this.penAt++, x + bx * a + sx * s, y + u, z + bz * a + sz * s, x + bx * b + sx * t, y + v, z + bz * b + sz * t, w);
    };
    this.gear = this.gearId = null;
    for (const k in this.parts) this.parts[k].group.visible = false;
  }
  bit(x, y, z, vx, vy, vz, life, len, w) { Object.assign(this.bits[this.nextBit = (this.nextBit + 1) % BITS], { x, y, z, vx, vy, vz, life, full: life, len, w }); }
  burst(n, sp) {
    if (this.still) return;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.5, c = Math.cos(a), d = Math.sin(a); this.bit(this.p.x + c * 0.4, Math.max(this.p.y, this.floor) + 0.1, this.p.z + d * 0.4, c * sp, 1 + Math.random(), d * sp, 0.3, 0.04 * sp, 0.07); }
  }
  streak() {
    if (this.still) return;
    if ((this.sk = (this.sk || 0) + 1) % 3) return;
    const o = (Math.random() - 0.5) * 0.9, h = 0.25 + Math.random() * 1.1;
    this.bit(this.p.x - this.dz * o, this.p.y + h, this.p.z + this.dx * o, -this.dx * 1.5, 0, -this.dz * 1.5, 0.28, 0.5, 0.06);
  }

  // Called once per displayed frame. `a` blends the last two physics steps,
  // which is what keeps motion even on 60, 120 and 144 Hz screens alike.
  render(a, dt) {
    const w = this.view.lerpVectors(this.q, this.p, a), v = this.v, sp = Math.hypot(v.x, v.z), dash = this.dashT > 0, showing = this.showT > 0;
    this.clock += dt; this.showT -= dt;
    this.lift *= Math.exp(-18 * dt); w.y += this.lift;
    const aim = showing ? SHOW_FACE : sp > 0.6 ? (dash ? Math.atan2(this.dx, this.dz) : Math.atan2(v.x, v.z)) : null;
    if (aim !== null) {
      let d = aim - this.face; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.face += d * damp(dash ? 40 : FEEL.turn, dt); this.roll += (Math.max(-0.28, Math.min(0.28, -d * 0.5)) - this.roll) * damp(10, dt);
    } else this.roll *= Math.exp(-10 * dt);

    const run = Math.min(1, sp / FEEL.speed), fly = this.gear && (dash || (showing && this.showT < 1));
    this.form += ((fly ? 1 : 0) - this.form) * damp(fly ? 38 : 13, dt); if (this.form < 0.002) this.form = 0;
    const form = this.form;
    this.lean += ((dash && !this.gear ? 0.5 : run * 0.17) - this.lean) * damp(12, dt);

    // squash and stretch: a small spring (substepped so it behaves at any frame rate)
    for (let n = Math.ceil(dt / 0.008), h = dt / n; n-- > 0;) { this.squashV += (-420 * this.squash - 24 * this.squashV) * h; this.squash += this.squashV * h; }
    const st = 1 + Math.max(-0.35, Math.min(0.3, this.squash + (this.grounded ? 0 : Math.min(0.1, Math.abs(v.y) * 0.007)))) * (1 - form), th = 1 / Math.sqrt(st);

    if (this.grounded && !dash) this.stride += sp * dt * 1.55;                 // tied to distance, so feet don't slide
    const sw = Math.sin(this.stride) * run, air = !this.grounded;
    const hover = showing ? 0.35 * form : 0;
    this.root.position.set(w.x, w.y + hover, w.z); this.root.rotation.y = this.face;
    this.body.scale.set(th, st, th); this.body.rotation.set(this.lean * (1 - form) + 1.42 * form, 0, this.roll * (1 - form));
    this.body.position.y = MID * st + form * 0.05 + (this.grounded ? Math.abs(Math.cos(this.stride)) * 0.09 * run * (1 - form) : 0) + Math.sin(this.clock * 2.4) * 0.012 * (1 - run);
    const ease = damp(22, dt), to = (o, r) => { o.rotation.x += (r * (1 - form) - o.rotation.x) * ease; o.scale.y = 1 - form * 0.8; };
    to(this.legs[0], dash ? 0.9 : air ? -0.7 : sw * 1.05); to(this.legs[1], dash ? 0.5 : air ? 0.5 : -sw * 1.05);

    const g = this.gear;
    if (g) {
      const part = this.parts[this.gearId], delta = this.gearId === "hypersonic";
      this.mount.rotation.x = g.rest * (1 - form);
      this.mount.position.set(0, delta ? 0.85 : 0.8 - form * 0.44, delta ? -0.46 + form * 0.08 : -0.5 + form * 0.5);   // slides from the back to the tail
      part.update(dt, form, this.floor > -50 ? w.y - this.floor + hover * 4 : 4, run);
      this.root.updateMatrixWorld(); this.tip.setFromMatrixPosition(part.tip.matrixWorld);
    }
    this.penAt = 0;
    if (g && form > 0.25 && !this.still) g.trail(this.clock, form, this.pen);
    for (let i = this.penAt; i < TRAIL; i++) this.live.S.setX(i, 0);

    const up = w.y - this.floor + hover; this.blob.visible = this.floor > -50; this.blob.position.set(w.x, this.floor + 0.05, w.z); this.blob.scale.setScalar(Math.max(0.35, 1.05 - up * 0.13));
    for (let i = 0; i < BITS; i++) {
      const b = this.bits[i];
      if (b.life <= 0) { this.live.S.setX(TRAIL + i, 0); continue; }
      b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vy -= b.vy ? 5 * dt : 0;
      const l = Math.hypot(b.vx, b.vy, b.vz) || 1, k = Math.max(0, b.life / b.full), e = b.len * (0.4 + k) / l;
      this.live.set(TRAIL + i, b.x, b.y, b.z, b.x + b.vx * e, b.y + b.vy * e, b.z + b.vz * e, b.w * k);
    }
    this.live.flush();
  }
}
const N = { x: 0, z: 0 };
const MID = 0.85, TRAIL = 32, BITS = 72, SHOW_FACE = -1.07;
