import * as THREE from "three";
import content from "../content.js";
import { U, setNight } from "./ink.js";
import { buildWorld } from "./world.js";
import { Player } from "./player.js";
import { Input } from "./input.js";
import { UI, plain } from "./ui.js";
import { GEAR } from "./gear.js";

document.title = content.name;

async function start() {
  const canvas = document.getElementById("world");
  // Lettering is drawn to textures, so the font has to be ready first (but never wait long).
  await Promise.race([Promise.all([500, 700, 800].map(w => document.fonts.load(`${w} 64px "Shantell Sans"`))), new Promise(r => setTimeout(r, 2500))]);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", stencil: false });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 2, 220);
  const world = buildWorld(content, scene), player = new Player(scene, world);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; player.still = calm;

  // ── size and sharpness ───────────────────────────────────
  // Starts sharp; if the device can't hold a steady frame rate it quietly
  // renders fewer pixels instead of dropping frames.
  let W = 1, H = 1, ratio = Math.min(devicePixelRatio || 1, 2), slow = 0, seen = 0, before = 0, settled = false;
  const size = () => {
    W = innerWidth; H = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    U.uRes.value.set(W * ratio, H * ratio); U.uMinPx.value = 1.15 * Math.max(1, ratio);
  };
  const watch = ms => {
    if (settled || ms > 250) return;            // long gaps are tab switches, not slow frames
    slow += ms; if (++seen < 50) return;
    const avg = slow / seen; slow = seen = 0;
    if (before && avg > before * 0.93) { ratio = Math.min(devicePixelRatio || 1, ratio / 0.8, 2); settled = true; size(); return; }   // didn't help (a 30 or 50 Hz screen, say): put it back
    before = 0;
    if (avg > 19.5 && ratio > 0.75) { before = avg; ratio = Math.max(0.75, ratio * 0.8); size(); }
  };
  addEventListener("resize", size); size();

  // ── what the controls do ─────────────────────────────────
  let night = false;
  const flip = () => { night = !night; setNight(night); renderer.setClearColor(night ? 0x000000 : 0xffffff, 1); document.documentElement.classList.toggle("night", night); };
  renderer.setClearColor(0xffffff, 1);
  document.getElementById("night").onclick = e => { flip(); e.currentTarget.blur(); };

  const owned = content.experience.items.map(j => j.gear).filter(id => GEAR[id]);
  const wear = (id, show) => { player.equip(id, show); ui.wear(player.gearId); try { localStorage.setItem("gear", player.gearId || ""); } catch { /* private window */ } };
  const swap = () => { const i = owned.indexOf(player.gearId); wear(owned[i + 1] || (i < 0 ? owned[0] : null), false); };
  const ui = new UI(content, {
    equip: id => wear(player.gearId === id ? null : id, true), swap,
    go: id => { const p = world.places.find(q => q.id === id); player.drop(p.x, p.z, calm ? 0.1 : 5); ui.open(id); },
    changed: open => { input.enabled = !open; input.clear(); },
  });
  const input = new Input(canvas, {
    jump: () => { player.buffer = 0.13; moved(); }, dash: () => { player.dashBuffer = 0.12; }, night: flip, swap: () => player.gearId && swap(),
    open: () => ui.current ? ui.close() : ui.place && ui.open(ui.place.id), close: () => ui.close(),
    moved: () => moved(),
  });
  let hint = false; const moved = () => { if (!hint) { hint = true; setTimeout(() => document.getElementById("help").classList.add("gone"), 4500); } };
  document.getElementById("prompt").onclick = () => ui.place && ui.open(ui.place.id);

  // ── camera: high, looking down, trailing on soft springs ─
  const cam = { x: player.p.x, y: 0, z: player.p.z, vx: 0, vy: 0, vz: 0, yaw: 0.5, dist: 60, pull: 0, ox: 0, oy: 0, lx: 0, lz: 0 };
  const spring = (k, v, target, time, dt) => {   // critically damped: never overshoots, never jerks
    const o = 2 / time, q = o * dt, e = 1 / (1 + q + 0.48 * q * q + 0.235 * q * q * q), d = cam[k] - target, t = (cam[v] + o * d) * dt;
    cam[v] = (cam[v] - o * t) * e; cam[k] = target + (d + t) * e;
  };
  const ease = (k, target, rate, dt) => { cam[k] += (target - cam[k]) * (1 - Math.exp(-rate * dt)); };
  const look = new THREE.Vector3(), PITCH = 0.82;
  const follow = dt => {
    const p = player.view, open = !!ui.current;
    ease("lx", player.v.x * 0.2, 3.5, dt); ease("lz", player.v.z * 0.2, 3.5, dt);       // look ahead of travel
    const jumping = !player.grounded && p.y > player.floor - 0.1 && player.floor > -50;
    spring("x", "vx", p.x + cam.lx, 0.2, dt); spring("z", "vz", p.z + cam.lz, 0.2, dt);
    spring("y", "vy", jumping ? player.floor + (p.y - player.floor) * 0.25 : Math.max(-6, p.y), 0.32, dt);   // don't bob with every jump
    ease("yaw", 0.5 + input.orbit, 9, dt);
    ease("pull", player.dashT > 0 && !calm ? 1 : 0, player.dashT > 0 ? 14 : 4, dt);
    const narrow = Math.max(1, Math.min(1.5, 1.15 / Math.sqrt(W / H)));
    ease("dist", (open ? 23 : 34) * input.zoom * narrow, 3, dt);
    const d = cam.dist + cam.pull * (player.gear?.pull || 1.6), f = Math.cos(PITCH) * d;
    look.set(cam.x, cam.y + 1, cam.z);
    camera.position.set(look.x + Math.sin(cam.yaw) * f, look.y + Math.sin(PITCH) * d, look.z + Math.cos(cam.yaw) * f); camera.lookAt(look);
    // keep the character in view beside (or above) an open page
    const wide = W > 760; ease("ox", open && wide ? Math.min(460, W * 0.45) / 2 : 0, 6, dt); ease("oy", open && !wide ? H * 0.3 : 0, 6, dt);
    if (Math.abs(cam.ox) > 0.5 || Math.abs(cam.oy) > 0.5) camera.setViewOffset(W, H, cam.ox, cam.oy, W, H); else if (camera.view?.enabled) camera.clearViewOffset();
  };

  // ── the loop ─────────────────────────────────────────────
  // Physics runs 120 times a second no matter what; drawing happens as often
  // as the screen allows, blending between physics steps.
  const STEP = 1 / 120; let bank = 0, last = 0, total = 0;
  const tick = dt => {
    input.poll();
    const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), mx = input.x * c - input.y * s, mz = -input.x * s - input.y * c;
    for (bank += dt; bank >= STEP; bank -= STEP) player.step(STEP, mx, mz, input.held);
    player.render(bank / STEP, dt); follow(dt);

    total += dt; U.uDraw.value = calm ? 999 : 6 + 16 * total + 9 * total * total;         // the world draws itself outwards
    let best = null, bd = 1e9;
    if (player.p.y < 1.2) for (const q of world.places) { const d = Math.hypot(q.x - player.p.x, q.z - player.p.z); if (d < q.r && d < bd) { best = q; bd = d; } }
    ui.near(ui.current ? null : best);
    let line = "";
    if (player.grounded) for (const z of world.captions) if (Math.abs(player.p.y - z.y) < 0.1 && player.p.x > z.x0 && player.p.x < z.x1 && player.p.z > z.z0 && player.p.z < z.z1) line = z.text;
    if (player.grounded || !ui.said) ui.say(line);
    renderer.render(scene, camera);
  };
  const frame = now => { requestAnimationFrame(frame); const ms = now - last; last = now; watch(ms); tick(Math.min(ms, 100) / 1000); };

  let saved = null; try { saved = localStorage.getItem("gear"); } catch { /* private window */ }
  if (owned.includes(saved)) wear(saved, false);
  renderer.compile(scene, camera);             // prepare shaders up front so nothing hitches mid-run
  document.body.classList.add("ready"); canvas.focus({ preventScroll: true });
  if (location.hash === "#test") window.game = { wear, tick, player, input, ui, world, renderer, cam, flip, size };
  else requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });
}
start().catch(err => { console.error(err); plain(content); });
