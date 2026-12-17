// Gear: shapes the character's smoke turns into when it dashes (or, for the nozzle, jumps).
//
// To add one, copy an entry, change it, and name it in a job's `gear` in content.js.
// Each entry has:
//   name, blurb, icon   shown on the page and the button
//   dash                how the dash moves: speed, time, and wait before the next one.
//                       hold: it runs for as long as the button is held. steer: how quickly it turns.
//                       glide: seconds of slow falling. boom: writes BOOM where it began
//   jump                take-off speed, for gear that jumps higher. Without a `dash` of its own it dashes as you do on foot
//   size, high          scale, and height of its middle above the ground
//   tilt                nose-up angle, so its shape reads from the high camera (radians)
//   pull                how far the camera eases back
//   build(add)          its parts. Nothing here is drawn as a solid: add(geometry, parent, x, y, z, dense)
//                       gives the particles a surface to settle on, and follows it as it moves.
//                       +y is forward in flight and -z is up. `form` runs 0 (person) to 1 (gear)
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
    blurb: "Every jump is a burn that takes you much higher.",
    icon: "M24 6h16v9q0 5-3 8 11 8 14 25H13q3-17 14-25-3-3-3-8z M20 36h24 M24 52l3 7 5-5 5 5 3-7",
    jump: 20,
    size: 1.6, high: 0.95, tilt: 1.4,                      // stands on its exhaust
    build(add) {
      const g = new THREE.Group(); g.position.y = 0.28;
      add(new THREE.CylinderGeometry(0.17, 0.17, 0.3, 20, 3), g, 0, 0.27, 0, 1.2);                  // chamber
      add(lathe([[0.42, -0.5], [0.37, -0.34], [0.28, -0.16], [0.18, -0.02], [0.1, 0.06], [0.17, 0.13]]), g);
      const skirt = new THREE.Group(); skirt.position.y = -0.5; g.add(skirt);            // the part that adapts
      add(lathe([[0.5, -0.26], [0.47, -0.13], [0.42, 0]]), skirt);
      for (const [r, y] of [[0.42, 0], [0.5, -0.26]]) add(new THREE.TorusGeometry(r, 0.014, 4, 28).rotateX(Math.PI / 2), skirt, 0, y, 0, 3);
      const tip = new THREE.Object3D(); tip.position.y = -0.27; skirt.add(tip);
      let open = 0;
      return { group: g, tip, update(dt, form, height) {
        open += (Math.min(1, height / 3.5) - open) * (1 - Math.exp(-8 * dt));
        const w = 1 + open * 0.35; skirt.scale.set(w, 1 + open * 0.5, w);
      } };
    },
    trail(t, k, pen) {                                    // exhaust with shock diamonds, straight down
      let a = 0, r = 0.3;
      for (let i = 0; i < 4; i++) {
        const l = (0.62 - i * 0.06) * k * (0.9 + 0.2 * Math.random()), m = a + l / 2, b = a + l, w = r * k, from = i ? 0.03 : w, mid = i ? w : 0.03;
        for (const q of [-1, 1]) {                          // drawn across and along, so it reads from any side
          pen(0, q * from, -a, 0, q * mid, -m, 0.065); pen(0, q * mid, -m, 0, q * 0.03, -b, 0.065);
          pen(q * from, 0, -a, q * mid, 0, -m, 0.065); pen(q * mid, 0, -m, q * 0.03, 0, -b, 0.065);
        }
        a = b; r *= 0.84;
      }
    },
  },

  fan: {
    name: "Open fan",
    blurb: "Hold dash to keep running, much faster than on foot.",
    icon: "M32 26q-9-12-3-21 8 7 7 20z M37 29q12-9 21-3-7 8-20 7z M35 38q9 12 3 21-8-7-7-20z M27 35q-12 9-21 3 7-8 20-7z M32 26a6 6 0 1 0 .1 0z",
    dash: { hold: true, speed: 14, time: 0.18, wait: 0, steer: 9, glide: 0.9 },
    size: 1.5, high: 1.12, tilt: 0, pull: 1.4,
    build(add) {
      const g = new THREE.Group(); g.position.y = 0.3;
      add(lathe([[0, 0.3], [0.08, 0.22], [0.14, 0.1], [0.17, -0.05]]), g, 0, 0, 0, 1.3);            // spinner
      add(lathe([[0.17, -0.1], [0.23, -0.3], [0.23, -0.6], [0.15, -0.85], [0.07, -0.98]]), g);      // core
      const blades = (n, r, chord, twist, y, dense) => {
        const spin = new THREE.Group(); spin.position.y = y; g.add(spin);
        const p = [], f = [];
        for (let i = 0; i < n; i++) {                       // swept blades, merged into one piece
          const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), o = p.length;
          for (const [q, w, sweep] of [[0.2, 0.6, 0], [0.55, 1, 0.02], [1, 0.55, 0.13]]) for (const e of [-1, 1]) {
            const x = r * q, z = e * chord * w + sweep, h = e * chord * w * twist * (1.2 - q * 0.6);
            p.push([x * c - z * s, h, x * s + z * c]);
          }
          f.push([o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 5, o + 2, o + 5, o + 4]);
        }
        add(shape(p, f), spin, 0, 0, 0, dense); return spin;
      };
      const rotor = blades(9, 0.68, 0.085, 1.1, 0, 1.6);
      blades(10, 0.58, 0.04, -3, -0.42, 1.2);               // the outlet guide vanes: fixed, and turned almost straight
      const tip = new THREE.Object3D(); tip.position.y = -0.3; g.add(tip);
      let speed = 0;
      return { group: g, tip, update(dt, form, height, run) {
        speed += ((2 + run * 9 + form * 34) - speed) * (1 - Math.exp(-(form > 0.5 ? 14 : 3) * dt));
        rotor.rotation.y += speed * dt;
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
    blurb: "Very fast, very short, and loud.",
    icon: "M32 4L50 56 38 51H26L14 56z M32 4V51 M8 60L27 14 M56 60L37 14",
    dash: { speed: 52, time: 0.16, wait: 0.85, boom: true },
    size: 1.15, high: 0.85, tilt: 0.08, pull: 4,
    build(add) {
      const g = new THREE.Group(), hull = new THREE.Group(); g.add(hull);
      // Sharp-nosed delta.
      add(shape([[0, 1.05, 0.02], [-0.56, -0.5, 0.05], [0.56, -0.5, 0.05], [0, -0.5, -0.2], [0, -0.5, 0.16]],
        [[0, 3, 1], [0, 2, 3], [0, 1, 4], [0, 4, 2], [1, 3, 4], [3, 2, 4]]), hull);
      add(shape([[0, 1.08, 0], [-0.135, 0.68, -0.005], [0.135, 0.68, -0.005], [0, 0.68, -0.09]], [[0, 3, 1], [0, 2, 3], [1, 3, 2], [0, 1, 2]]), hull, 0, 0, 0, 2.5);   // hot nose
      for (const q of [-1, 1]) add(shape([[q * 0.3, 0.02, -0.07], [q * 0.3, -0.5, -0.08], [q * 0.4, -0.56, -0.36]], [[0, 1, 2]]), hull, 0, 0, 0, 2);      // fins
      const tip = new THREE.Object3D(); tip.position.y = -0.5; hull.add(tip);
      return { group: g, tip, update(dt, form) { hull.scale.setScalar(1.15 + form * 0.17); } };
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
