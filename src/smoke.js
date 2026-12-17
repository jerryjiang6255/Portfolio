// The character's body: one cloud of tiny ink particles.
// Every particle knows a spot on a person and a spot on the equipped gear, and the
// vertex shader blends between the two. Nothing is moved on the CPU, so the cost is
// two draw calls and a few small uniforms however many particles there are.
import * as THREE from "three";
import { U } from "./ink.js";

const COUNT = 6000;        // particles
const SIZE = 0.019;        // particle size, in world units
const NODES = 8;           // most moving parts a piece of gear can have
const PAST = 12, GAP = 0.035;   // remembered positions, and the seconds between them: loose smoke lags behind

// The person, as rounded bones: from, to, radius at each end, depth, share of the particles, limb.
// Limbs 1 to 4 (legs, then arms) swing about the height in `hinge` and bend at a knee or elbow.
const BONES = [
  [[0, 1.59, 0.02], [0, 1.65, 0.02], 0.14, 0.14, 1, 0.13, 0],
  [[0, 1.4, 0], [0, 1.5, 0], 0.07, 0.06, 1, 0.02, 0],
  [[0, 0.84, 0], [0, 1.33, 0], 0.145, 0.235, 0.62, 0.35, 0],
  [[-0.1, 0.84, 0], [-0.13, 0.06, 0], 0.105, 0.06, 1, 0.15, 1], [[0.1, 0.84, 0], [0.13, 0.06, 0], 0.105, 0.06, 1, 0.15, 2],
  [[-0.13, 0.05, 0.02], [-0.13, 0.05, 0.15], 0.055, 0.045, 1, 0.02, 1], [[0.13, 0.05, 0.02], [0.13, 0.05, 0.15], 0.055, 0.045, 1, 0.02, 2],
  [[-0.26, 1.33, 0], [-0.38, 0.76, 0.05], 0.07, 0.045, 1, 0.08, 3], [[0.26, 1.33, 0], [0.38, 0.76, 0.05], 0.07, 0.045, 1, 0.08, 4],
];
const hinge = limb => limb > 2 ? 1.33 : 0.84;

function person() {
  const pos = new Float32Array(COUNT * 3), limb = new Float32Array(COUNT * 2), total = BONES.reduce((s, b) => s + b[5], 0);
  for (let i = 0; i < COUNT; i++) {
    let pick = Math.random() * total, b = BONES[0];
    for (b of BONES) if ((pick -= b[5]) <= 0) break;
    const t = Math.random(), r = (b[2] + (b[3] - b[2]) * t) * Math.pow(Math.random(), 0.5) * (Math.random() < 0.2 ? 1.35 : 1);
    const y = Math.random() * 2 - 1, a = Math.random() * 6.283, c = Math.sqrt(1 - y * y);
    const at = k => b[0][k] + (b[1][k] - b[0][k]) * t;
    pos.set([at(0) + Math.cos(a) * c * r, at(1) + y * r, at(2) + Math.sin(a) * c * r * b[4]], i * 3);
    limb.set([b[6], hinge(b[6])], i * 2);
  }
  return [pos, limb];
}

// Spreads the particles over a piece of gear: part on its surfaces, part along its edges so the shape reads.
function scatter(parts) {
  const out = new Float32Array(COUNT * 4), tris = [], lines = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let area = 0, length = 0;
  parts.forEach(({ geo, dense }, node) => {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, e = new THREE.EdgesGeometry(geo, 30).attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a);
      area += b.clone().cross(c).length() * dense; tris.push([area, node, a.toArray(), b.toArray(), c.toArray()]);
    }
    for (let i = 0; i < e.count; i += 2) {
      a.fromBufferAttribute(e, i); b.fromBufferAttribute(e, i + 1).sub(a);
      length += b.length() * dense; lines.push([length, node, a.toArray(), b.toArray(), [0, 0, 0]]);
    }
  });
  const find = (list, x) => { let lo = 0, hi = list.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (list[m][0] < x) lo = m + 1; else hi = m; } return list[lo]; };
  for (let i = 0; i < COUNT; i++) {
    const [, node, o, u, v] = lines.length && Math.random() < 0.45 ? find(lines, Math.random() * length) : find(tris, Math.random() * area);
    let s = Math.random(), t = Math.random(); if (v.some(Boolean) && s + t > 1) { s = 1 - s; t = 1 - t; }
    for (let k = 0; k < 3; k++) out[i * 4 + k] = o[k] + u[k] * s + v[k] * t;
    out[i * 4 + 3] = node;
  }
  return new THREE.BufferAttribute(out, 4);
}

