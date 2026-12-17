// The character: how it moves, and how it is drawn.
// Everything you might want to tune for "feel" is in FEEL.
import * as THREE from "three";
import { U, LiveStrokes, lettering } from "./ink.js";
import { SPAWN } from "./world.js";
import { GEAR } from "./gear.js";
import { Smoke } from "./smoke.js";

export const FEEL = {
  speed: 8.2,          // running speed, units per second
  accel: 13,           // how quickly you reach it (higher = snappier)
  stop: 15,            // how quickly you stop
  air: 6.5,            // steering while in the air
  jump: 12.4,          // take-off speed
  rise: 32,            // gravity going up
  fall: 46,            // gravity coming down (heavier, so jumps don't float)
  hang: 0.55,          // gravity multiplier at the top of a jump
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
    this.coyote = this.buffer = this.dashBuffer = this.dashT = this.dashCd = this.glideT = 0; this.boost = false;      // boost: rising on the nozzle
    this.airDash = true; this.dx = 0; this.dz = 1;
    this.squash = 0; this.squashV = 0; this.lift = 0; this.stride = 0; this.lean = 0; this.roll = 0; this.still = false;
    this.seated = false;             // in the eVTOL, which then does the moving (ride.js)
    this.view = new THREE.Vector3();
    this.draw(scene);
  }

  // ── movement: always called with the same small dt ────────
  // `held` and `fast` are the jump and dash buttons: hold jump to keep jumping.
  step(dt, mx, mz, held, fast) {
    const F = FEEL, p = this.p, v = this.v, D = this.gear?.dash || FOOT, up = this.gear?.jump;
    this.q.copy(p);
    this.coyote -= dt; this.buffer -= dt; this.dashBuffer -= dt; this.dashCd -= dt; this.glideT -= dt;
    const push = Math.hypot(mx, mz);

    const on = D.hold && this.dashT > 0;
    if (on && fast) { this.dashT = D.time; this.dashBuffer = 0; }                            // the fan runs for as long as you hold
    else if ((this.dashBuffer > 0 || (D.hold && fast)) && this.dashCd <= 0 && (this.grounded || this.airDash || D.hold)) {
      if (push > 0.2) { this.dx = mx / push; this.dz = mz / push; } else { this.dx = Math.sin(this.face); this.dz = Math.cos(this.face); }
      this.dashT = D.time; this.dashCd = D.wait; this.showT = 0; this.dashBuffer = 0; this.boost = false; this.airDash = this.grounded;
      this.squashV -= 5; this.burst(D.speed > 40 ? 16 : 6, D.speed > 40 ? 11 : 3);
      if (D.boom) this.boomT = 0;
    }
    if (this.dashT > 0) this.dashT -= dt;
    if (this.dashT > 0 && !D.hold) {
      const k = this.dashT / D.time, sp = F.speed * 1.25 + (D.speed - F.speed * 1.25) * Math.min(1, k * 1.8);
      v.x = this.dx * sp; v.z = this.dz * sp; v.y = this.grounded ? 0 : Math.max(0, v.y * 0.8);
      this.streak();
    } else {
      let k = this.grounded ? (push > 0.05 ? F.accel : F.stop) : (push > 0.05 ? F.air : F.air * 0.4), tx = mx * F.speed, tz = mz * F.speed;
      if (this.dashT > 0) {                              // running on the fan
        if (push > 0.2) { this.dx = mx / push; this.dz = mz / push; }
        k = D.steer; tx = this.dx * D.speed; tz = this.dz * D.speed; if (this.grounded) this.glideT = D.glide; this.streak();
      }
      k = damp(k, dt); v.x += (tx - v.x) * k; v.z += (tz - v.z) * k;
      v.y -= (v.y > 0 ? F.rise : F.fall) * (Math.abs(v.y) < 1.6 ? F.hang : 1) * (this.glideT > 0 && v.y <= 0 ? 0.16 : 1) * dt;
      if (v.y < -34) v.y = -34;
    }
    if ((this.buffer > 0 || (held && (D.hold || this.dashT <= 0))) && this.coyote > 0) {
      v.y = up || F.jump; this.buffer = this.coyote = 0; this.grounded = false; if (!D.hold) this.dashT = 0;
      this.squashV += 7; this.burst(up ? 12 : 4, up ? 5 : 2);
      if (up) { this.boost = true; this.showT = 0; this.scorch(); }
    }
    if (v.y <= 0) this.boost = false;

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
  drop(x, z, height) {
    this.p.set(x, height, z); this.face = 0.5; this.q.copy(this.p); this.v.set(0, 0, 0); this.grounded = false; this.dashT = this.lift = 0; this.smoke.fresh = true;
  }
  near(c, x, z) {   // closest point of a solid, seen from above
    if (c.r) { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz) || 1e-6, k = Math.min(1, c.r / d); N.x = c.x + dx * k; N.z = c.z + dz * k; }
    else if (c.push) {   // a skill block, which may be turned
      const dx = x - c.x, dz = z - c.z, h = c.half, a = Math.max(-h, Math.min(h, dx * c.c - dz * c.s)), b = Math.max(-h, Math.min(h, dx * c.s + dz * c.c));
      N.x = c.x + a * c.c + b * c.s; N.z = c.z - a * c.s + b * c.c;
    } else { N.x = Math.min(c.x1, Math.max(c.x0, x)); N.z = Math.min(c.z1, Math.max(c.z0, z)); }
    return N;
  }
  collide() {
    const p = this.p, v = this.v;
    for (const c of this.world.solids) {
      const n = this.near(c, p.x, p.z); let dx = p.x - n.x, dz = p.z - n.z, d2 = dx * dx + dz * dz;
      if (d2 >= R * R) continue;
      if (p.y >= c.top - STEP || p.y + TALL <= c.y0) continue;
      if (v.y > 0 && this.q.y + TALL <= c.y0 + 0.05) { p.y = c.y0 - TALL; v.y = 0; continue; }   // bumped the ceiling
      const d = Math.sqrt(d2);
      if (d > 1e-5) { dx /= d; dz /= d; p.x = n.x + dx * R; p.z = n.z + dz * R; }
      else if (c.r) { dx = 1; dz = 0; p.x = c.x + c.r + R; }
      else if (c.push) {
        const ex = p.x - c.x, ez = p.z - c.z, a = ex * c.c - ez * c.s, b = ex * c.s + ez * c.c, side = Math.abs(a) > Math.abs(b), k = (side ? a : b) < 0 ? -1 : 1, out = c.half + R - Math.abs(side ? a : b);
        dx = (side ? c.c : c.s) * k; dz = (side ? -c.s : c.c) * k; p.x += dx * out; p.z += dz * out;
      } else {                                           // centre is inside: leave by the nearest side
        const e = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], m = e.indexOf(Math.min(...e));
        dx = m === 0 ? -1 : m === 1 ? 1 : 0; dz = m === 2 ? -1 : m === 3 ? 1 : 0;
        if (m === 0) p.x = c.x0 - R; else if (m === 1) p.x = c.x1 + R; else if (m === 2) p.z = c.z0 - R; else p.z = c.z1 + R;
      }
      if (c.push) { c.hit(v, dx, dz); continue; }
      const into = v.x * dx + v.z * dz; if (into < 0) { v.x -= into * dx; v.z -= into * dz; }     // slide along walls
    }
  }
  floorAt(x, z, y) {
    let g = y > -STEP && this.world.inside(x, z) ? 0 : -99;
    for (const c of this.world.solids) {
      const n = this.near(c, x, z), dx = x - n.x, dz = z - n.z;
      if (dx * dx + dz * dz > 0.07) continue;
      if (c.top > g && c.top <= y + STEP) g = c.top;
    }
    return g;
  }

  // ── gear ─────────────────────────────────────────────────
  equip(id, show = true) {
    this.gearId = GEAR[id] ? id : null; this.gear = GEAR[id] || null;
    this.dashT = this.glideT = this.holdT = 0; this.boost = false;
    this.squashV += 5; this.burst(8, 3);
    this.showT = show && this.gear && !this.still ? 1.15 : 0;      // a quick turn so you can see what it becomes
  }

  // ── drawing ──────────────────────────────────────────────
  // The body is a cloud of smoke shaped like a person (smoke.js). In flight (`form` 0 to 1)
  // the same particles become the equipped gear. The objects here are never drawn:
  // they only carry the positions the particles follow.
  draw(scene) {
    this.smoke = new Smoke(scene);
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.turn = new THREE.Group(); this.mount = new THREE.Group();
    this.root.add(this.body, this.mount); this.body.add(this.turn); this.turn.position.y = -MID;      // leans about its middle
    this.mount.rotation.x = Math.PI / 2;                                                           // gear's +y points forward
    this.parts = {};
    for (const id in GEAR) {
      const parts = [], add = (geo, parent, x = 0, y = 0, z = 0, dense = 1) => { const node = new THREE.Object3D(); node.position.set(x, y, z); parent.add(node); parts.push({ node, geo, dense }); return node; };
      const p = this.parts[id] = GEAR[id].build(add); p.cloud = this.smoke.prepare(parts); this.mount.add(p.group);
    }

    const disc = new THREE.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2);
    this.blob = new THREE.Mesh(disc, new THREE.ShaderMaterial({ uniforms: U, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: `varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uInk; varying vec3 vP; void main(){ float v = dot(vP.xz, vec2(.8, .6)) * 12.; if (abs(fract(v) - .5) > .2) discard; gl_FragColor = vec4(uInk, 1.); }` }));
    this.blob.renderOrder = 1; scene.add(this.blob);

    // Burn marks under the nozzle: solid ink that breaks up into hatching, then is gone.
    this.marks = [0, 1, 2].map(i => {
      const mark = new THREE.Mesh(disc, new THREE.ShaderMaterial({ uniforms: { ...U, uLeft: { value: 0 }, uSeed: { value: i * 2.1 } }, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
        vertexShader: `varying vec2 vQ; void main(){ vQ = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
        fragmentShader: `uniform vec3 uInk; uniform float uLeft, uSeed; varying vec2 vQ; void main(){
          float a = atan(vQ.y, vQ.x) + uSeed, edge = .36 + .05 * sin(a * 5.) + .04 * sin(a * 11. + 1.) + .03 * sin(a * 23.), v = dot(vQ, vec2(.8, .6)) * 14. + .3 * sin(vQ.x * 9. + uSeed);
          if (length(vQ) > edge || abs(fract(v) - .5) > uLeft * .9) discard; gl_FragColor = vec4(uInk, 1.); }` }));
      mark.scale.setScalar(2.4); mark.visible = false; mark.renderOrder = 1; scene.add(mark); return mark;
    });
    this.nextMark = 0;
    // The sonic boom, left hanging where the dash began.
    this.boom = lettering("BOOM", 1.7, Infinity, 400); this.boom.material.depthTest = false; this.boom.renderOrder = 5; this.boom.visible = false; this.boom.frustumCulled = false; scene.add(this.boom);
    this.boom.onBeforeRender = (r, s, camera) => { this.boom.quaternion.copy(camera.quaternion); this.boom.rotateZ(0.12); this.boom.updateMatrixWorld(); };
    this.boomT = 9;

    this.live = new LiveStrokes(TRAIL + BITS); this.live.mesh.renderOrder = 4; scene.add(this.live.mesh);
    this.bits = [...Array(BITS)].map(() => ({ life: 0 })); this.nextBit = this.skip = 0;
    this.form = 0; this.showT = 0; this.tip = new THREE.Vector3(); this.clock = 0; this.penAt = 0;
    // Trails are drawn in their own coordinates: along the flight path, to the side, and up.
    this.pen = (a, s, u, b, t, v, w) => {
      if (this.penAt >= TRAIL) return;
      const k = this.gear.size; a *= k; s *= k; u *= k; b *= k; t *= k; v *= k;
      const { x, y, z } = this.tip, bx = -Math.sin(this.face), bz = -Math.cos(this.face), sx = -bz, sz = bx;
      this.live.set(this.penAt++, x + bx * a + sx * s, y + u, z + bz * a + sz * s, x + bx * b + sx * t, y + v, z + bz * b + sz * t, w);
    };
    this.gear = this.gearId = this.shape = null; this.holdT = this.gait = this.airK = this.dashK = 0;
  }
  bit(x, y, z, vx, vy, vz, life, len, w) { Object.assign(this.bits[this.nextBit = (this.nextBit + 1) % BITS], { x, y, z, vx, vy, vz, life, full: life, len, w }); }
  burst(n, sp) {
    if (this.still) return;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.5, c = Math.cos(a), d = Math.sin(a); this.bit(this.p.x + c * 0.4, Math.max(this.p.y, this.floor) + 0.1, this.p.z + d * 0.4, c * sp, 1 + Math.random(), d * sp, 0.3, 0.04 * sp, 0.07); }
  }
  scorch() {
    if (this.floor < -50) return;
    const m = this.marks[this.nextMark = (this.nextMark + 1) % 3]; m.position.set(this.p.x, this.floor + 0.04, this.p.z); m.material.uniforms.uLeft.value = MARK;
  }
  streak() {
    if (this.still || (this.skip = (this.skip + 1) % 3)) return;
    const o = (Math.random() - 0.5) * 0.9, h = 0.25 + Math.random() * 1.1;
    this.bit(this.p.x - this.dz * o, this.p.y + h, this.p.z + this.dx * o, -this.dx * 1.5, 0, -this.dz * 1.5, 0.28, 0.5, 0.06);
  }

  // Called once per displayed frame. `a` blends the last two physics steps,
  // which is what keeps motion even on 60, 120 and 144 Hz screens alike.
  render(a, dt) {
    const w = this.view.lerpVectors(this.q, this.p, a), v = this.v, sp = this.seated ? 0 : Math.hypot(v.x, v.z), dash = this.dashT > 0, darting = dash && !this.gear?.dash?.hold, showing = this.showT > 0;
    this.clock += dt; this.showT -= dt;
    this.lift *= Math.exp(-18 * dt); w.y += this.lift;
    const aim = showing ? SHOW_FACE : sp > 0.6 ? (darting ? Math.atan2(this.dx, this.dz) : Math.atan2(v.x, v.z)) : null;
    if (aim !== null) {
      let d = aim - this.face; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.face += d * damp(darting ? 40 : FEEL.turn, dt); this.roll += (Math.max(-0.28, Math.min(0.28, -d * 0.5)) - this.roll) * damp(10, dt);
    } else this.roll *= Math.exp(-10 * dt);

    const run = Math.min(1, sp / FEEL.speed), g = this.gear;
    if (g && this.shape !== this.gearId && this.form < 0.03) { this.shape = this.gearId; this.smoke.wear(this.parts[this.shape].cloud); }   // swap shapes only while it's a person
    // Hold the shape for a moment after the dash or burn so you can see it.
    if ((dash && g?.dash) || this.boost) this.holdT = 0.16; else this.holdT -= dt;
    const fly = g && this.shape === this.gearId && (this.holdT > 0 || (showing && this.showT < 1));
    this.form += ((fly ? 1 : 0) - this.form) * damp(fly ? 30 : 10, dt); if (this.form < 0.002) this.form = 0;
    const form = this.form;
    this.lean += ((dash && !g?.dash ? 0.5 : run * 0.17) - this.lean) * damp(12, dt);

    // squash and stretch: a small spring (substepped so it behaves at any frame rate)
    for (let n = Math.ceil(dt / 0.008), h = dt / n; n-- > 0;) { this.squashV += (-420 * this.squash - 24 * this.squashV) * h; this.squash += this.squashV * h; }
    const st = 1 + Math.max(-0.35, Math.min(0.3, this.squash + (this.grounded ? 0 : Math.min(0.1, Math.abs(v.y) * 0.007)))) * (1 - form), th = 1 / Math.sqrt(st);

    // Three poses (running, in the air, dashing on foot) that fade into each other.
    this.gait += (run - this.gait) * damp(11, dt); this.airK += ((this.grounded ? 0 : 1) - this.airK) * damp(this.grounded ? 16 : 12, dt);
    this.dashK += ((dash && !g?.dash ? 1 : 0) - this.dashK) * damp(20, dt);
    if (!dash) this.stride += sp * dt * (2.5 - 0.95 * this.gait) * (this.grounded ? 1 : 0.25);      // tied to distance; shorter steps when slow
    const gait = this.gait, ph = this.stride, ground = gait * (1 - this.airK) * (1 - this.dashK);
    const hover = showing ? 0.35 * form : 0;
    this.root.position.set(w.x, w.y + hover, w.z); this.root.rotation.y = this.face;
    this.body.scale.set(th, st, th); this.body.rotation.set(this.lean, 0, this.roll - Math.cos(ph) * 0.035 * ground); this.body.position.x = Math.cos(ph) * 0.03 * ground;   // weight over the planted foot
    this.body.position.y = MID * st + (0.1 * Math.sin(ph) ** 2 - 0.045) * ground * (1 - form) + Math.sin(this.clock * 2.4) * 0.012 * (1 - run);
    const up = Math.max(-1, Math.min(1, v.y / 10)), { swing, bend } = this.smoke, breath = Math.sin(this.clock * 1.5) * 0.03;
    const pose = (i, runS, runB, airS, airB, dashS, dashB) => {       // forward swing, then bend, for each pose
      const mix = (a, b, c) => { const m = a + (b - a) * this.airK; return m + (c - m) * this.dashK; };
      swing[i] = -mix(runS, airS, dashS); bend[i] = mix(runB, airB, dashB) * (i > 2 ? -1 : 1);      // elbows fold forward, knees back
    };
    for (const side of [0, 1]) {
      const a = ph + side * Math.PI, s = Math.sin(a), fold = ((1 + Math.cos(a + 0.45)) / 2) ** 2;   // heel tucks up as the leg comes through
      pose(1 + side, gait * (0.14 + 0.72 * s), 0.04 + gait * (0.16 + 1.45 * fold),
        side ? -0.3 - 0.15 * up : 0.55 + 0.35 * up, side ? 0.55 + 0.25 * up : 0.75 + 0.45 * up, side ? -0.75 : 0.95, side ? 0.35 : 1.1);
      pose(3 + side, breath + gait * (-0.12 - 0.62 * s), 0.14 + gait * (1.2 - 0.3 * s),             // arms swing against the legs
        side ? 0.7 : -0.35, 0.8 - 0.2 * up, -0.95, 0.35);
    }
    this.smoke.u.uTwist.value = -0.2 * Math.sin(ph) * ground;

    const part = this.parts[this.shape];
    if (part) {
      const d = GEAR[this.shape]; this.mount.position.y = d.high; this.mount.scale.setScalar(d.size); this.mount.rotation.x = Math.PI / 2 - d.tilt; this.mount.rotation.y = -this.roll * 1.6;
      part.update(dt, form, this.floor > -50 ? w.y - this.floor + hover * 4 : 4, run);
    }
    this.root.updateMatrixWorld(); if (part) this.tip.setFromMatrixPosition(part.tip.matrixWorld);
    this.smoke.update(dt, this.turn.matrixWorld, w, form, this.floor, this.still);
    this.penAt = 0;
    if (g && fly && form > 0.25 && !this.still) g.trail(this.clock, form, this.pen);
    for (let i = this.penAt; i < TRAIL; i++) this.live.S.setX(i, 0);

    const above = w.y - this.floor + hover; this.blob.visible = this.floor > -50; this.blob.position.set(w.x, this.floor + 0.05, w.z); this.blob.scale.setScalar(this.seated ? 2 : Math.max(0.35, 1.05 - above * 0.13));      // from the air it marks where you'd land
    for (const m of this.marks) { const left = m.material.uniforms.uLeft; m.visible = left.value > 0; left.value -= dt; }
    if (this.boom.visible = this.boomT < BOOM) {
      const t = this.boomT; if (!t) this.boom.position.set(w.x, w.y + 2.4, w.z); this.boomT += dt;
      this.boom.scale.setScalar(this.still ? 1 : Math.min(1, t / 0.07) * (1 + 0.25 * Math.exp(-t * 12)) * Math.min(1, (BOOM - t) / 0.12));      // pops out, hangs, snaps shut
    }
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
const MID = 0.85, TRAIL = 32, BITS = 72, SHOW_FACE = -1.07, MARK = 1.5, BOOM = 0.8;      // the last two in seconds
