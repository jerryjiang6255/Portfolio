// The small map in the corner (M): the island from straight above, like a site plan. Solid shapes are buildings.
// It is drawn once from the same shapes used for collisions, so it always matches the world. After that only the
// marker moves, and the whole sheet turns with the camera, so up on the map is always up on the screen.
const NS = "http://www.w3.org/2000/svg", CX = 0, CZ = -8, SIZE = 49;      // what it is centred on, and how far it reaches
const el = (tag, props, parent) => { const n = document.createElementNS(NS, tag); for (const k in props) n.setAttribute(k, props[k]); parent?.append(n); return n; };

export class Map {
  constructor(world, content) {
    this.box = document.getElementById("map"); this.on = false; this.yaw = null;
    const svg = el("svg", { viewBox: `${-SIZE} ${-SIZE} ${SIZE * 2} ${SIZE * 2}`, role: "img", "aria-label": "Map of the island" }, this.box);
    this.sheet = el("g", {}, svg);
    const plan = el("g", { transform: `translate(${-CX} ${-CZ})` }, this.sheet);
    for (const shore of world.islands) el("path", { class: "shore", d: "M" + shore.map(p => p.map(v => v.toFixed(1)).join(" ")).join("L") + "Z" }, plan);
    for (const c of world.solids) {
      if (!c.id || c.r < 0.6) continue;                     // trees and posts would only be specks
      if (c.r) el("circle", { cx: c.x, cy: c.z, r: c.r }, plan);
      else if (c.push) el("rect", { x: c.home.x - c.half, y: c.home.z - c.half, width: c.half * 2, height: c.half * 2 }, plan);
      else el("rect", { x: c.x0, y: c.z0, width: c.x1 - c.x0, height: c.z1 - c.z0 }, plan);
    }
    this.names = world.places.filter(p => !p.small).map(p => {
      const n = el("text", {}, svg), corners = world.solids.filter(c => c.id === p.id).flatMap(c => {
        const r = c.r || c.half, [x0, x1, z0, z1] = c.push ? [c.home.x - r, c.home.x + r, c.home.z - r, c.home.z + r] : r ? [c.x - r, c.x + r, c.z - r, c.z + r] : [c.x0, c.x1, c.z0, c.z1];
        return [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([x, z]) => [x - CX, z - CZ]);
      });
      n.textContent = content[p.id].sign; return { n, corners };
    });
    this.me = el("path", { class: "me", d: "M0 4.2L-3 -3L0 -1.5L3 -3Z" }, plan);
  }
  toggle() { this.on = !this.on; this.box.hidden = !this.on; }
  render(p, face, yaw) {
    if (!this.on) return;
    this.me.setAttribute("transform", `translate(${p.x.toFixed(2)} ${p.z.toFixed(2)}) rotate(${(-face * 57.296).toFixed(1)})`);
    if (this.yaw !== null && Math.abs(yaw - this.yaw) < 0.004) return;
    this.yaw = yaw; this.sheet.setAttribute("transform", `rotate(${(yaw * 57.296).toFixed(2)})`);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (const { n, corners } of this.names) {              // names stay upright, just under their building
      const X = corners.map(([x, z]) => x * c - z * s); n.setAttribute("x", ((Math.min(...X) + Math.max(...X)) / 2).toFixed(1));
      n.setAttribute("y", (Math.max(...corners.map(([x, z]) => x * s + z * c)) + 4.6).toFixed(1));
    }
  }
}