const vertexShader = /* glsl */ `
  attribute vec2 aLimb; attribute vec4 aGear, aRand;
  uniform mat4 uBody, uNode[${NODES}]; uniform vec3 uPast[${PAST}]; uniform float uSwing[5], uBend[5], uTwist;
  uniform float uForm, uT, uFloor, uMinPx; uniform vec2 uRes;
  vec3 curl(vec3 p, float t){
    return vec3(sin(p.y*5.1 + t*1.3) + sin(p.z*8.3 - t*1.9 + p.y*3.),
                sin(p.z*4.7 + t*1.1) + sin(p.x*7.9 - t*1.6),
                sin(p.x*5.3 - t*1.2) + sin(p.y*7.1 + t*1.7)) * .5;
  }
  vec2 turn(vec2 yz, float at, float a){ float y = yz.x - at, c = cos(a), s = sin(a); return vec2(at + y * c - yz.y * s, y * s + yz.y * c); }
  vec3 past(float lag){
    float i = clamp(lag / ${GAP}, 0., ${PAST - 1}. - .01); int k = int(i);
    return mix(uPast[k], uPast[k + 1], fract(i)) - uPast[0];
  }
  void main(){
    vec3 L = position;
    int limb = int(aLimb.x + .5);
    float high = L.y;
    if (limb > 0) {
      float joint = limb > 2 ? 1.05 : .46;
      L.yz = turn(L.yz, joint, uBend[limb] * smoothstep(joint + .07, joint - .07, L.y));   // knee or elbow, softly
      L.yz = turn(L.yz, aLimb.y, uSwing[limb]);                                            // hip or shoulder
      high = aLimb.y;
    }
    // Shoulders turn against the hips; the head keeps looking ahead.
    float tw = uTwist * clamp((high - 1.06) / .25, -1., 1.) * (1. - smoothstep(1.38, 1.5, high));
    L.xz = vec2(L.x * cos(tw) + L.z * sin(tw), L.z * cos(tw) - L.x * sin(tw));
    vec3 man = (uBody * vec4(L, 1.)).xyz, gear = (uNode[int(aGear.w + .5)] * vec4(aGear.xyz, 1.)).xyz;

    float f = smoothstep(0., 1., uForm * 1.5 - aRand.y * .5);          // each particle leaves at its own moment
    vec3 P = mix(man, gear, f), c = curl(position * 1.4 + aRand.xyz * .5, uT);
    P += c * (mix(.045, .01, f) + f * (1. - f) * .9);                  // drifting at rest, boiling mid-change
    float lag = .028 * aRand.z * aRand.z * (1. - f * .95), size = .65 + .7 * aRand.w;

    if (aRand.x < .3) {                                                // loose wisps that peel off and thin out
      float life = fract(uT * (.3 + .35 * aRand.z) + aRand.w * 7.);
      P += (c * .24 + vec3(0., .5 - .35 * f, 0.)) * life * life;
      lag += life * .34; size *= 1. - life;
    }
    P += past(lag);
    P.y = max(P.y, uFloor + .03);
    gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.);
    gl_PointSize = max(uMinPx, ${SIZE} * uRes.y * projectionMatrix[1][1] * .5 / gl_Position.w) * size;
    #ifdef GHOST
      if (aRand.y > .3) gl_Position = vec4(2., 2., 2., 1.);
    #endif
  }`;
