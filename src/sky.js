// The patch of night sky behind the school: a constellation per course, in a band of faint stars.
// All the stars are one draw call and twinkle in the shader. Point at a constellation and its
// lines are inked in; click it to read about the course.
import * as THREE from "three";
import { lettering, LiveStrokes, U } from "./ink.js";

// Stars as [across, up, size], then which ones are joined.
const SHAPES = {
  airfoil: [[[-1, 0, 1.5], [-0.75, 0.3], [-0.2, 0.42, 1.2], [0.4, 0.22], [1, -0.16, 1.4], [0.3, -0.12], [-0.4, -0.18], [-0.82, -0.18]], [[0, 1, 2, 3, 4, 5, 6, 7, 0]]],
  nozzle: [[[-1, 0.55, 1.3], [-0.35, 0.18], [0.2, 0.36], [1, 0.6, 1.3], [-1, -0.55, 1.3], [-0.35, -0.18], [0.2, -0.36], [1, -0.6, 1.3], [0.62, 0, 1.6]], [[0, 1, 2, 3], [4, 5, 6, 7], [2, 8, 6]]],
  plane: [[[0, 0.85, 1.5], [0, 0.25, 1.2], [-1, -0.15, 1.3], [1, -0.15, 1.3], [0, -0.15], [0, -0.6, 1.2], [-0.38, -0.78], [0.38, -0.78]], [[0, 1, 4, 5], [1, 2, 4, 3, 1], [6, 5, 7]]],
  flame: [[[0.05, 0.95, 1.5], [0.42, 0.3], [0.55, -0.3, 1.2], [0.2, -0.75], [-0.25, -0.75], [-0.55, -0.25, 1.2], [-0.3, 0.2], [0.02, -0.2, 1.3]], [[0, 1, 2, 3, 4, 5, 6, 0], [3, 7, 4]]],
  shock: [[[0, 0.9, 1.1], [-0.55, 0.5], [-0.8, 0, 1.5], [-0.55, -0.5], [0, -0.9, 1.1], [-0.35, 0, 1.4], [0.85, 0.38, 1.2], [0.85, -0.38, 1.2]], [[0, 1, 2, 3, 4], [5, 6, 7, 5]]],      // a bow shock ahead of a wedge
};
const MID = [42.2, 4, -24.4], SIZE = 1.9, SPOTS = [[0, 0.3], [2.7, 3.9], [-2.6, 3.6], [2.6, -3.3], [-2.7, -3.2]];
// The sky is one flat sheet. TURN swings it round (0 faces the front like the buildings, below 0
// faces in towards the island) and LEAN tips it back.
const TURN = -0.3, LEAN = 1.1, c = Math.cos, n = Math.sin;
const R = [c(TURN), 0, -n(TURN)], T = [-n(TURN) * n(LEAN), c(LEAN), -c(TURN) * n(LEAN)], N = [n(TURN) * c(LEAN), n(LEAN), c(TURN) * c(LEAN)];      // right, up, and the way it faces
const at = (u, v, deep = 0) => MID.map((m, i) => m + R[i] * u + T[i] * v - N[i] * deep);
const PEN = 9, TAIL = 3;

