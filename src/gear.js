// Gear: things that snap onto the mount on the character's back.
//
// Every piece is built once at load and simply shown or hidden, so swapping
// never stutters. To add one, copy an entry, change it, and name it in a job's
// `gear` in content.js. Each entry has:
//   name, blurb, icon   shown on the page and the button
//   dash                how the dash moves (numbers fall back to FEEL in player.js)
//   rest                how far the piece tips back when you're on foot (radians)
//   build(kit)          its parts; `form` runs 0 (on foot) to 1 (flying)
//   trail(t, form, pen) strokes drawn behind it while flying
import * as THREE from "three";

// A solid with shared corners, so its drawn outline has no gaps.
function shape(points, faces) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(points.flat(), 3));
  g.setIndex(faces.flat()); g.computeVertexNormals();
  return g;
}
const lathe = (pts, n = 20) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);

export const GEAR = {
  nozzle: {
    name: "Rocket nozzle",
    blurb: "A hard, straight burn. The bell opens wider the higher you are.",
    icon: "M24 6h16v9q0 5-3 8 11 8 14 25H13q3-17 14-25-3-3-3-8z M20 36h24 M24 52l3 7 5-5 5 5 3-7",
    dash: { speed: 31, time: 0.25, wait: 0.7, lift: 5 },
    rest: 0.55, pull: 2.4,
    build({ add, ink, paper, rim }) {
      const g = new THREE.Group();
      add(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 16), ink, g, 0, 0.12, 0);
      const bell = lathe([[0.3, -0.42], [0.27, -0.28], [0.2, -0.12], [0.1, 0]]);
      add(bell, rim, g); add(bell, paper, g);
      const skirt = new THREE.Group(); skirt.position.y = -0.38; g.add(skirt);           // the part that adapts
      const s = lathe([[0.37, -0.26], [0.345, -0.13], [0.3, 0]]);
      add(s, rim, skirt); add(s, paper, skirt);
      add(new THREE.CircleGeometry(0.355, 20).rotateX(Math.PI / 2), ink, skirt, 0, -0.245, 0);
      add(new THREE.TorusGeometry(0.315, 0.022, 6, 20).rotateX(Math.PI / 2), ink, skirt, 0, 0, 0);
      const tip = new THREE.Object3D(); tip.position.y = -0.27; skirt.add(tip);
      let open = 0;
      return { group: g, tip, update(dt, form, height) {
        open += (Math.min(1, height / 3.5) - open) * (1 - Math.exp(-8 * dt));
        const w = 1 + open * 0.45; skirt.scale.set(w, 0.8 + form * 0.2 + open * 0.5, w);
      } };
    },
    trail(t, k, pen) {                                    // exhaust with shock diamonds
      let a = 0, r = 0.3;
      for (let i = 0; i < 5; i++) {
        const l = (0.62 - i * 0.05) * k * (0.9 + 0.2 * Math.random()), m = a + l / 2, b = a + l, w = r * k;
        pen(a, i ? 0.03 : w, 0, m, i ? w : 0.03, 0, 0.065); pen(a, i ? -0.03 : -w, 0, m, i ? -w : -0.03, 0, 0.065);
        pen(m, i ? w : 0.03, 0, b, 0.03, 0, 0.065); pen(m, i ? -w : -0.03, 0, b, -0.03, 0, 0.065);
        a = b; r *= 0.84;
      }
      const j = Math.random() * 0.4; pen(0.1, 0.4, 0, 1.3 + j, 0.52, 0, 0.045); pen(0.1, -0.4, 0, 1.5 - j, -0.52, 0, 0.045);
    },
  },

  fan: {
    name: "Open fan",
    blurb: "A long, gentle push you can steer. In the air it lets you glide.",
    icon: "M32 26q-9-12-3-21 8 7 7 20z M37 29q12-9 21-3-7 8-20 7z M35 38q9 12 3 21-8-7-7-20z M27 35q-12 9-21 3 7-8 20-7z M32 26a6 6 0 1 0 .1 0z",
    dash: { speed: 18.5, time: 0.52, wait: 0.75, steer: 9, glide: 0.9 },
    rest: Math.PI / 2, pull: 1.4,
    build({ add, ink, paper, rim }) {
      const g = new THREE.Group();
      const cowl = lathe([[0, -0.16], [0.1, -0.12], [0.16, 0], [0.16, 0.2], [0.1, 0.28]]);
      add(cowl, rim, g); add(cowl, paper, g);
      const blades = (n, r, chord, twist, y, mat) => {
        const spin = new THREE.Group(); spin.position.y = y; g.add(spin);
        const p = [], f = [];
        for (let i = 0; i < n; i++) {                       // swept blades, merged into one piece
          const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), o = p.length;
          for (const [q, w, sweep] of [[0.12, 0.6, 0], [0.55, 1, 0.02], [1, 0.55, 0.13]]) for (const e of [-1, 1]) {
            const x = r * q, z = e * chord * w + sweep, h = e * chord * w * twist * (1.2 - q * 0.6);
            p.push([x * c - z * s, h, x * s + z * c]);
          }
          f.push([o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 5, o + 2, o + 5, o + 4]);
        }
        add(shape(p, f), mat, spin); return spin;
      };
      const rotor = blades(9, 0.66, 0.085, 0.5, 0, ink);
      const still = blades(7, 0.46, 0.035, 0.3, 0.17, ink);    // the fixed vanes behind the rotor
      const tip = new THREE.Object3D(); tip.position.y = -0.12; g.add(tip);
      let speed = 0;
      return { group: g, tip, update(dt, form, height, run) {
        speed += ((2 + run * 9 + form * 34) - speed) * (1 - Math.exp(-(form > 0.5 ? 14 : 3) * dt));
        rotor.rotation.y += speed * dt; still.scale.setScalar(0.85 + form * 0.15);
      } };
    },
    trail(t, k, pen) {                                    // spiralling wake from the blade tips
      for (let b = 0; b < 3; b++) for (let i = 0; i < 8; i++) {
        const at = j => { const u = j * 0.3 * k, a = t * 22 + b * 2.094 - j * 0.75, r = 0.62 - j * 0.028; return [u, Math.cos(a) * r, Math.sin(a) * r]; };
        pen(...at(i), ...at(i + 1), 0.06 - i * 0.004);
      }
    },
  },

  hypersonic: {
    name: "Hypersonic glider",
    blurb: "Very fast, very short. Watch for the shock wave.",
    icon: "M32 4L50 56 38 51H26L14 56z M32 4V51 M8 60L27 14 M56 60L37 14",
    dash: { speed: 52, time: 0.16, wait: 0.85 },
    rest: 0.12, pull: 4,
    build({ add, ink, paper, rim }) {
      const g = new THREE.Group(), hull = new THREE.Group(); g.add(hull);
      // Sharp-nosed delta. Local +y is forward in flight and -z is up.
      const d = shape([[0, 1.05, 0.02], [-0.56, -0.5, 0.05], [0.56, -0.5, 0.05], [0, -0.5, -0.2], [0, -0.5, 0.16]],
        [[0, 3, 1], [0, 2, 3], [0, 1, 4], [0, 4, 2], [1, 3, 4], [3, 2, 4]]);
      add(d, rim, hull); add(d, paper, hull);
      add(shape([[0, 1.08, 0], [-0.135, 0.68, -0.005], [0.135, 0.68, -0.005], [0, 0.68, -0.09]], [[0, 3, 1], [0, 2, 3], [1, 3, 2], [0, 1, 2]]), ink, hull);   // hot nose
      for (const q of [-1, 1]) add(shape([[q * 0.3, 0.02, -0.07], [q * 0.3, -0.5, -0.08], [q * 0.4, -0.56, -0.36], [q * 0.33, 0.02, -0.07], [q * 0.33, -0.5, -0.08], [q * 0.43, -0.56, -0.36]],
        [[0, 1, 2], [3, 5, 4], [0, 2, 5], [0, 5, 3], [1, 4, 5], [1, 5, 2], [0, 3, 4], [0, 4, 1]]), ink, hull);
      const tip = new THREE.Object3D(); tip.position.y = -0.5; hull.add(tip);
      return { group: g, tip, update(dt, form) { hull.scale.setScalar(0.82 + form * 0.5); hull.position.y = form * 0.1; } };
    },
    trail(t, k, pen) {                                    // attached shock, and plasma arcs at the tail
      for (const q of [-1, 1]) {
        pen(-2.25, 0, 0, 2.2 * k, q * 1.55 * k, 0, 0.075); pen(-1.85, q * 0.05, 0, 2.6 * k, q * 1.25 * k, 0, 0.04);
        pen(0.3, q * 0.72, 0, 2.9 * k, q * 1.05, 0, 0.045);
        let a = 0, b = q * 0.18;
        for (let i = 0; i < 6; i++) { const c = a + 0.34 * k, d = q * 0.16 + (Math.random() - 0.5) * 0.42; pen(a, b, 0, c, d, 0, 0.055); a = c; b = d; }
      }
    },
  },
};