const fragmentShader = `uniform vec3 uInk; void main(){ vec2 d = gl_PointCoord - .5; if (dot(d, d) > .25) discard; gl_FragColor = vec4(uInk, 1.); }`;

export class Smoke {
  constructor(scene) {
    const [pos, limb] = person(), rand = new Float32Array(COUNT * 4).map(Math.random), g = this.geometry = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aLimb", new THREE.BufferAttribute(limb, 2));
    g.setAttribute("aRand", new THREE.BufferAttribute(rand, 4));
    g.setAttribute("aGear", new THREE.BufferAttribute(new Float32Array(COUNT * 4), 4));
    this.swing = [0, 0, 0, 0, 0]; this.bend = [0, 0, 0, 0, 0];      // joint angles, set by the player
    this.past = [...Array(PAST)].map(() => new THREE.Vector3());
    this.nodes = [...Array(NODES)].map(() => new THREE.Matrix4());
    this.u = { ...U, uBody: { value: new THREE.Matrix4() }, uNode: { value: this.nodes }, uPast: { value: this.past }, uSwing: { value: this.swing }, uBend: { value: this.bend }, uTwist: { value: 0 }, uForm: { value: 0 }, uT: { value: 0 }, uFloor: { value: 0 } };
    const make = (order, extra) => {
      const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader, fragmentShader, depthWrite: false, ...extra }));
      m.frustumCulled = false; m.renderOrder = order; scene.add(m);
    };
    // Behind a building you still show through, as a thinner cloud.
    make(2, { defines: { GHOST: 1 }, depthFunc: THREE.GreaterDepth }); make(3, {});
    this.log = new Float32Array(64 * 4); this.head = 0; this.clock = 0; this.fresh = true;   // ring of time, x, y, z
  }
  // Call once per piece of gear at load, then `wear` the result.
  prepare(parts) {
    if (parts.length > NODES) throw new Error("gear has too many parts");
    return { parts, spots: scatter(parts) };
  }
  wear(gear) { this.parts = gear.parts; this.geometry.setAttribute("aGear", gear.spots); }

  update(dt, body, at, form, floor, still) {
    const { log, past, u } = this;
    u.uBody.value.copy(body); u.uForm.value = form; u.uFloor.value = floor; if (!still) u.uT.value += dt;
    if (this.parts) for (let i = 0; i < this.parts.length; i++) this.nodes[i].copy(this.parts[i].node.matrixWorld);
    this.clock += dt;
    if (this.fresh) {                                     // just landed somewhere new: forget the way here
      this.fresh = false;
      for (let i = 0; i < 64; i++) log.set(HERE(this.clock, at), i * 4);
    }
    // Log at most every 8 ms so the ring always covers the whole tail, even at 240 Hz.
    if (this.clock - log[this.head * 4] >= 0.008) this.head = (this.head + 1) % 64;
    const h = this.head * 4; log[h] = this.clock; log[h + 1] = at.x; log[h + 2] = at.y; log[h + 3] = at.z;
    past[0].copy(at);
    let n = 0, j = this.head;
    for (let i = 1; i < PAST; i++) {
      const t = this.clock - i * GAP;
      while (n < 62 && log[((j + 63) % 64) * 4] > t) { j = (j + 63) % 64; n++; }
      const a = j * 4, b = ((j + 63) % 64) * 4, k = Math.min(1, Math.max(0, (log[a] - t) / (log[a] - log[b] || 1)));
      past[i].set(log[a + 1] + (log[b + 1] - log[a + 1]) * k, log[a + 2] + (log[b + 2] - log[a + 2]) * k, log[a + 3] + (log[b + 3] - log[a + 3]) * k);
    }
  }
}
const HERE = (t, p) => [t - 1, p.x, p.y, p.z];
