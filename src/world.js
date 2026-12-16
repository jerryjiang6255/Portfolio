// Everything you can see and bump into. Buildings are placed by x / z;
// each one adds its drawing to the sketch and its shape to `solids`.
import * as THREE from "three";
import { Sketch, lettering } from "./ink.js";

export const SPAWN = { x: 0, z: 5 };

export function buildWorld(content, scene) {
  const s = new Sketch(), solids = [], places = [], captions = [], islands = [];

  // ── helpers ──────────────────────────────────────────────
  const block = (x, y, z, w, h, d, topAt) => solids.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: y, top: y + h, topAt });
  const box = (x, y, z, w, h, d, o) => { s.box(x, y, z, w, h, d, o); block(x, y, z, w, h, d); };
  const post = (x, z, r, y0, top) => solids.push({ x, z, r, y0, top });
  const wallText = (t, x, y, z, h, max) => { const m = lettering(t, h, max); m.position.set(x, y, z + 0.03); scene.add(m); };
  const floorText = (t, x, z, h, max, weight) => { const m = lettering(t, h, max, weight); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.04, z); m.renderOrder = 1; scene.add(m); };
  const ring = (x, z, r = 1.25, y = 0.04) => {
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 0.62) / 12 * 6.283; s.line([x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(b) * r, y, z + Math.sin(b) * r], 0.06, false); }
  };
  // A spot on the ground that offers to open a page.
  const place = (id, label, x, z, opts = {}) => { ring(x, z, opts.small ? 0.9 : 1.25); places.push({ id, label, x, z, r: opts.small ? 1.5 : 1.9, ...opts }); };

  const pathTo = (x, z, bend = 2) => {
    const x0 = SPAWN.x, z0 = SPAWN.z, dx = x - x0, dz = z - z0, len = Math.hypot(dx, dz), n = Math.floor(len / 1.75);
    for (let i = 2; i < n; i++) {
      const t = i / n, k = Math.sin(t * Math.PI) * bend, px = x0 + dx * t - dz / len * k, pz = z0 + dz * t + dx / len * k;
      if (Math.abs(px) < 7.5 && pz > -2.2 && pz < 3.2) continue;      // keep the name clear
      if (places.some(q => Math.hypot(q.x - px, q.z - pz) < 1.9)) continue;
      const r = 0.38 + s.rand() * 0.16, a0 = s.rand() * 6, pts = [];
      for (let j = 0; j < 6; j++) { const a = a0 + j / 6 * 6.283, q = r * (0.85 + s.rand() * 0.3); pts.push([px + Math.cos(a) * q * 1.2, 0.03, pz + Math.sin(a) * q]); }
      s.path(pts, 0.045, true);
      taken.push([px, pz, 1]);
    }
  };
  const taken = [];

  // ── ground ───────────────────────────────────────────────
  const island = (cx, cz, radius, n, depth) => {
    const r = [...Array(n)].map((_, i) => { const a = i / n * 6.283; return [a, radius * (1 + 0.07 * Math.sin(2 * a + 1) + 0.035 * Math.sin(5 * a))]; });
    const at = (k, y, j) => r.map(([a, q], i) => [cx + Math.cos(a) * q * k, y - (j ? s.rand() * j : 0), cz + Math.sin(a) * q * k]);
    const top = at(1, 0), mid = at(0.93, -depth * 0.4, depth * 0.12), low = at(0.6, -depth, depth * 0.3);
    s.poly([[cx, 0, cz], ...top, top[0]], 0, [0, 1, 0]);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, am = r[i][0] + 3.1416 / n, nrm = [Math.cos(am), -0.35, Math.sin(am)];
      s.poly([top[i], top[j], mid[j], mid[i]], 0, nrm); s.poly([mid[i], mid[j], low[j], low[i]], 0, nrm);
      s.line(top[i], top[j], 0.1); s.line(top[i], mid[i], 0.05); s.line(mid[i], mid[j], 0.05, false); s.line(mid[i], low[i], 0.05, false); s.line(low[i], low[j], 0.05, false);
    }
    islands.push(top.map(p => [p[0], p[2]]));
  };
  island(0, -4, 36, 30, 7);
  island(40.5, 14, 3.6, 9, 4);

  // ── the name, where you land ─────────────────────────────
  floorText(content.name, 0, -0.4, 2.7, 14, 800);
  floorText(content.tagline, 0, 2.1, 0.85, 13, 500);

  // ── About: a small house ─────────────────────────────────
  {
    const x = -14, z = -7, w = 6.4, d = 6, h = 2.7, rise = 2.5, o = 0.5;
    const zf = z + d / 2, zb = z - d / 2, L = x - w / 2, R = x + w / 2;
    s.solid([[L, 0, zf], [R, 0, zf], [R, h, zf], [x, h + rise, zf], [L, h, zf], [L, 0, zb], [R, 0, zb], [R, h, zb], [x, h + rise, zb], [L, h, zb]],
      [[0, 1, 2, 3, 4], [5, 6, 7, 8, 9], [0, 1, 6, 5], [1, 2, 7, 6], [2, 3, 8, 7], [3, 4, 9, 8], [4, 0, 5, 9]]);
    const k = rise / (w / 2), ex = w / 2 + o, ey = h - o * k, t = 0.22;
    for (const q of [-1, 1]) {
      const v = [];
      for (const zz of [zf + o, zb - o]) v.push([x, h + rise, zz], [x + q * ex, ey, zz], [x + q * ex, ey + t, zz], [x, h + rise + t, zz]);
      s.solid(v, [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6]]);
      for (let i = 1; i < 5; i++) { const u = i / 5; s.line([x + q * ex * u, h + rise + t - (h + rise - ey) * u, zf + o], [x + q * ex * u, h + rise + t - (h + rise - ey) * u, zb - o], 0.03, false); }
    }
    block(x, 0, z, w, h, d);
    block(x, ey, z, ex * 2, rise + o * k + t, d + o * 2, px => h + rise + t - Math.abs(px - x) * k);
    box(x + 1.7, h + 0.8, z - 1.2, 0.9, 2.6, 0.9);
    const smoke = []; for (let i = 0; i < 26; i++) { const a = i * 0.62, r = 0.12 + i * 0.022; smoke.push([x + 1.9 + i * 0.07 + Math.cos(a) * r, h + 3.8 + i * 0.1 + Math.sin(a) * r, z - 1.2]); }
    s.path(smoke, 0.05);
    s.frame(x, 0, zf, 1.3, 2.1); s.path([[x + 0.38, 1, zf], [x + 0.46, 1.08, zf], [x + 0.4, 1.14, zf]], 0.06, true);
    s.window(x - 2, 1, zf, 1.1, 1.1); s.window(x + 2, 1, zf, 1.1, 1.1);
    for (const dz of [-1.4, 1.4]) { const X = R + 0.01; s.poly([[X, 1, z + dz - 0.6], [X, 1, z + dz + 0.6], [X, 2.1, z + dz + 0.6], [X, 2.1, z + dz - 0.6]], -1, [1, 0, 0]); s.path([[X, 1, z + dz - 0.6], [X, 1, z + dz + 0.6], [X, 2.1, z + dz + 0.6], [X, 2.1, z + dz - 0.6]], 0.05, true); }
    wallText(content.about.sign, x, 2.72, zf, 0.8, 3.4);
    place("about", content.about.sign, x, zf + 2);
  }

  // ── Projects: a workshop, with an easel for each project ─
  {
    const x = 9, z = -17, w = 14, d = 7, h = 3.6, zf = z + d / 2;
    box(x, 0, z, w, h, d);
    for (let i = 0; i < 4; i++) {                                    // saw-tooth roof
      const a = x - w / 2 + i * w / 4, b = a + w / 4, F = zf, B = z - d / 2;
      s.solid([[a, h, F], [b, h, F], [a, h + 1.6, F], [a, h, B], [b, h, B], [a, h + 1.6, B]], [[0, 1, 2], [3, 4, 5], [0, 2, 5, 3], [1, 2, 5, 4]]);
      block((a + b) / 2, h, z, w / 4, 1.6, d, px => h + 1.6 * Math.max(0, Math.min(1, (b - px) / (b - a))));
    }
    s.frame(x, 0, zf, 3.2, 2.5); s.line([x, 0, zf], [x, 2.5, zf], 0.05);
    for (const q of [-5.2, -3.1, 3.1, 5.2]) s.window(x + q, 0.8, zf, 1.4, 1.5);
    wallText(content.projects.sign, x, 3.06, zf, 0.8, 8);
    place("projects", content.projects.sign, x, zf + 2);

    const items = content.projects.items.slice(0, 6), gap = 4.1;
    items.forEach((p, i) => {
      const ex = x + (i - (items.length - 1) / 2) * gap, ez = -6.6, ew = 2.7, eh = 1.9, y = 1.05, f = ez + 0.08;
      for (const q of [-1, 1]) { s.line([ex + q * 1.05, 0, ez + 0.3], [ex + q * 0.85, y, ez], 0.09); s.line([ex + q * 0.4, y + eh, ez], [ex + q * 0.3, y + eh + 0.45, ez - 0.1], 0.09); } s.line([ex, 0, ez - 1], [ex, y + eh, ez], 0.08);
      s.box(ex, y, ez, ew, eh, 0.14); block(ex, 0, ez, ew, y + eh, 0.5);
      picture(p.sketch, ex, y + 0.5, f, 1.9, 1.2);
      wallText(p.name, ex, y + 0.24, f, 0.3, ew - 0.3);
      place("project:" + i, p.name, ex, ez + 1.9, { small: true });
    });
  }
  function picture(kind, x, y, z, w, h) {
    const P = (u, v) => [x + (u - 0.5) * w, y + v * h, z], go = (pts, c) => s.path(pts.map(p => P(...p)), 0.04, c);
    const circle = (u, v, r, n = 10) => go([...Array(n)].map((_, i) => [u + Math.cos(i / n * 6.283) * r * h / w, v + Math.sin(i / n * 6.283) * r]), true);
    const rect = (a, b, c, d) => go([[a, b], [c, b], [c, d], [a, d]], true);
    if (kind === "chart") { go([[0, 1], [0, 0], [1, 0]]); go([[0.05, 0.15], [0.3, 0.45], [0.5, 0.32], [0.72, 0.7], [0.98, 0.95]]);[0.12, 0.34, 0.56, 0.78].forEach((u, i) => rect(u, 0, u + 0.12, 0.12 + i * 0.1)); }
    else if (kind === "game") { go([[0.08, 0.2], [0.02, 0.5], [0.16, 0.82], [0.84, 0.82], [0.98, 0.5], [0.92, 0.2], [0.74, 0.36], [0.26, 0.36]], true); go([[0.2, 0.6], [0.36, 0.6]]); go([[0.28, 0.48], [0.28, 0.72]]); circle(0.68, 0.54, 0.06, 6); circle(0.78, 0.67, 0.06, 6); }
    else if (kind === "phone") { rect(0.32, 0, 0.68, 1); go([[0.44, 0.92], [0.56, 0.92]]); rect(0.38, 0.5, 0.62, 0.82); go([[0.38, 0.38], [0.62, 0.38]]); go([[0.38, 0.26], [0.55, 0.26]]); }
    else if (kind === "robot") { rect(0.3, 0.1, 0.7, 0.75); circle(0.42, 0.5, 0.08, 7); circle(0.58, 0.5, 0.08, 7); go([[0.4, 0.26], [0.6, 0.26]]); go([[0.5, 0.75], [0.5, 0.95]]); go([[0.3, 0.4], [0.18, 0.25]]); go([[0.7, 0.4], [0.82, 0.25]]); }
    else if (kind === "airfoil") {
      go([[0.2, 0.5], [0.24, 0.62], [0.36, 0.69], [0.55, 0.64], [0.84, 0.44], [0.55, 0.44], [0.32, 0.42], [0.22, 0.45]], true);
      for (const [h, up] of [[0.98, 0.04], [0.8, 0.1], [0.28, -0.08], [0.1, -0.03]]) go([0, 0.15, 0.3, 0.45, 0.6, 0.75, 1].map(u => [u, h + up * Math.sin(u * 3.14) - (h > 0.5 ? 0.1 : 0.03) * u]));
    }
    else if (kind === "rocket") { go([[0.4, 0.22], [0.4, 0.7], [0.45, 0.9], [0.5, 1], [0.55, 0.9], [0.6, 0.7], [0.6, 0.22]], true); go([[0.4, 0.45], [0.28, 0.16], [0.4, 0.24]]); go([[0.6, 0.45], [0.72, 0.16], [0.6, 0.24]]); go([[0.4, 0.36], [0.6, 0.36]]); circle(0.5, 0.68, 0.07, 8); go([[0.44, 0.2], [0.47, 0.02], [0.5, 0.14], [0.53, 0.02], [0.56, 0.2]]); }
    else if (kind === "mountain") { go([[0, 0.05], [0.3, 0.75], [0.45, 0.42], [0.65, 0.95], [1, 0.05]], true); circle(0.14, 0.8, 0.12, 9); }
    else { rect(0, 0, 1, 1); go([[0, 0.82], [1, 0.82]]);[0.05, 0.11, 0.17].forEach(u => circle(u, 0.91, 0.03, 5)); rect(0.07, 0.3, 0.45, 0.7); go([[0.54, 0.65], [0.92, 0.65]]); go([[0.54, 0.5], [0.92, 0.5]]); go([[0.54, 0.35], [0.75, 0.35]]); go([[0.07, 0.15], [0.92, 0.15]]); }
  }

  // ── Work: a tower with one floor per job, oldest at the bottom ─
  {
    const jobs = content.experience.items.slice(0, 5).reverse(), x = -10, z = -27, H = 1.9, step = 2.5, top = 3.6;
    let y = 0;
    jobs.forEach((j, i) => {
      const w = top + (jobs.length - 1 - i) * step * 1.35 + 2.2, d = top + (jobs.length - 1 - i) * step;
      box(x, y, z, w, H, d);
      wallText(j.company, x, y + H * (j.dates ? 0.62 : 0.5), z + d / 2, 0.66, w - 0.5);
      if (j.dates) wallText(j.dates, x, y + H * 0.24, z + d / 2, 0.36, w - 0.5);
      for (let q = -d / 2 + 0.7; q < d / 2 - 0.5; q += 1.1) { const X = x + w / 2 + 0.01; s.path([[X, y + 0.5, z + q], [X, y + 0.5, z + q + 0.6], [X, y + 1.35, z + q + 0.6], [X, y + 1.35, z + q]], 0.045, true); }
      y += H;
      captions.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y, text: [j.role, j.company].filter(Boolean).join(", ") });
    });
    const d0 = top + (jobs.length - 1) * step;
    s.line([x, y, z], [x, y + 3.2, z], 0.09); const fl = [[x, y + 3.2, z], [x + 1.9, y + 2.75, z], [x, y + 2.2, z]]; s.poly(fl, 2, [0, 0, 1]); s.path(fl, 0.06, true);
    post(x, z, 0.12, y, y + 3.2);
    floorText(content.experience.sign, x - 3.4, z + d0 / 2 + 1.9, 1.5, 5);
    place("experience", content.experience.sign, x + 1.2, z + d0 / 2 + 2);
  }

  // ── School: steps, columns, a pediment ───────────────────
  {
    const x = -25, z = 6, w = 8.5, d = 6;
    for (let i = 0; i < 3; i++) box(x, i * 0.3, z, w + 1.8 - i * 0.6, 0.3, d + 1.8 - i * 0.6, { shadow: false });
    const y = 0.9, ch = 3.3;
    for (const cz of [z + d / 2 - 0.5, z - d / 2 + 0.5]) for (let i = 0; i < 4; i++) {
      const cx = x - w / 2 + 0.6 + i * (w - 1.2) / 3;
      s.prism(8, cx, y, cz, 0.38, 0.32, ch, { w: 0.045, twice: false, shadow: false }); post(cx, cz, 0.42, y, y + ch);
    }
    const r = y + ch; box(x, r, z, w + 0.4, 0.75, d + 0.4);
    const e = w / 2 + 0.5, f = d / 2 + 0.5, b = r + 0.75;
    s.solid([[x - e, b, z + f], [x + e, b, z + f], [x, b + 1.7, z + f], [x - e, b, z - f], [x + e, b, z - f], [x, b + 1.7, z - f]], [[0, 1, 2], [3, 4, 5], [0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5]]);
    block(x, b, z, e * 2, 1.7, f * 2, px => b + 1.7 * (1 - Math.abs(px - x) / e));
    wallText(content.education.sign, x, b + 0.62, z + f, 0.8, 4.5);
    place("education", content.education.sign, x, z + d / 2 + 3);
  }

  // ── Skills: a pile of blocks to climb ────────────────────
  {
    const list = content.skills.items, W = Math.ceil(Math.sqrt(list.length)), x = 17, z = 9, bw = 2.25, bh = 1.75;
    let k = 0;
    for (let row = 0; row < W; row++) for (let c = 0; c < 2 * (W - row) - 1 && k < list.length; c++, k++) {
      const bx = x + (c - (W - row - 1)) * bw;
      box(bx, row * bh, z, bw, bh, 2.25);
      wallText(list[k], bx, (row + 0.5) * bh, z + 1.125, 0.46, bw - 0.3);
    }
    floorText(content.skills.sign, x - 3.6, z + 3.1, 1.5, 5);
    place("skills", content.skills.sign, x + 1.2, z + 3.1);
  }

  // ── Contact: a lighthouse and a letterbox ────────────────
  {
    const x = 26, z = -13;
    s.prism(8, x, 0, z, 2.9, 2.6, 0.7); post(x, z, 2.75, 0, 0.7);
    s.prism(8, x, 0.7, z, 2.1, 1.35, 7.6); post(x, z, 1.95, 0.7, 8.3);
    for (const [a, b] of [[2.4, 4], [5.6, 7]]) s.prism(8, x, a, z, 2.12 - 0.0987 * (a - 0.7), 2.12 - 0.0987 * (b - 0.7), b - a, { tone: 2, shadow: false, edges: false });
    s.prism(8, x, 8.3, z, 2, 2, 0.3); s.prism(8, x, 8.6, z, 1, 1, 1.5); s.prism(8, x, 10.1, z, 1.45, 0, 1.4);
    for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i / 8 * 6.283, b = a + 6.283 / 8, p = (q, y) => [x + Math.cos(q) * 1.9, y, z + Math.sin(q) * 1.9]; s.line(p(a, 8.6), p(a, 9.3), 0.04, false); s.line(p(a, 9.3), p(b, 9.3), 0.04, false); }
    s.box(x + 3.6, 0, z + 2.4, 0.24, 1.1, 0.24); box(x + 3.6, 1.1, z + 2.4, 0.9, 0.7, 1.3); post(x + 3.6, z + 2.4, 0.25, 0, 1.1);
    floorText(content.contact.sign, x - 1.4, z + 4.6, 1.4, 6);
    place("contact", content.contact.sign, x + 0.2, z + 7);
  }

  // ── secret island ────────────────────────────────────────
  captions.push({ x0: 36, x1: 45, z0: 10, z1: 18, y: 0, text: content.secret });
  s.line([41.3, 0, 13], [41.3, 2.4, 13], 0.08); { const f = [[41.3, 2.4, 13], [42.5, 2.05, 13], [41.3, 1.7, 13]]; s.poly(f, 2, [0, 0, 1]); s.path(f, 0.05, true); }

  // ── paths, trees, grass ──────────────────────────────────
  for (const p of places) taken.push([p.x, p.z, 2.6]);
  for (const p of places) if (!p.small) pathTo(p.x, p.z, p.x < 0 ? 2.2 : -2.2);
  const pine = (x, z, k) => {
    s.prism(5, x, 0, z, 0.2 * k, 0.16 * k, 0.9 * k, { twice: false });
    s.prism(7, x, 0.8 * k, z, 1.25 * k, 0, 2 * k); s.prism(7, x, 1.9 * k, z, 0.95 * k, 0, 1.9 * k, {}, 0.2);
    post(x, z, 0.35 * k, 0, 3.4 * k); taken.push([x, z, 1.6]);
  };
  const round = (x, z, k) => {
    const t = (1 + Math.sqrt(5)) / 2, q = 0.72 * k, c = 2.7 * k;
    s.prism(5, x, 0, z, 0.18 * k, 0.14 * k, 1.7 * k, { twice: false });
    const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(p => [x + p[0] * q, c + p[1] * q, z + p[2] * q]);
    s.solid(v, [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]], { w: 0.045, twice: false });
    post(x, z, 0.35 * k, 0, 2 * k); taken.push([x, z, 1.6]);
  };
  [[-20, -13, 1.2], [-22.5, -10, 0.9], [-21, -19, 1.35], [-24, -15, 1], [0, -31, 1.3], [3, -28, 1], [19.5, -23, 1.2], [21, -19, 0.95], [-28, -4, 1.1], [30, -3, 1], [27, 3, 1.25], [-15, 20, 1.1], [-18, 17.5, 1.4], [9, 23, 1.2]].forEach(a => pine(...a));
  [[-7.5, -2.2, 1], [-20, 13.5, 1.1], [-9, 16, 1.15], [6, 18, 1], [24, 17, 1.1], [2.6, -11, 1], [20, -6, 0.9], [-31, 0, 0.9], [-1, 26, 1.2], [40, 15.4, 0.7]].forEach(a => round(...a));

  const free = (x, z) => inside(x, z) && !taken.some(t => Math.hypot(x - t[0], z - t[1]) < t[2])
    && !solids.some(c => c.r ? Math.hypot(x - c.x, z - c.z) < c.r + 0.6 : x > c.x0 - 0.8 && x < c.x1 + 0.8 && z > c.z0 - 0.8 && z < c.z1 + 0.8)
    && !(Math.abs(x) < 8 && z > -3 && z < 3.4);
  for (let i = 0; i < 260; i++) {
    const a = s.rand() * 6.283, r = Math.sqrt(s.rand()) * 35, x = Math.cos(a) * r, z = -4 + Math.sin(a) * r;
    if (!free(x, z)) continue;
    if (i % 5) for (let j = -1; j <= 1; j++) s.line([x + j * 0.1, 0, z], [x + j * 0.2 + 0.04, 0.26 + s.rand() * 0.16, z], 0.04, false);
    else { const q = 0.13 + s.rand() * 0.12; s.path([[x - q, 0.02, z], [x - q * 0.6, q, z], [x + q * 0.5, q * 1.1, z], [x + q, 0.02, z]], 0.04); }
  }

  // ── clouds drifting off the page ─────────────────────────
  const cloud = (x, y, z, k) => { const p = []; for (const [cx, cy, r, a, b] of [[-2, 0, 0.9, 3.5, 1.2], [-0.5, 0.7, 1.2, 2.9, 0.5], [1.4, 0.2, 1, 2.1, -0.5]]) for (let i = 0; i <= 8; i++) { const t = a + (b - a) * i / 8; p.push([x + (cx + Math.cos(t) * r) * k, y + (cy + Math.sin(t) * r) * k, z]); } s.path(p, 0.09, true); };
  [[-40, -5, -20, 2], [-30, -6, 34, 1.8], [40, -5, -30, 2.2], [30, -7, 34, 1.7], [-4, -3, -54, 2.4], [52, -6, 2, 1.5]].forEach(c => cloud(...c));

  scene.add(...s.build());

  // ── questions the player asks about the world ────────────
  function inside(x, z) {
    for (const p of islands) {
      let hit = false;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++)
        if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
      if (hit) return true;
    }
    return false;
  }
  return { solids, places, captions, inside };
}
