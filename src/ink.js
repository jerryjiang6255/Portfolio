// The drawing style. Two shaders do all the work:
//   fill: flat paper, with loose pen hatching on faces turned away from the light
//   line: thin pen strokes with a hand wobble; each edge is gone over a few times
// The whole static world is merged into one fill mesh and two line meshes (long strokes, tiny marks),
// so it costs three draw calls however many buildings there are.
import * as THREE from "three";

export const U = {
  uInk: { value: new THREE.Vector3(0, 0, 0) },
  uPaper: { value: new THREE.Vector3(1, 1, 1) },
  uDraw: { value: 0 },                       // radius drawn so far (opening animation)
  uOrigin: { value: new THREE.Vector2(0, 5) },
  uRes: { value: new THREE.Vector2(1, 1) },
  uMinPx: { value: 0.9 },
  uFar: { value: 34 },                       // camera distance: ink only pales well beyond it, however far you zoom out
  uBob: { value: 0 },                        // raises a whole sketch; only floating ones change it
};
const WEIGHT = 0.45;   // overall line thickness: one number to make the whole drawing lighter or heavier
export function setNight(on) {
  U.uInk.value.setScalar(on ? 1 : 0);
  U.uPaper.value.setScalar(on ? 0 : 1);
}

const FADE = "uniform float uFar; float fade(float d){ return 1. - .75 * smoothstep(uFar + 14., uFar + 71., d); }";      // ink pales in the distance
const HATCH = /* glsl */ `
  float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.85); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
  }
  // Quick parallel pen strokes, uneven in spacing and pressure, lifting off here and there.
  // Settles to a flat tint when too small to resolve, so it never shimmers.
  float hatch(vec2 p, vec2 dir, float density, float weight){
    float s = dot(p, dir) * density, v = s + (noise(p * .9) - .5) * .9, row = floor(v);
    float along = dot(p, vec2(-dir.y, dir.x));
    float w = weight * (.45 + 1.1 * noise(vec2(along * 1.3, row * 7.1)));
    w *= smoothstep(.1, .24, noise(vec2(along * .8 + 40., row * 3.7)));
    float aa = fwidth(s) + .001, c = .5 + (hash(vec2(row, 3.)) - .5) * .35;
    float l = 1. - smoothstep(w - aa, w + aa, abs(fract(v) - c) * 2.);
    return mix(l * step(.02, w), weight, smoothstep(.8, 1.5, aa));
  }
`;

// `moves` (a number) is for sketches whose pieces shift about separately, `pose` for one that moves as a whole: see `build`.
const fillMaterial = (uniforms, moves, pose) => new THREE.ShaderMaterial({
  uniforms, defines: { ...(moves && { MOVES: moves }), ...(pose && { POSE: 1 }) },
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `
    attribute float tone;
    uniform float uBob;
    #ifdef MOVES
      attribute float who; uniform vec3 uMove[MOVES];
    #endif
    #ifdef POSE
      uniform mat4 uPose;
    #endif
    varying vec3 vP; varying vec3 vN; varying float vTone; varying float vD; varying float vLit;
    void main(){
      vP = position; vN = normal; vTone = tone;
      vec3 at = position + vec3(0., uBob, 0.);
      #ifdef MOVES
        at += uMove[int(who + .5)]; if (tone > .5 && tone < 1.5) vP = at;      // shadows are part of the ground, so their hatching stays put
      #endif
      vec3 facing = normal;
      #ifdef POSE
        at = (uPose * vec4(at, 1.)).xyz; facing = mat3(uPose) * normal;       // the hatching stays with the shape, the light doesn't
      #endif
      vLit = dot(facing, vec3(-.42, .84, .34));
      vec4 mv = viewMatrix * vec4(at, 1.); vD = -mv.z;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uInk, uPaper; uniform float uDraw; uniform vec2 uOrigin;
    varying vec3 vP; varying vec3 vN; varying float vTone; varying float vD; varying float vLit;
    ${HATCH} ${FADE}
    void main(){
      vec3 a = abs(vN);
      vec2 p = a.y > .75 ? vP.xz : (a.x > a.z ? vP.zy : vP.xy);
      float ink = 0.;
      float open = noise(p * .42 + 11.);                                     // shading breaks off into blank paper
      if (vTone > 2.5) ink = max(hatch(p, vec2(.8, .6), 6.5, .26), hatch(p, vec2(-.75, .66), 6., .22) * step(.45, open));   // window glass
      else if (vTone > 1.5) ink = 1.;                                             // solid black
      else if (vTone > .5) ink = hatch(p, vec2(.8, .6), 6.2, .19 * smoothstep(.12, .4, open));           // cast shadow
      else if (vTone > -.5) {
        if (vLit < .02) ink = hatch(p, vec2(.94, .34), 5.2, .16 * smoothstep(.2, .45, open));
        if (vLit < -.3) ink = max(ink, hatch(p, vec2(.5, .86), 4.8, .14 * smoothstep(.4, .62, open)));
      }
      float r = length(vP.xz - uOrigin) + max(vP.y, 0.) * .8 + noise(vP.xz * 1.5) * 3.;
      ink *= 1. - smoothstep(uDraw - 8., uDraw - 5., r);
      gl_FragColor = vec4(mix(uPaper, uInk, ink * fade(vD)), 1.);
    }`,
});