export class Sky {
  constructor(courses, ink, bob, scene) {
    this.hot = { value: -1 }; this.time = { value: 0 }; this.bob = bob; this.words = []; this.lines = []; this.picks = []; this.ids = [];
    const pos = [], star = [], add = (p, size, group) => { pos.push(...p); star.push(size, ink.rand(), group); };
    const turn = new THREE.Matrix4().makeBasis(new THREE.Vector3(...R), new THREE.Vector3(...T), new THREE.Vector3(...N));
    courses.map((c, i) => [c, "course:" + i]).filter(([c]) => c.stars).slice(0, SPOTS.length).forEach(([course, id], k) => {      // only courses given `stars`; the id is the course's place in the whole list
      const [cu, cv] = SPOTS[k], [stars, joins] = SHAPES[course.stars] || SHAPES.plane, p = (u, v) => at(cu + u * SIZE, cv + v * SIZE), mine = [];
      for (const j of joins) for (let i = 0; i < j.length - 1; i++) {                       // lines stop short of the stars, as on a star chart
        const a = stars[j[i]], b = stars[j[i + 1]], c = 0.12 / Math.hypot(b[0] - a[0], b[1] - a[1]), m = t => p(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), line = [m(c), m(1 - c)];
        ink.line(...line, 0.03, 0); mine.push(line);
      }
      for (const [u, v, q = 0.9] of stars) add(p(u, v), q * 0.24, k);
      const low = Math.min(...stars.map(q => q[1])) * SIZE - 0.72, word = lettering(course.short || course.name, 0.5, 4.6, 400);
      word.quaternion.setFromRotationMatrix(turn); word.position.set(...at(cu, cv + low)); word.userData = { y: word.position.y, u: cu, v: cv + low }; scene.add(word); this.words.push(word);
      this.lines.push(mine); this.ids.push(id); this.picks.push({ id, at: at(cu, cv + (low + SIZE) / 2 - 0.2), R, T, N, w: 2.2, h: (SIZE - low) / 2 + 0.2 });
    });
    for (let i = 0; i < 190; i++) {                            // a loose band of faint stars, thickest along its middle
      const u = -4.9 + ink.rand() * 15, v = u * 0.45 + 0.5 + (ink.rand() + ink.rand() + ink.rand() - 1.5) * 5, big = ink.rand() ** 3, clear = this.words.some(w => Math.abs(u - w.userData.u) < 2.1 && Math.abs(v - w.userData.v) < 0.6);
      const busy = SPOTS.some(([a, b]) => Math.abs(u - a) < 2.2 && Math.abs(v - b) < 1.8);
      if (!clear && !(busy && ink.rand() < 0.7)) add(at(u, v, 1), 0.05 + big * (busy ? 0.04 : 0.13), -9);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("star", new THREE.Float32BufferAttribute(star, 3));
    const dots = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { ...U, uBob: bob, uHot: this.hot, uTime: this.time }, transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `
        attribute vec3 star; uniform float uBob, uHot, uTime, uDraw; uniform vec2 uRes, uOrigin; varying float vPx;
        void main(){
          vec4 c = projectionMatrix * viewMatrix * vec4(position + vec3(0., uBob, 0.), 1.);
          float beat = sin(uTime * (.8 + star.y * 1.8) + star.y * 40.), grow = .85 + .3 * beat * abs(beat);      // lingers, then glints
          if (abs(star.z - uHot) < .5) grow *= 1.45;
          grow *= clamp((uDraw - length(position.xz - uOrigin) - 4.) / 6., 0., 1.);
          vPx = max(2.2, star.x * grow * uRes.y * projectionMatrix[1][1] / c.w);
          gl_PointSize = vPx; gl_Position = grow <= 0. ? vec4(2., 2., 2., 1.) : c;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uInk; varying float vPx;
        void main(){                                             // four points, pinched in at the middle
          vec2 p = abs(gl_PointCoord * 2. - 1.); float d = sqrt(p.x) + sqrt(p.y * .8), soft = 2.4 / vPx;
          gl_FragColor = vec4(uInk, 1. - smoothstep(1. - soft, 1. + soft * .4, d));
        }`,
    }));
    dots.frustumCulled = false; scene.add(dots);
    this.pen = new LiveStrokes(PEN + TAIL); scene.add(this.pen.mesh);
  }
  // Which constellation is being pointed at (or none).
  point(id) {
    const k = this.ids.indexOf(id); if (k === this.hot.value) return;
    this.hot.value = k; this.since = performance.now();
  }
  update(time) {
    this.time.value = time; const y = this.bob.value;
    for (const w of this.words) w.position.y = w.userData.y + y;
    const lines = this.lines[this.hot.value] || [], done = (performance.now() - this.since) / 450 * lines.length;
    for (let i = 0; i < PEN; i++) {                            // ink the lines in, one after another
      const l = lines[i], t = Math.min(1, Math.max(0, done - i)); if (!l || !t) { this.pen.set(i, 0, 0, 0, 0, 0, 0, 0); continue; }
      const [a, b] = l; this.pen.set(i, a[0], a[1] + y, a[2], a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + y, a[2] + (b[2] - a[2]) * t, 0.1);
    }
    const turn = time / 8, n = Math.floor(turn), f = (turn - n - 0.7) * 8 / 0.9;      // a shooting star every eight seconds
    for (let i = 0; i < TAIL; i++) {
      if (f < 0 || f > 1) { this.pen.set(PEN + i, 0, 0, 0, 0, 0, 0, 0); continue; }
      const p = t => at(-7.5 + (n * 3.7) % 5 + t * 12, 8.5 - (n * 2.3) % 3 - t * 6, 2), h = f - i * 0.07, a = p(h), b = p(h - 0.07);
      this.pen.set(PEN + i, ...a, ...b, 0.13 * Math.sin(f * 3.14) * (1 - i / TAIL));
    }
    this.pen.flush();
  }
}
