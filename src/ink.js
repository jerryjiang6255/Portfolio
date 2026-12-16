// The drawing style. Two shaders do all the work:
//   fill: flat paper, with pen hatching on faces turned away from the light
//   line: pen strokes of real thickness with a slight hand wobble
// The whole static world is merged into ONE fill mesh and ONE line mesh,
// so it costs two draw calls however many buildings there are.
import * as THREE from "three";

export const U = {
  uInk: { value: new THREE.Vector3(0, 0, 0) },
  uPaper: { value: new THREE.Vector3(1, 1, 1) },
  uDraw: { value: 0 },                       // radius drawn so far (opening animation)
  uOrigin: { value: new THREE.Vector2(0, 5) },
  uRes: { value: new THREE.Vector2(1, 1) },
  uMinPx: { value: 1.2 },
};
export function setNight(on) {
  U.uInk.value.setScalar(on ? 1 : 0);
  U.uPaper.value.setScalar(on ? 0 : 1);
}

const HATCH = /* glsl */ `
  float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.85); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
  }
  // Parallel pen strokes; fades to even grey when too small to resolve, so it never shimmers.
  float hatch(vec2 p, vec2 dir, float density, float weight){
    float n = noise(p * .9);
    float v = dot(p, dir) * density + (n - .5) * .55;
    float w = weight * (.55 + .8 * noise(p * vec2(1.7, 2.3) + floor(v) * 7.1));
    float aa = fwidth(dot(p, dir) * density) * .9 + .001;
    float l = 1. - smoothstep(w - aa, w + aa, abs(fract(v) - .5) * 2.);
    return mix(l, weight * .8, smoothstep(.7, 1.4, aa));
  }
  float fade(float d){ return 1. - .75 * smoothstep(48., 105., d); }
`;

export const fillMaterial = new THREE.ShaderMaterial({
  uniforms: U,
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `
    attribute float tone;
    varying vec3 vP; varying vec3 vN; varying float vTone; varying float vD;
    void main(){
      vP = position; vN = normal; vTone = tone;
      vec4 mv = viewMatrix * vec4(position, 1.); vD = -mv.z;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uInk, uPaper; uniform float uDraw; uniform vec2 uOrigin;
    varying vec3 vP; varying vec3 vN; varying float vTone; varying float vD;
    ${HATCH}
    void main(){
      vec3 a = abs(vN);
      vec2 p = a.y > .75 ? vP.xz : (a.x > a.z ? vP.zy : vP.xy);
      float ink = 0.;
      if (vTone > 1.5) ink = 1.;                                             // solid black
      else if (vTone > .5) ink = hatch(p, vec2(.8, .6), 3.4, .36);           // cast shadow
      else if (vTone > -.5) {
        float d = dot(vN, vec3(-.42, .84, .34));
        if (d < .02) ink = hatch(p, vec2(.707, .707), 3.6, .27);
        if (d < -.45) ink = max(ink, hatch(p, vec2(-.6, .8), 3.6, .25));
      }
      float r = length(vP.xz - uOrigin) + max(vP.y, 0.) * .8 + noise(vP.xz * 1.5) * 3.;
      ink *= 1. - smoothstep(uDraw - 8., uDraw - 5., r);
      gl_FragColor = vec4(mix(uPaper, uInk, ink * fade(vD)), 1.);
    }`,
});

