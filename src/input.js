// Keyboard, touch and gamepad, all reduced to: a direction, jump, dash, open.
const KEYS = { KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right" };

export class Input {
  constructor(canvas, on) {
    this.x = this.y = 0; this.held = this.fast = false; this.enabled = true; this.orbit = 0; this.zoom = 1.45;
    this.keys = {}; this.stick = null; this.padWas = {}; this.mouse = null;
    // `held` and `fast` say whether jump and dash are being held down.
    const jump = () => { this.held = true; on.jump(); }, dash = () => { this.fast = true; on.dash(); };

    addEventListener("keydown", e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.closest?.("input, textarea")) { if (e.code === "Escape") e.target.blur(); return; }      // typing in the contact form: Esc only leaves the field
      if (e.code === "Escape") return on.close();
      const onControl = e.target.closest?.("a, button");
      if (e.code === "KeyE" || (e.code === "Enter" && !onControl)) { if (!e.repeat) on.open(); return; }
      if (e.code === "KeyQ") { if (!e.repeat) on.loadout(); return; }
      if (!this.enabled) { const way = { left: -1, right: 1 }[KEYS[e.code]]; if (way && !e.repeat && !(e.code.startsWith("Arrow") && e.target.closest?.(".strip"))) on.turn(way); return; }      // reading: left and right turn the page, or step through the pictures once you are on them
      if (KEYS[e.code]) { this.keys[KEYS[e.code]] = true; e.preventDefault(); on.moved(); }
      else if (e.code === "Space" && !onControl) { e.preventDefault(); if (!e.repeat) jump(); }
      else if (e.code.startsWith("Shift") || e.code === "KeyK") { if (!e.repeat) dash(); }
      else if (e.code === "KeyN" && !e.repeat) on.night();
      else if (e.code === "KeyM" && !e.repeat) on.map();
      else if (/^(Digit|Numpad)[1-9]$/.test(e.code) && !e.repeat) on.pick(e.code.slice(-1) - 1);      // the loadout's cards
    });
    addEventListener("keyup", e => { if (KEYS[e.code]) this.keys[KEYS[e.code]] = false; if (e.code === "Space") this.held = false; if (e.code.startsWith("Shift") || e.code === "KeyK") this.fast = false; if (e.key === "Meta") this.clear(); });      // a Mac never says when other keys are let go while Cmd is down
    addEventListener("blur", () => this.clear());

    // Drag with a mouse to look around; drag with a finger to walk.
    const knob = this.knob = document.getElementById("stick");
    // A press that barely moves is a click, with either.
    let drag = null, tap = null;
    canvas.addEventListener("pointerdown", e => {
      canvas.focus({ preventScroll: true }); tap = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp };
      if (e.pointerType === "mouse") { drag = { id: e.pointerId, x: e.clientX }; canvas.setPointerCapture(e.pointerId); }
      else if (!this.stick) { document.body.classList.add("touch"); this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; canvas.setPointerCapture(e.pointerId); knob.style.translate = `${e.clientX}px ${e.clientY}px`; knob.hidden = false; on.moved(); }
    });
    canvas.addEventListener("pointermove", e => {
      if (tap?.id === e.pointerId && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 7) tap = null;
      if (e.pointerType === "mouse") (this.mouse ||= {}).x = e.clientX, this.mouse.y = e.clientY;
      if (drag?.id === e.pointerId) { this.orbit -= (e.clientX - drag.x) * 0.005; drag.x = e.clientX; }
      const s = this.stick;
      if (s?.id === e.pointerId) {
        let dx = (e.clientX - s.x) / 52, dy = (e.clientY - s.y) / 52; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
        s.dx = dx; s.dy = dy; knob.firstElementChild.style.translate = `${dx * 34}px ${dy * 34}px`;
      }
    });
    const up = e => { if (drag?.id === e.pointerId) drag = null; if (this.stick?.id === e.pointerId) this.lift(); };
    canvas.addEventListener("pointerleave", () => { this.mouse = null; });
    canvas.addEventListener("pointerup", e => { up(e); if (tap?.id === e.pointerId && e.button === 0 && e.timeStamp - tap.at < 500) on.click(e.clientX, e.clientY); tap = null; }); canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", e => { e.preventDefault(); this.zoom = Math.max(0.6, Math.min(3.8, this.zoom * Math.exp(e.deltaY * 0.001))); }, { passive: false });
    const hold = (id, down) => { const b = document.getElementById(id); b.addEventListener("pointerdown", e => { e.preventDefault(); down(); }); for (const t of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(t, () => { this[id === "jump" ? "held" : "fast"] = false; }); };
    hold("jump", () => this.enabled && jump()); hold("dash", () => this.enabled && dash());
    if (matchMedia("(pointer: coarse)").matches) document.body.classList.add("touch");
    this.on = on; this.jumpNow = jump; this.dashNow = dash;
  }
  clear() { this.keys = {}; this.held = this.fast = false; this.lift(); }
  lift() { this.stick = null; this.knob.hidden = true; this.knob.firstElementChild.style.translate = "0 0"; }

  poll() {
    const k = this.keys; let x = (k.right ? 1 : 0) - (k.left ? 1 : 0), y = (k.up ? 1 : 0) - (k.down ? 1 : 0);
    if (this.stick) { const l = Math.hypot(this.stick.dx, this.stick.dy); if (l > 0.14) { x = this.stick.dx; y = -this.stick.dy; } }
    let pad = null; try { pad = navigator.getGamepads?.().find(Boolean); } catch { /* blocked in some frames */ }
    if (pad) {
      const [gx, gy] = pad.axes; if (Math.hypot(gx, gy) > 0.2) { x = gx; y = -gy; this.on.moved(); }
      const b = i => pad.buttons[i]?.pressed, w = this.padWas;
      if (this.enabled) { if (b(0) && !w[0]) this.jumpNow(); if (!b(0) && w[0]) this.held = false; const d = b(1) || b(7); if (d && !w[1]) this.dashNow(); if (!d && w[1]) this.fast = false; }
      if (b(2) && !w[2]) this.on.open(); if (b(3) && !w[3]) this.on.loadout();
      for (const [i, way] of [[4, -1], [5, 1], [14, -1], [15, 1]]) if (b(i) && !w[i]) this.on.turn(way);      // bumpers or d-pad
      for (const i of [4, 5, 14, 15]) w[i] = b(i);
      w[0] = b(0); w[1] = b(1) || b(7); w[2] = b(2); w[3] = b(3);
    }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    this.x = this.enabled ? x : 0; this.y = this.enabled ? y : 0;
  }
}
