// Keyboard, touch and gamepad, all reduced to: a direction, jump, dash, open.
const KEYS = { KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right" };

export class Input {
  constructor(canvas, on) {
    this.x = this.y = 0; this.held = false; this.enabled = true; this.orbit = 0; this.zoom = 1;
    this.keys = {}; this.stick = null; this.padWas = {};
    const jump = () => { this.held = true; on.jump(); };

    addEventListener("keydown", e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "Escape") return on.close();
      const onControl = e.target.closest?.("a, button");
      if (e.code === "KeyE" || (e.code === "Enter" && !onControl)) { if (!e.repeat) on.open(); return; }
      if (!this.enabled) return;
      if (KEYS[e.code]) { this.keys[KEYS[e.code]] = true; e.preventDefault(); on.moved(); }
      else if (e.code === "Space" && !onControl) { e.preventDefault(); if (!e.repeat) jump(); }
      else if (e.code.startsWith("Shift") || e.code === "KeyK") { if (!e.repeat) on.dash(); }
      else if (e.code === "KeyN" && !e.repeat) on.night();
      else if (e.code === "KeyQ" && !e.repeat) on.swap();
    });
    addEventListener("keyup", e => { if (KEYS[e.code]) this.keys[KEYS[e.code]] = false; if (e.code === "Space") this.held = false; });
    addEventListener("blur", () => this.clear());

    // Drag with a mouse to look around; drag with a finger to walk.
    const knob = document.getElementById("stick");
    let drag = null;
    canvas.addEventListener("pointerdown", e => {
      canvas.focus({ preventScroll: true });
      if (e.pointerType === "mouse") { drag = { id: e.pointerId, x: e.clientX }; canvas.setPointerCapture(e.pointerId); }
      else if (!this.stick) { document.body.classList.add("touch"); this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; canvas.setPointerCapture(e.pointerId); knob.style.translate = `${e.clientX}px ${e.clientY}px`; knob.hidden = false; on.moved(); }
    });
    canvas.addEventListener("pointermove", e => {
      if (drag?.id === e.pointerId) { this.orbit -= (e.clientX - drag.x) * 0.005; drag.x = e.clientX; this.orbit = Math.max(-0.75, Math.min(0.75, this.orbit)); }
      const s = this.stick;
      if (s?.id === e.pointerId) {
        let dx = (e.clientX - s.x) / 52, dy = (e.clientY - s.y) / 52; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
        s.dx = dx; s.dy = dy; knob.firstElementChild.style.translate = `${dx * 34}px ${dy * 34}px`;
      }
    });
    const up = e => { if (drag?.id === e.pointerId) drag = null; if (this.stick?.id === e.pointerId) { this.stick = null; knob.hidden = true; knob.firstElementChild.style.translate = "0 0"; } };
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", e => { e.preventDefault(); this.zoom = Math.max(0.6, Math.min(1.6, this.zoom * Math.exp(e.deltaY * 0.001))); }, { passive: false });
    const hold = (id, down) => { const b = document.getElementById(id); b.addEventListener("pointerdown", e => { e.preventDefault(); down(); }); for (const t of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(t, () => { if (id === "jump") this.held = false; }); };
    hold("jump", () => this.enabled && jump()); hold("dash", () => this.enabled && on.dash());
    if (matchMedia("(pointer: coarse)").matches) document.body.classList.add("touch");
    this.on = on; this.jumpNow = jump;
  }
  clear() { this.keys = {}; this.held = false; this.stick = null; document.getElementById("stick").hidden = true; }

  poll() {
    const k = this.keys; let x = (k.right ? 1 : 0) - (k.left ? 1 : 0), y = (k.up ? 1 : 0) - (k.down ? 1 : 0);
    if (this.stick) { const l = Math.hypot(this.stick.dx, this.stick.dy); if (l > 0.14) { x = this.stick.dx; y = -this.stick.dy; } }
    let pad = null; try { pad = navigator.getGamepads?.().find(Boolean); } catch { /* blocked in some frames */ }
    if (pad) {
      const [gx, gy] = pad.axes; if (Math.hypot(gx, gy) > 0.2) { x = gx; y = -gy; this.on.moved(); }
      const b = i => pad.buttons[i]?.pressed, w = this.padWas;
      if (this.enabled) { if (b(0) && !w[0]) this.jumpNow(); if (!b(0) && w[0]) this.held = false; if ((b(1) || b(7)) && !w[1]) this.on.dash(); }
      if (b(2) && !w[2]) this.on.open(); if (b(3) && !w[3] && this.enabled) this.on.swap();
      w[0] = b(0); w[1] = b(1) || b(7); w[2] = b(2); w[3] = b(3);
    }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    this.x = this.enabled ? x : 0; this.y = this.enabled ? y : 0;
  }
}
