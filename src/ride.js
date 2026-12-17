// The eVTOL parked off the edge by Research. Get in and it climbs to LEVEL and stays there
// while you steer; jump out and it flies itself home.
import * as THREE from "three";
import { Sketch, LiveStrokes, U } from "./ink.js";

const HOME = { x: -14.8, z: 26.1, yaw: 2.64 }, LOW = 1, LEVEL = 16;      // LEVEL clears every roof
const SPEED = 15, CLIMB = 9, HOP = 0.45, REACH = 8;                    // REACH: how close you have to be to get in
const EDGE = 66;                                                       // how far out it goes before easing back
const SEAT = 1.15;                                                     // how far forward of its middle you sit
// Propellers: where the hub is, and whether it leans forwards (1) or back (-1).
const ROTORS = [[2.05, 1, 2.3, 1], [-2.05, 1, 2.3, 1], [2.05, 1, -3.4, -1], [-2.05, 1, -3.4, -1], [4.3, 1, 0.85, 1], [-4.3, 1, 0.85, 1]];
// Half a blade's outline, as [distance out, distance across]: two strokes there, two back.
const BLADE = [[0.08, 0, 0.5, 0.13], [0.5, 0.13, 1.2, 0.02], [0.08, 0, 0.55, -0.05], [0.55, -0.05, 1.2, 0.02]], BLADES = 4, EACH = BLADES * BLADE.length;
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export class Ride {
  constructor(scene, world, player, label, still) {
    this.world = world; this.player = player; this.still = still;
    this.p = new THREE.Vector3(HOME.x, LOW, HOME.z); this.q = this.p.clone(); this.v = new THREE.Vector3();
    this.yaw = HOME.yaw; this.tx = this.tz = 0; this.t = 0; this.spin = 0; this.rate = 3; this.nod = 0.5;
    this.on = false; this.hop = 1; this.from = new THREE.Vector3();
    this.place = { id: "ride", verb: "Ride", label, x: HOME.x, z: HOME.z, r: REACH };
    this.out = { id: "out", verb: "Jump out", label: "" };
    world.picks.push(this.pick = { id: "ride", x: HOME.x, z: HOME.z, r: 3, y0: 0, top: 2 });

    this.pose = new THREE.Matrix4(); this.grown = { value: 0 };
    this.mesh = draw().build(undefined, undefined, { uPose: { value: this.pose }, uDraw: this.grown, uOrigin: { value: new THREE.Vector2() } });
    this.live = new LiveStrokes(ROTORS.length * EACH); scene.add(...this.mesh, this.live.mesh);
    this.a = new THREE.Vector3(); this.b = new THREE.Vector3(); this.tilt = new THREE.Quaternion(); this.one = new THREE.Vector3(1, 1, 1);
  }
  get ready() { return !this.on && this.p.y < LOW + 1.5 && Math.hypot(this.p.x - HOME.x, this.p.z - HOME.z) < 1.5; }

  board() {
    if (!this.ready) return;
    const P = this.player; this.on = P.seated = true; this.hop = 0; this.from.copy(P.p); P.dashT = P.glideT = P.lift = 0; P.boost = false;
  }
  leave() {
    if (!this.on || this.hop < 1) return;
    const P = this.player; this.on = P.seated = P.grounded = false; this.hop = 1; P.airDash = true; P.buffer = P.dashBuffer = P.coyote = 0;
    P.v.set(this.v.x * 0.7, 9, this.v.z * 0.7);
  }

  // Runs with the physics, whether or not anyone is in it.
  step(dt, mx, mz) {
    const { p, v } = this, hx = HOME.x - p.x, hz = HOME.z - p.z, far = Math.hypot(hx, hz), flying = this.on && this.hop >= 1;
    this.q.copy(p); this.t += dt;
    let wx = 0, wz = 0;
    if (flying) {
      const k = SPEED * Math.min(1, 0.25 + 0.75 * Math.max(0, p.y - LOW) / (LEVEL - LOW - 2)), d = Math.hypot(p.x, p.z), back = Math.max(0, d - EDGE) * 3 / (d || 1);      // slow until it's up
      wx = mx * k - p.x * back; wz = mz * k - p.z * back;
    } else if (!this.on) { const k = Math.min(1.2, 18 / (far || 1)); wx = hx * k; wz = hz * k; }
    const ax = wx - v.x, az = wz - v.z, k = damp(2.4, dt); v.x += ax * k; v.z += az * k;
    const high = flying || (!this.on && far > 3), aim = (high ? LEVEL : LOW) + (this.still ? 0 : Math.sin(this.t * 1.1) * 0.15);
    v.y += (Math.max(-CLIMB, Math.min(CLIMB, (aim - p.y) * 1.8)) - v.y) * damp(4, dt);
    p.addScaledVector(v, dt);

    const lean = (a, v) => Math.max(-0.28, Math.min(0.28, a * 0.018 + v * 0.008)), s = damp(5, dt);
    this.tx += (lean(ax, v.x) - this.tx) * s; this.tz += (lean(az, v.z) - this.tz) * s;
    const fast = Math.hypot(v.x, v.z) > 1.2;
    if (fast || (!this.on && far < 3)) this.yaw += turnTo(this.yaw, fast ? Math.atan2(v.x, v.z) : HOME.yaw) * damp(3, dt);
    if (this.on) this.carry(dt);
  }
  carry(dt) {
    const P = this.player, p = this.p, x = p.x + Math.sin(this.yaw) * SEAT, y = p.y, z = p.z + Math.cos(this.yaw) * SEAT;
    P.q.copy(P.p);
    if (this.hop < 1) {                                     // a short leap into the seat
      const t = this.hop = Math.min(1, this.hop + dt / HOP), f = this.from;
      P.p.set(f.x + (x - f.x) * t, f.y + (y - f.y) * t + Math.sin(t * Math.PI) * 1.8, f.z + (z - f.z) * t); P.v.set(0, Math.cos(t * Math.PI) * 9, 0);
      P.face += turnTo(P.face, Math.atan2(x - f.x, z - f.z)) * damp(16, dt); P.grounded = false;
    } else { P.p.set(x, y, z); P.v.copy(this.v); P.face += turnTo(P.face, this.yaw) * damp(12, dt); P.grounded = true; }
    P.floor = P.floorAt(x, z, 99);
  }

  render(a, dt) {
    const w = this.a.lerpVectors(this.q, this.p, a), far = Math.hypot(this.tx, this.tz), { pick, pose, tilt, b, live } = this;
    this.grown.value = U.uDraw.value - Math.hypot(HOME.x - U.uOrigin.value.x, HOME.z - U.uOrigin.value.y);      // drawn when the opening animation gets there
    pick.x = w.x; pick.z = w.z; pick.y0 = w.y - 1; pick.top = w.y + 1.1; this.place.r = this.ready ? REACH : 0;
    tilt.setFromAxisAngle(b.set(this.tz, 0, -this.tx).divideScalar(far || 1), far).multiply(YAW.setFromAxisAngle(UP, this.yaw));
    pose.compose(w, tilt, this.one);
    this.rate += ((this.on || this.p.y > LOW + 1 ? 17 : 3) - this.rate) * damp(2, dt); if (!this.still) this.spin += this.rate * dt;
    this.nod += ((this.on ? 0.5 + Math.min(1, Math.hypot(this.v.x, this.v.z) / SPEED) * 0.6 : 0.5) - this.nod) * damp(3, dt);      // propellers tip over as it speeds up
    const ink = this.grown.value > 10 ? 0.06 : 0, C = Math.cos(this.nod), S = Math.sin(this.nod);
    for (let i = 0, k = 0; i < ROTORS.length; i++) {          // neighbours turn opposite ways
      const [x, y, z, way] = ROTORS[i], hand = i % 2 ? -1 : 1;
      const at = (v, n, out, side) => { const c = Math.cos(n), d = Math.sin(n), p = c * out - d * side, q = d * out + c * side; return v.set(x + p, y - q * S * way, z + q * C).applyMatrix4(pose); };
      for (let j = 0; j < BLADES; j++) for (const [o, s, e, u] of BLADE) {
        const n = hand * this.spin + i + j / BLADES * 6.283; at(w, n, o, s * hand); at(b, n, e, u * hand); live.set(k++, w.x, w.y, w.z, b.x, b.y, b.z, ink);
      }
    }
    live.flush();
  }
}
const YAW = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);