function lineMaterial(live) {
  return new THREE.ShaderMaterial({
    uniforms: U,
    side: THREE.DoubleSide,
    defines: live ? { LIVE: 1 } : {},
    vertexShader: /* glsl */ `
      attribute vec3 iA, iB; attribute vec2 iS;   // ends; width + wobble seed
      uniform vec2 uRes, uOrigin; uniform float uDraw, uMinPx;
      varying float vD;
      vec3 wob(vec3 p, float s){
        return vec3(sin(p.y*1.9 + p.z*1.3 + s) + .5*sin(p.z*4.1 + p.y*3.3 + s*2.),
                    sin(p.x*1.6 + p.z*1.1 + s*1.7) + .5*sin(p.x*3.7 + s),
                    sin(p.x*1.4 + p.y*2.1 + s*2.3) + .5*sin(p.x*4.3 + p.y*3.1 + s)) * (.02 + .014*step(.01, s));
      }
      void main(){
        float t = position.x;
        vec3 dir = iB - iA + vec3(1e-5);
        #ifndef LIVE
          vec3 m = (iA + iB) * .5;
          float shown = clamp((uDraw - length(m.xz - uOrigin) - max(m.y, 0.) * .8) / 5., 0., 1.);
          t *= shown;
          vec3 P = mix(iA, iB, t); P += wob(P, iS.y);
        #else
          float shown = 1.;
          vec3 P = mix(iA, iB, t);
        #endif
        P += normalize(cameraPosition - P) * .07;             // sit just in front of the surface
        vec4 c = projectionMatrix * viewMatrix * vec4(P, 1.);
        vec4 e = projectionMatrix * viewMatrix * vec4(P + normalize(dir) * .05, 1.);
        vec2 s = (e.xy / e.w - c.xy / c.w) * uRes;
        s = length(s) > 1e-5 ? normalize(s) : vec2(1., 0.);
        float px = max(uMinPx, iS.x * uRes.y * projectionMatrix[1][1] * .5 / c.w);
        #ifndef LIVE
          px *= .85 + .3 * sin(dot(P, vec3(1.1, 1.7, .9)) + iS.y * 5.);   // pen pressure
        #endif
        c.xy += vec2(-s.y, s.x) * position.y * px / uRes * c.w;
        vD = c.w;
        gl_Position = (shown <= 0. || iS.x <= 0.) ? vec4(2., 2., 2., 1.) : c;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uInk, uPaper; varying float vD;
      void main(){ gl_FragColor = vec4(mix(uPaper, uInk, 1. - .75 * smoothstep(48., 105., vD)), 1.); }`,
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

// A small pool of strokes rewritten every frame: scarf, dust, dash streaks.
export class LiveStrokes {
  constructor(count) {
    this.A = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.B = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.S = new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2).setUsage(THREE.DynamicDrawUsage);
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
export function lettering(text, height, maxWidth = Infinity, weight = 700) {
  const px = 128, font = `${weight} ${px}px "Shantell Sans", "Comic Sans MS", sans-serif`;
  const c = document.createElement("canvas"), x = c.getContext("2d");
  x.font = font;
  c.width = Math.min(2048, Math.ceil(x.measureText(text).width + 24)); c.height = Math.ceil(px * 1.4);
  x.font = font; x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
  x.fillText(text, c.width / 2, c.height / 2 + 6, c.width - 10);
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8;
  let h = height * 1.4, w = h * c.width / c.height;
  if (w > maxWidth) { h *= maxWidth / w; w = maxWidth; }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
    uniforms: { ...U, map: { value: tex } }, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 vUv; varying vec3 vP;
      void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz;
        w.xyz += normalize(cameraPosition - w.xyz) * .05; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 uInk; uniform float uDraw; uniform vec2 uOrigin;
      varying vec2 vUv; varying vec3 vP;
      void main(){ float r = length(vP.xz - uOrigin) + max(vP.y, 0.) * .8;
        gl_FragColor = vec4(uInk, texture2D(map, vUv).a * (1. - smoothstep(uDraw - 5., uDraw - 2., r))); }`,
  }));
  return mesh;
}

// Collects shapes, then bakes them into the two static meshes.
const LIGHT = [0.5, -0.36];   // how far shadows slide per unit of height
export class Sketch {
  constructor() { this.pos = []; this.nor = []; this.tone = []; this.A = []; this.B = []; this.S = []; this.seed = 1; }

  rand() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }

  poly(pts, tone = 0, normal) {
    const [a, b, c] = pts, u = [0, 1, 2].map(i => b[i] - a[i]), v = [0, 1, 2].map(i => c[i] - a[i]);
    let n = normal || [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1; n = n.map(k => k / l);
    for (let i = 1; i < pts.length - 1; i++)
      for (const p of [pts[0], pts[i], pts[i + 1]]) { this.pos.push(...p); this.nor.push(...n); this.tone.push(tone); }
  }

  // A stroke. `twice` goes over it again, slightly off, the way a hand does.
  line(a, b, w = 0.06, twice = true) {
    const d = [0, 1, 2].map(i => b[i] - a[i]), len = Math.hypot(...d) || 1, n = Math.ceil(len / 3);
    const put = (p, q, w, s) => {
      for (let i = 0; i < n; i++) {
        const at = t => [0, 1, 2].map(k => p[k] + (q[k] - p[k]) * t);
        this.A.push(...at(i / n)); this.B.push(...at((i + 1) / n)); this.S.push(w, s);
      }
    };
    put(a, b, w, 0);
    if (twice && len > 0.5) {
      const o = 0.09 / len;
      put(a.map((v, i) => v - d[i] * o), b.map((v, i) => v + d[i] * o), w * 0.55, 1 + this.rand() * 5);
    }
  }
  path(pts, w, closed = false) {
    for (let i = 0; i < pts.length - 1; i++) this.line(pts[i], pts[i + 1], w, false);
    if (closed) this.line(pts[pts.length - 1], pts[0], w, false);
  }

  // Any convex shape: corner points, and faces as lists of corner numbers.
  solid(v, faces, { tone = 0, shadow = true, w = 0.06, edges = true, twice = true } = {}) {
    const mid = [0, 1, 2].map(i => v.reduce((s, p) => s + p[i], 0) / v.length), seen = new Set();
    for (const f of faces) {
      const p = f.map(i => v[i]), c = [0, 1, 2].map(i => p.reduce((s, q) => s + q[i], 0) / p.length);
      const a = p[0], b = p[1], d = p[2], u = b.map((k, i) => k - a[i]), t = d.map((k, i) => k - a[i]);
      let n = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]];
      if (n[0] * (c[0] - mid[0]) + n[1] * (c[1] - mid[1]) + n[2] * (c[2] - mid[2]) < 0) n = n.map(k => -k);
      this.poly(p, tone, n);
      if (edges) f.forEach((i, k) => {
        const j = f[(k + 1) % f.length], key = i < j ? i + "_" + j : j + "_" + i;
        if (!seen.has(key)) { seen.add(key); this.line(v[i], v[j], w, twice); }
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
  // Rectangle drawn on a wall that faces the camera (+z).
  frame(x, y, z, w, h, t = 0.05) {
    const a = [x - w / 2, y, z], b = [x + w / 2, y, z], c = [x + w / 2, y + h, z], d = [x - w / 2, y + h, z];
    this.line(a, b, t); this.line(b, c, t); this.line(c, d, t); this.line(d, a, t);
  }
  window(x, y, z, w, h) { this.frame(x, y, z, w, h); this.line([x, y, z], [x, y + h, z], 0.035, false); this.line([x - w / 2, y + h / 2, z], [x + w / 2, y + h / 2, z], 0.035, false); }

  build() {
    const f = new THREE.BufferGeometry();
    f.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    f.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    f.setAttribute("tone", new THREE.Float32BufferAttribute(this.tone, 1));
    const g = strokeGeometry(5);
    g.setAttribute("iA", new THREE.InstancedBufferAttribute(new Float32Array(this.A), 3));
    g.setAttribute("iB", new THREE.InstancedBufferAttribute(new Float32Array(this.B), 3));
    g.setAttribute("iS", new THREE.InstancedBufferAttribute(new Float32Array(this.S), 2));
    g.instanceCount = this.A.length / 3;
    const out = [new THREE.Mesh(f, fillMaterial), new THREE.Mesh(g, lineMaterial(false))];
    for (const m of out) { m.frustumCulled = false; m.matrixAutoUpdate = false; }
    return out;
  }
}