function lineMaterial(live, uniforms = U, moves = 0, pose = false) {
  return new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    defines: { ...(live && { LIVE: 1 }), ...(moves && { MOVES: moves }), ...(pose && { POSE: 1 }) },
    vertexShader: /* glsl */ `
      attribute vec3 iA, iB; attribute vec4 iS;   // ends; width, wobble seed, where this piece starts and stops along its stroke
      uniform vec2 uRes, uOrigin; uniform float uDraw, uMinPx, uBob;
      #ifdef MOVES
        attribute float iW; uniform vec3 uMove[MOVES];
      #endif
      #ifdef POSE
        uniform mat4 uPose;
      #endif
      varying float vD;
      // Two slow waves and a small tremor, different for every stroke.
      vec3 wob(vec3 p, float s){
        return vec3(sin(p.y*1.3 + p.z*.9 + s) + .4*sin(p.z*3.7 + p.y*3.1 + s*2.),
                    sin(p.x*1.1 + p.z*.8 + s*1.7) + .4*sin(p.x*3.5 + p.z*2.9 + s),
                    sin(p.x*1. + p.y*1.4 + s*2.3) + .4*sin(p.x*3.9 + p.y*3.1 + s)) * .017;
      }
      void main(){
        float t = position.x;
        vec3 dir = iB - iA + vec3(1e-5);
        #ifndef LIVE
          vec3 m = (iA + iB) * .5;
          float shown = clamp((uDraw - length(m.xz - uOrigin) - max(m.y, 0.) * .8) / 5., 0., 1.);
          t *= shown;
          vec3 P = mix(iA, iB, t); P += wob(P, iS.y); P.y += uBob;
          #ifdef MOVES
            P += uMove[int(iW + .5)];
          #endif
          vec3 own = P;
          #ifdef POSE
            P = (uPose * vec4(P, 1.)).xyz; dir = mat3(uPose) * dir;
          #endif
        #else
          float shown = 1.;
          vec3 P = mix(iA, iB, t);
        #endif
        P += normalize(cameraPosition - P) * .07;             // sit just in front of the surface
        vec4 c = projectionMatrix * viewMatrix * vec4(P, 1.);
        vec4 e = projectionMatrix * viewMatrix * vec4(P + normalize(dir) * .05, 1.);
        vec2 s = (e.xy / e.w - c.xy / c.w) * uRes;
        s = length(s) > 1e-5 ? normalize(s) : vec2(1., 0.);
        float px = max(uMinPx, iS.x * ${WEIGHT} * uRes.y * projectionMatrix[1][1] * .5 / c.w);
        #ifndef LIVE
          float T = mix(iS.z, iS.w, t);
          px *= (.95 + .35 * sin(dot(own, vec3(1.1, 1.7, .9)) + iS.y * 5.))          // pen pressure
              * (.45 + .55 * smoothstep(0., .1, T) * smoothstep(1., .9, T));        // light at both ends
        #endif
        c.xy += vec2(-s.y, s.x) * position.y * px / uRes * c.w;
        vD = c.w;
        gl_Position = (shown <= 0. || iS.x <= 0.) ? vec4(2., 2., 2., 1.) : c;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uInk, uPaper; varying float vD; ${FADE}
      void main(){ gl_FragColor = vec4(mix(uPaper, uInk, fade(vD)), 1.); }`,
  });
}