// Drawn around its own centre, nose along +z: a glassy cabin under a high wing, two booms joined by the tail.
function draw() {
  const s = new Sketch(), bare = { shadow: false, w: 0.045 }, n = 16;
  const body = [[2.95, 0.12, -0.15, 0.1], [2.65, 0.46, -0.1, 0.36], [2, 0.78, 0, 0.62], [1.1, 0.94, 0.1, 0.8], [0, 0.95, 0.15, 0.82], [-1.1, 0.82, 0.22, 0.7], [-2.1, 0.5, 0.34, 0.42], [-2.8, 0.22, 0.44, 0.18]];      // z, half width, middle, half height
  const at = ([z, w, y, h], i) => { const a = i / n * 6.283; return [Math.cos(a) * w, y + Math.sin(a) * h, z]; };
  for (let k = 0; k < body.length - 1; k++) for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * 6.283;
    s.poly([at(body[k], i), at(body[k], i + 1), at(body[k + 1], i + 1), at(body[k + 1], i)], 0, [Math.cos(a), Math.sin(a), 0]);
    if (i === 1 || i === 7) s.line(at(body[k], i), at(body[k + 1], i), 0.06, 1); else if (i === 0 || i === 8 || i === 12) s.line(at(body[k], i), at(body[k + 1], i), 0.045, 1);
  }
  // Dark windows, set in a little so the paper between them reads as the frames.
  for (let k = 1; k < 6; k++) for (const from of [1, 3, 5]) {
    const pane = (t, i) => at(body[k].map((v, m) => (v + (body[k + 1][m] - v) * t) * (m % 2 ? 1.015 : 1)), i);
    for (const i of [from, from + 1]) { const a = i === from ? i + 0.16 : i, b = i === from ? i + 1 : i + 0.84; s.poly([pane(0.06, a), pane(0.06, b), pane(0.94, b), pane(0.94, a)], 2); }
  }
  for (const k of [0, 7]) s.path([...Array(n)].map((_, i) => at(body[k], i)), 0.04, true);
  const rim = y => [...Array(n)].map((_, i) => [Math.cos(i / n * 6.283) * 0.5, y, SEAT + Math.sin(i / n * 6.283) * 0.62]), top = rim(1.02), low = rim(0.5);      // open roof, so you can see who's flying
  top.forEach((p, i) => { const j = (i + 1) % n; s.poly([p, top[j], low[j], low[i]], -1); }); s.poly(top, -1, [0, 1, 0]); s.path(top, 0.06, true);

  const plan = [[0, 0.2], [4.3, -0.05], [4.3, -0.95], [0, -1.2], [-4.3, -0.95], [-4.3, -0.05]], ids = [0, 1, 2, 3, 4, 5];      // wing, seen from above
  s.solid([0.95, 1.05].flatMap(y => plan.map(([x, z]) => [x, y, z])), [ids, ids.map(i => i + 6), ...ids.map(i => [i, (i + 1) % 6, (i + 1) % 6 + 6, i + 6])], bare);
  for (const q of [-1, 1]) {
    for (const [a, b] of [[1, 1.8], [2.35, 4]]) {                                                  // flaps
      const z = x => -1.16 + x * 0.058, f = [[q * a, 1.07, z(a)], [q * b, 1.07, z(b)], [q * b, 1.07, z(b) + 0.34], [q * a, 1.07, z(a) + 0.34]]; s.poly(f, 1, [0, 1, 0]); s.path(f, 0.04, true);
    }
    s.box(q * 2.05, 0.9, -0.55, 0.2, 0.2, 5.3, bare);                                              // boom
    s.box(q * 4.3, 0.9, -0.2, 0.18, 0.2, 1.7, bare);                                               // wingtip pod
    const tip = [[q * 4.38, 1, 0.2], [q * 5.05, 0.78, -0.35], [q * 5.2, 0.72, -1], [q * 4.38, 1, -1.05]]; s.poly(tip, 0, [q * 0.3, 1, 0]); s.path(tip, 0.06, true);
    const fin = [[q * 2.05, 0.9, -2.2], [q * 2.05, 0.4, -2.5], [q * 2.05, 0.4, -3.1], [q * 2.05, 0.9, -3.1]]; s.poly(fin, 0, [q, 0, 0]); s.path(fin, 0.05, true);
  }
  s.box(0, 0.4, -2.8, 4.1, 0.07, 0.55, bare);                                                      // tail, between the booms
  for (const [x, y, z, way] of ROTORS) s.line([x, y, z - way * 0.3], [x, y + 0.04, z], 0.16, 0);
  return s;
}