function strokeGeometry(segments) {
  const g = new THREE.InstancedBufferGeometry(), pos = [], idx = [];
  for (let i = 0; i <= segments; i++) pos.push(i / segments, -1, 0, i / segments, 1, 0);
  for (let i = 0; i < segments; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

// A small pool of strokes rewritten every frame: dust, dash streaks, gear trails, propellers.
export class LiveStrokes {
  constructor(count) {
    this.A = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.B = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.S = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage);
    const g = strokeGeometry(1);
    g.setAttribute("iA", this.A); g.setAttribute("iB", this.B); g.setAttribute("iS", this.S);
    g.instanceCount = count;
    this.mesh = new THREE.Mesh(g, lineMaterial(true));
    this.mesh.frustumCulled = false;
  }
  set(i, ax, ay, az, bx, by, bz, w) {
    this.A.setXYZ(i, ax, ay, az); this.B.setXYZ(i, bx, by, bz); this.S.setX(i, w);
  }
  flush() { this.A.needsUpdate = this.B.needsUpdate = this.S.needsUpdate = true; }
}

// Lettering: text drawn once to a canvas, then inked like everything else.
export function lettering(text, height, maxWidth = Infinity, weight = 500) {
  const px = 128, font = `${weight} ${px}px "Shantell Sans", "Comic Sans MS", sans-serif`;
  const c = document.createElement("canvas"), x = c.getContext("2d");
  x.font = font;
  c.width = Math.min(2048, Math.ceil(x.measureText(text).width + 24)); c.height = Math.ceil(px * 1.4);
  x.font = font; x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
  x.fillText(text, c.width / 2, c.height / 2 + 6, c.width - 10);
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8;
  let h = height * 1.4, w = h * c.width / c.height;
  if (w > maxWidth) { h *= maxWidth / w; w = maxWidth; }
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
    uniforms: { ...U, map: { value: tex } }, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 vUv; varying vec3 vP;
      void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz;
        w.xyz += normalize(cameraPosition - w.xyz) * .05; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 uInk; uniform float uDraw; uniform vec2 uOrigin;
      varying vec2 vUv; varying vec3 vP;
      void main(){ float r = length(vP.xz - uOrigin) + max(vP.y, 0.) * .8;
        gl_FragColor = vec4(uInk, texture2D(map, vUv).a * (1. - smoothstep(uDraw - 5., uDraw - 2., r))); }`,
  }));
}

// Collects shapes, then bakes them into the static meshes.
const LIGHT = [0.5, -0.36];   // how far shadows slide per unit of height
export class Sketch {
  constructor() { this.pos = []; this.nor = []; this.tone = []; this.A = []; this.B = []; this.S = []; this.who = []; this.W = []; this.id = 0; this.seed = 1; }

  rand() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }

  poly(pts, tone = 0, normal) {
    const [a, b, c] = pts, u = [0, 1, 2].map(i => b[i] - a[i]), v = [0, 1, 2].map(i => c[i] - a[i]);
    let n = normal || [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1; n = n.map(k => k / l);
    for (let i = 1; i < pts.length - 1; i++)
      for (const p of [pts[0], pts[i], pts[i + 1]]) { this.pos.push(...p); this.nor.push(...n); this.tone.push(tone); this.who.push(this.id); }
  }

  // An edge, sketched: a main stroke, then `again` lighter ones that miss it slightly and
  // run past the corners. Long strokes are split so the opening animation can draw them outwards.
  line(a, b, w = 0.06, again = 2) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, n = Math.ceil(len / 3);
    if (len < 0.5) again = 0; else if (len < 1.6) again = Math.min(again, 1);
    for (let k = 0; k <= again; k++) {
      const over = (k ? Math.min(len * 0.12, 0.12 + this.rand() * 0.3) : 0.03) / len, end = (k ? 0.1 : 0.02) * Math.min(1, len / 2), seed = k ? this.rand() * 6 : 0;
      const p = a.map((v, i) => v - (b[i] - v) * over + (this.rand() - 0.5) * end), q = b.map((v, i) => v + (v - a[i]) * over + (this.rand() - 0.5) * end);
      const at = t => [0, 1, 2].map(i => p[i] + (q[i] - p[i]) * t);
      for (let i = 0; i < n; i++) { this.A.push(...at(i / n)); this.B.push(...at((i + 1) / n)); this.S.push(w * (k ? 0.5 : 1), seed, i / n, (i + 1) / n); this.W.push(this.id); }
    }
  }
  // A faint construction line, running well past both ends.
  guide(a, b, past) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, p = past * (0.6 + this.rand() * 0.7) / len, q = past * (0.6 + this.rand() * 0.7) / len;
    this.line(a.map((v, i) => v - (b[i] - v) * p), b.map((v, i) => v + (v - a[i]) * q), 0.02, 0);
  }
  path(pts, w, closed = false) {
    for (let i = 0; i < pts.length - 1; i++) this.line(pts[i], pts[i + 1], w, 0);
    if (closed) this.line(pts[pts.length - 1], pts[0], w, 0);
  }

  // Any convex shape: corner points, and faces as lists of corner numbers.
  solid(v, faces, { tone = 0, shadow = true, w = 0.065, edges = true, guide = 0 } = {}) {
    const base = Math.min(...v.map(p => p[1])) + 0.01;
    const mid = [0, 1, 2].map(i => v.reduce((s, p) => s + p[i], 0) / v.length), seen = new Set();
    for (const f of faces) {
      const p = f.map(i => v[i]), c = [0, 1, 2].map(i => p.reduce((s, q) => s + q[i], 0) / p.length);
      const a = p[0], b = p[1], d = p[2], u = b.map((k, i) => k - a[i]), t = d.map((k, i) => k - a[i]);
      let n = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]];
      if (n[0] * (c[0] - mid[0]) + n[1] * (c[1] - mid[1]) + n[2] * (c[2] - mid[2]) < 0) n = n.map(k => -k);
      this.poly(p, tone, n);
      if (edges) f.forEach((i, k) => {
        const j = f[(k + 1) % f.length], key = i < j ? i + "_" + j : j + "_" + i;
        if (!seen.has(key)) { seen.add(key); this.line(v[i], v[j], v[i][1] < base && v[j][1] < base ? w * 1.5 : w);      // heavier where it meets the ground
          if (guide && Math.hypot(...v[i].map((q, m) => q - v[j][m])) > 1.5) this.guide(v[i], v[j], guide);
        }
      });
    }
    if (shadow) this.shadow(v);
  }
  shadow(v) {
    const p = v.map(q => [q[0] + q[1] * LIGHT[0], q[2] + q[1] * LIGHT[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = list => { const h = []; for (const q of list) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
    const hull = [...half(p), ...half(p.slice().reverse())];
    if (hull.length > 2) this.poly(hull.map(q => [q[0], 0.025, q[1]]), 1, [0, 1, 0]);
  }
  // x, z are the centre; y is the bottom.
  box(x, y, z, w, h, d, o) {
    const X = [x - w / 2, x + w / 2], Y = [y, y + h], Z = [z - d / 2, z + d / 2], v = [];
    for (const a of X) for (const b of Y) for (const c of Z) v.push([a, b, c]);
    this.solid(v, [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]], o);
  }
  // n-sided column, cone (r1 = 0) or anything between.
  prism(n, x, y, z, r0, r1, h, o, turn = Math.PI / n) {
    const v = [], f = [], ring = (r, yy) => { for (let i = 0; i < n; i++) { const a = turn + i / n * Math.PI * 2; v.push([x + Math.cos(a) * r, yy, z + Math.sin(a) * r]); } };
    ring(r0, y);
    if (r1 > 0) ring(r1, y + h); else v.push([x, y + h, z]);
    const base = [...Array(n).keys()]; f.push(base);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push(r1 > 0 ? [i, j, n + j, n + i] : [i, j, n]); }
    if (r1 > 0) f.push(base.map(i => i + n));
    this.solid(v, f, o);
  }
  // Dark window glass standing on the line a-b.
  glass(a, b, h) { this.poly([a, b, [b[0], b[1] + h, b[2]], [a[0], a[1] + h, a[2]]], 3); }
  // Rectangle drawn on a wall that faces the camera (+z).
  frame(x, y, z, w, h, t = 0.05) {
    const a = [x - w / 2, y, z], b = [x + w / 2, y, z], c = [x + w / 2, y + h, z], d = [x - w / 2, y + h, z];
    this.line(a, b, t); this.line(b, c, t); this.line(c, d, t); this.line(d, a, t);
  }

  // `bob` is a { value } that moves this whole sketch up and down. `moves` is a list of vectors:
  // whatever was drawn while `id` was 3 is shifted by the fourth one, and so on.
  // `pose` holds uniforms, with a matrix in `uPose` that places and turns the whole sketch.
  build(bob = U.uBob, moves, pose) {
    const uniforms = { ...U, uBob: bob, ...(moves && { uMove: { value: moves } }), ...pose };
    const f = new THREE.BufferGeometry();
    f.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    f.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    f.setAttribute("tone", new THREE.Float32BufferAttribute(this.tone, 1));
    if (moves) f.setAttribute("who", new THREE.Float32BufferAttribute(this.who, 1));
    // Short marks (leaves, grass) can't show a wobble, so they get the simplest possible strip.
    const ink = lineMaterial(false, uniforms, moves?.length, !!pose), strokes = (segments, want) => {
      const A = [], B = [], S = [], W = [], d = [0, 1, 2];
      for (let i = 0; i < this.A.length / 3; i++) {
        const short = Math.hypot(...d.map(k => this.A[i * 3 + k] - this.B[i * 3 + k])) < 0.5;
        if (short !== want) continue;
        for (const k of d) { A.push(this.A[i * 3 + k]); B.push(this.B[i * 3 + k]); }
        W.push(this.W[i]);
        S.push(this.S[i * 4], this.S[i * 4 + 1], ...(want ? [0.05, 0.95] : [this.S[i * 4 + 2], this.S[i * 4 + 3]]));      // marks skip the thinnest part of the taper
      }
      const g = strokeGeometry(segments);
      g.setAttribute("iA", new THREE.InstancedBufferAttribute(new Float32Array(A), 3));
      g.setAttribute("iB", new THREE.InstancedBufferAttribute(new Float32Array(B), 3));
      g.setAttribute("iS", new THREE.InstancedBufferAttribute(new Float32Array(S), 4));
      if (moves) g.setAttribute("iW", new THREE.InstancedBufferAttribute(new Float32Array(W), 1));
      g.instanceCount = A.length / 3;
      return new THREE.Mesh(g, ink);
    };
    const out = [new THREE.Mesh(f, fillMaterial(uniforms, moves?.length, !!pose)), strokes(4, false), strokes(1, true)];
    for (const m of out) { m.frustumCulled = false; m.matrixAutoUpdate = false; }
    for (const k in this) if (Array.isArray(this[k])) this[k] = [];      // the meshes have their own copies, so let these long lists go
    return out;
  }
}
