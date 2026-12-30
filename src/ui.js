import { GEAR } from "./gear.js";
import { atlas, place, wall, HOLDS, blob } from "./atlas.js";

// The flat parts: the file drawer, the prompt, and the pages that open.
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.flat().filter(Boolean)); return n; };
const link = (url, text) => url ? el("a", { href: url, textContent: text, ...(/^http|\.pdf$/.test(url) ? { target: "_blank", rel: "noopener" } : {}) }) : null;
const list = points => points?.length ? el("ul", {}, points.map(t => el("li", { textContent: t }))) : null;
const text = (className, t) => t ? el("p", { className, textContent: t }) : null;
const CALM = matchMedia("(prefers-reduced-motion: reduce)"), PHONE = matchMedia("(max-width: 760px)");      // a phone shows one picture at a time, and the scrapbook in one column
function drawing(d) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS(svg.namespaceURI, "path");
  svg.setAttribute("viewBox", "0 0 64 64"); svg.setAttribute("aria-hidden", "true"); path.setAttribute("d", d); svg.append(path); return svg;
}
// Whatever words an entry has, in order.
const words = o => [...[].concat(o.body || o.summary || o.about || []).map(t => text("", t)), list(o.points), text("note", o.note), (o.demo || o.code) && el("p", { className: "links" }, link(o.demo, "See it live"), link(o.code, "Read the code"))].filter(Boolean);

// One drawer for the whole island, with a folder per place and, on the open one, a smaller tab for each thing in it.
// ENTRIES says, for each place: the name on the tab, the heading, the line under it, and the entry in content.js it
// came from. `id` is the name a single easel, plinth or star opens it by. `bare` ones have no spots for pictures.
const job = j => ({ from: j, tab: j.tab || j.company, title: j.role || j.company, meta: [j.team || (j.role && j.company), j.dates] });
// An internship or project written in sections reads straight down, its pictures placed among the words. A bullet that
// opens with a short phrase of up to five words ("Fluent's quirks. ...") shows that phrase in bold. An internship
// without sections is a page of only words (`still`).
const point = t => { const m = /^((?:[^ .]+ ){0,4}[^ .]+\.) (.+)$/.exec(t); return el("li", {}, m ? [el("b", { textContent: m[1] }), " " + m[2]] : t); };
// Stacked pics: pictures stacked like prints, turned with the < and > on the front one. One alone is just a print.
// (The scrapbook also has shuffled pics: see `shuffle`.)
const shot = f => { const n = el("img", { src: f.src, alt: f.alt || "", draggable: false, decoding: "async" }); if (f.focus) n.style.objectPosition = f.focus; return n; };      // `focus`: the part to keep when cropped
// Every picture has a small expand button at its corner that grows it large over the blurred page (`view`), and a
// course opens the same way as a card. Esc, Close or a click anywhere lets it down; while it is up, keys go nowhere else.
let viewer;
const view = (from, big) => {
  if (!viewer) {
    const shut = () => { viewer.hidden = true; viewer.back?.focus({ preventScroll: true }); };
    viewer = el("div", { id: "view", role: "dialog", ariaModal: "true", hidden: true, onclick: shut }, el("button", { type: "button", className: "shut", textContent: "Close" }));
    addEventListener("keydown", e => { if (viewer.hidden || e.key === "Tab") return; e.stopImmediatePropagation(); if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { e.preventDefault(); shut(); } }, true);
    document.body.append(viewer);
  }
  viewer.firstChild.classList.contains("shut") || viewer.firstChild.remove(); viewer.prepend(big);
  viewer.ariaLabel = big.alt || big.querySelector?.("h3")?.textContent || "Picture";
  viewer.back = document.activeElement; viewer.hidden = false; viewer.lastChild.focus({ preventScroll: true });
  if (CALM.matches || !from) return;
  big.style.visibility = "hidden";
  (big.decode ? big.decode().catch(() => {}) : Promise.resolve()).then(() => {      // it grows out of what was clicked
    big.style.visibility = ""; const a = from.getBoundingClientRect(), b = big.getBoundingClientRect(); if (!b.width) return;
    big.animate([{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width})`, opacity: .4 }, { transform: "none", opacity: 1 }], { duration: 300, easing: "cubic-bezier(.3, .7, .2, 1)" });
  });
};
// The contact form. There is no server, so Send opens the visitor's own email app, addressed to Jerry and filled in.
const letter = to => {
  const field = (name, words, props) => el("label", {}, words, el(props.rows ? "textarea" : "input", { name, required: true, ...props }));
  return el("form", { className: "letter", onsubmit: e => {
    e.preventDefault(); const f = e.target.elements;
    location.href = `mailto:${to}?subject=${encodeURIComponent(f.about.value)}&body=${encodeURIComponent(f.note.value + "\n\n" + f.who.value + "\n" + f.from.value)}`;
  } }, el("p", { className: "to", textContent: "To: " + to }), field("who", "Your name", { autocomplete: "name" }), field("from", "Your email", { type: "email", autocomplete: "email" }), field("about", "Subject", {}),
    field("note", "Message", { rows: 6 }), el("button", { type: "submit", textContent: "Send" }));
};
// LinkedIn and GitHub as ink marks (their usual logos), named for screen readers.
const ICONS = {
  linkedin: "M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.23 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z",
  github: "M12 .3a12 12 0 0 0-3.8 23.38c.6.12.83-.26.83-.57l-.02-2.04c-3.34.73-4.04-1.6-4.04-1.6-.55-1.4-1.34-1.77-1.34-1.77-1.08-.74.09-.73.09-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.8 1.3 3.5 1 .1-.78.42-1.3.76-1.6-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92.42.36.81 1.1.81 2.22l-.01 3.29c0 .31.2.69.82.57A12 12 0 0 0 12 .3",
};
const icon = l => {
  const a = link(l.url, ""), svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS(svg.namespaceURI, "path");
  svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true"); path.setAttribute("d", ICONS[l.icon] || ""); svg.append(path);
  a.ariaLabel = l.label; a.title = l.label; a.append(svg); return a;
};
// A course, as a card: its name and number, a description from its syllabus, then Jerry's reflection on it.
const course = k => el("div", { className: "course dense" }, el("h3", { textContent: k.name }), text("meta", k.code),
  label("Course description"), text("", k.about), label("Course reflection"), text(k.review ? "" : "note", k.review || "More to come."));
const GROW = "M4 10V4h6M4 4l6 6M20 14v6h-6M20 20l-6-6";
const grow = img => el("button", { type: "button", className: "grow", ariaLabel: "Expand picture", title: "Expand picture", onclick: e => { e.stopPropagation(); view(img, el("img", { src: img.currentSrc || img.src, alt: img.alt })); } }, art("", "0 0 24 24", GROW));
const framed = f => { const n = shot(f); return [n, grow(n)]; };
// A stack's < and >, on its front picture: > sends the front print to the back, < brings the back one to the front.
// `turn(by)` does the turning; the prints are read afresh each time (a shuffle may have swapped one in).
const flips = turn => [["prev", "M15 4l-8 8 8 8", "Previous picture", 1], ["next", "M9 4l8 8-8 8", "Next picture", -1]].map(([k, d, say, by]) =>
  el("button", { type: "button", className: "flip " + k, ariaLabel: say, title: say, onclick: e => { e.stopPropagation(); turn(by); } }, art("", "0 0 24 24", d)));
const rot = (all, by) => all.forEach(n => { n.dataset.n = (+n.dataset.n + all.length + by) % all.length; });
const stack = (all, wide) => {
  const cls = wide ? "stack wide" : "stack", prints = all.map((f, i) => { const n = el("figure", {}, framed(f)); n.dataset.n = i; return n; });
  return prints.length < 2 ? el("div", { className: cls }, prints) : el("div", { className: cls + " many" }, prints, flips(by => rot(prints, by)));
};
// A scrapbook (SASE), after pictures from Jerry: oldest first, each event a main polaroid (its name and date written under
// it) with any others around it, placed by hand on a six-column grid (`row`, `col`, `drop` in content.js). Its `note` is
// written in a gap nearby, with a hand-drawn arrow to the main polaroid. An event with `shuffle` has shuffled pics: the
// ones around the main one grow a little under the pointer, and a click swaps one with the main picture, both gliding to
// their new places like shuffled cards. A polaroid's shape follows its picture (portrait or landscape) once it loads, and
// empty frames stand in until then. The arrows are drawn from where everything really sits, again whenever something in
// the scrapbook changes size (at most once a frame, never every frame).
const LOOKS = [[-3, -6], [2.5, 8], [-1.5, 2], [4, -8], [-4, 6], [1.5, -4]];      // each polaroid's tilt (degrees) and nudge (px)
const media = f => f.vlog?.href ? el("a", { className: "vlog", href: f.vlog.href, target: "_blank", rel: "noopener", ariaLabel: "Watch on Instagram", title: "Watch on Instagram" },
    f.vlog.cover ? shot({ src: f.vlog.cover, alt: "" }) : el("div", { className: "blank" }, art("", "0 0 100 64", EMPTY_FILM), el("span", { textContent: "Watch on Instagram" })))      // a vlog kept elsewhere: its cover, linked
  : f.vlog !== undefined ? (f.vlog ? el("video", { src: f.vlog, controls: true, playsInline: true, preload: "metadata" }) : el("div", { className: "blank" }, art("", "0 0 100 64", EMPTY_FILM), el("span", { textContent: "Coming soon" })))
  : f.film ? loop(f.film) : f.src ? framed(f) : el("div", { className: "blank" }, art("", "0 0 100 64", EMPTY));
const polaroid = (f, i, cls, name, date, place) => {      // the writing under it: its name, where (if `place`), then when
  const [tilt, dx] = LOOKS[i % LOOKS.length], n = el("figure", { className: `polaroid ${f.wide ? "landscape" : "portrait"} ${cls}` },
    el("div", { className: "pic" }, media(f)), name && el("figcaption", {}, el("b", { textContent: name }), place && el("span", { textContent: place }), date && el("span", { textContent: date })));
  n.querySelector("img, video")?.addEventListener(f.src ? "load" : "loadedmetadata", ({ target: m }) => {
    n.firstChild.dataset.shape = (m.naturalWidth || m.videoWidth) > (m.naturalHeight || m.videoHeight) ? "landscape" : "portrait"; fit(n);
  }, { once: true });
  n.firstChild.dataset.shape = f.wide ? "landscape" : "portrait";
  n.style.cssText = `--tilt:${tilt}deg;--dx:${dx}px`;
  return n;
};
const fit = n => { const wide = n.firstChild.dataset.shape === "landscape"; n.classList.toggle("landscape", wide); n.classList.toggle("portrait", !wide); };      // a polaroid takes its picture's shape
// Shuffled pics: a polaroid from behind and the front one trade places whole (frame, picture, size and tilt), each
// gliding from where it was (FLIP). The name and date stay on whichever is in front. Clicks are caught by the cluster,
// so nothing has to be rewired when they swap. The arrows stay where they were: the first shuffle or turn freezes them
// and holds the row's height (until the page changes width).
const button = (n, on) => { for (const [k, v] of Object.entries({ tabindex: "0", role: "button", "aria-label": "Bring this picture to the front", title: "Bring this picture to the front" })) on ? n.setAttribute(k, v) : n.removeAttribute(k); };
const shuffle = b => {
  b.closest(".scrapbook")?.pin(b.closest(".entry"));
  const lead = b.parentNode.querySelector(".lead"), a = lead.classList.contains("pile") ? lead.querySelector('[data-n="0"]') : lead, was = [a, b].map(n => n.getBoundingClientRect()), spot = document.createComment(""), keys = document.activeElement === b;
  a.replaceWith(spot); b.replaceWith(a); spot.replaceWith(b);
  [a.className, b.className] = [b.className, a.className]; [a.style.cssText, b.style.cssText] = [b.style.cssText, a.style.cssText];
  const [na, nb] = [a.dataset.n, b.dataset.n]; for (const [n, v] of [[a, nb], [b, na]]) v === undefined ? delete n.dataset.n : n.dataset.n = v;      // a place in a pile goes with the place
  fit(a); fit(b); button(a, true); button(b, false);
  const said = a.querySelector("figcaption"); if (said) b.append(said);
  if (keys) a.focus();
  if (!CALM.matches) [a, b].forEach((n, k) => {
    const from = was[k], to = n.getBoundingClientRect();
    n.animate([{ transformOrigin: "0 0", transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})` }, { transformOrigin: "0 0", transform: "none" }], { duration: 480, easing: "cubic-bezier(.3, .7, .2, 1)" });
  });
};
// Stacked pics in a scrapbook: whole polaroids in one pile, the first in front with the name and date, turned with the
// < and > on it; the writing moves to the new front one. The pile keeps the size of its biggest print, so nothing
// around it moves.
const pile = (prints, cls) => {
  prints.forEach((n, i) => { n.dataset.n = i; n.style.cssText = ""; });
  const turn = by => {
    p.closest(".scrapbook")?.pin(p.closest(".entry"));
    const all = [...p.querySelectorAll(":scope > .polaroid")], said = all.find(n => n.dataset.n === "0").querySelector("figcaption");
    rot(all, by);
    if (said) all.find(n => n.dataset.n === "0").append(said);
  };
  const p = el("div", { className: `pile ${cls}` }, prints, prints.length > 1 && flips(turn));
  return p;
};
const scrapbook = events => {
  const arrows = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  arrows.classList.add("arrows"); arrows.setAttribute("aria-hidden", "true");
  const book = el("div", { className: "scrapbook" }, arrows, events.flatMap((e, i) => {
    const [first = { wide: e.wide }, ...rest] = e.photos || [], others = [...rest, ...Array.from({ length: Math.max(0, (e.sides || 0) - rest.length) }, (_, k) => ({ wide: k % 2 === 0 }))];
    const cls = `lead ${e.size === "big" ? "large" : ""}`;
    const piled = e.stack ? e.photos || [] : e.behind && [first, ...e.behind];      // stacked pics: the whole event, or the main one and those behind it
    const main = piled ? pile(piled.map((f, k) => polaroid(f, i + k, e.size === "big" ? "large" : "", !k && e.name, !k && e.date, !k && e.place)), cls) : polaroid(first, i, cls, e.name, e.date, e.place);
    const side = e.stack ? [] : [...others.map((f, k) => polaroid(f, i + k + 1, "extra")), ...e.more ? [pile(e.more.map((f, k) => polaroid(f, i + k + 2, "extra")), "extra")] : [], ...(e.vlogs || []).map((v, k, all) => polaroid({ vlog: v, wide: !v?.href }, i + k + 3, "extra taped", all.length > 1 ? `Vlog ${k + 1}` : "Vlog"))];
    if (e.shuffle) side.slice(0, others.length).forEach(n => { n.classList.add("shuffle"); button(n, true); });
    const half = e.around ? 0 : e.before ?? Math.floor(side.length / 2), n = el("div", { className: "entry" }, el("div", { className: e.around ? "cluster around" : "cluster", onclick: k => { const n = k.target.closest(".shuffle"); if (n) shuffle(n); },
      onkeydown: k => { if ((k.key === "Enter" || k.key === " ") && k.target.classList.contains("shuffle")) { k.preventDefault(); shuffle(k.target); } } }, side.slice(0, half), main, side.slice(half)));
    n.style.cssText = `--row:${e.row};--col:${e.col};--drop:${e.drop || 0}px`;
    const w = e.note; if (!w) return [n];      // its note: a grid item of its own, put by hand in a gap near the pictures
    const note = el("p", { className: "note", textContent: w.text, style: `--row:${w.row};--col:${w.col};--drop:${w.drop || 0}px;--x:${w.x || 0}px;--w:${w.w || 9.5}em;--side:${w.side || "center"};--tilt:${[-1, 1.5, -2, 2.5, -1.5][i % 5]}deg` });
    note.of = n; note.to = w.to === "more" ? n.querySelector(".cluster > .pile.extra") : n.querySelector(".lead");      // its arrow points at the main polaroid, or at the stack beside it
    return [n, note];
  }));
  const held = new Set();
  let wide = 0, still = false;
  const box = (n, o, k) => { const r = n.getBoundingClientRect ? n.getBoundingClientRect() : n; return { x: (r.left - o.left) * k, y: (r.top - o.top) * k, w: r.width * k, h: r.height * k }; };
  const spot = (e, l) => { const b = book.getBoundingClientRect(); return box(l.querySelector('[data-n="0"]') || l, e.getBoundingClientRect(), book.offsetWidth / b.width); };      // what a note points at (a pile's front print), from its entry
  book.pin = e => { still = true; if (!held.has(e)) { held.add(e); e.style.minHeight = e.offsetHeight + "px"; } };      // the arrows stay as drawn, and the row keeps its height so nothing below moves
  const draw = () => {
    if (!book.isConnected) { removeEventListener("resize", soon); return tie.disconnect(); }
    const z = PHONE.matches ? 1 : Math.min(1, (book.parentNode.clientWidth + 92) / book.offsetWidth);      // scaled down whole on a narrower page (one column on a phone)
    book.style.transform = z < 1 ? `scale(${z})` : ""; book.style.marginBottom = z < 1 ? `${(z - 1) * book.offsetHeight}px` : "";
    const b = book.getBoundingClientRect(), k = book.offsetWidth / b.width;
    if (!b.width) return;
    if (book.offsetWidth !== wide) { wide = book.offsetWidth; still = false; held.forEach(e => e.style.minHeight = ""); held.clear(); }
    if (still) return;
    // Each arrow runs from a note's words to its own main polaroid. Of a few starts beside the words and ends around the polaroid, the shortest
    // curve that is long enough to read as an arrow, crosses no picture or other note and points into its picture is drawn.
    const solid = [...book.querySelectorAll(".polaroid, .note")].map(n => ({ ...box(n, b, k), n })), f = v => v.toFixed(1), AROUND = [.15, .5, .85];
    const rim = (r, out) => [...AROUND.flatMap(t => [[r.x + r.w * t, r.y - out, 0, 1, t], [r.x + r.w * t, r.y + r.h + out, 0, -1, t]]), ...AROUND.flatMap(t => [[r.x - out, r.y + r.h * t, 1, 0, t], [r.x + r.w + out, r.y + r.h * t, -1, 0, t]])];      // points just outside, the way in, and how far along
    const curve = ([x1, y1], [x2, y2], side) => { const len = Math.hypot(x2 - x1, y2 - y1), bend = side * Math.min(30, len * .25);
      return { len, x1, y1, x2, y2, cx: (x1 + x2) / 2 - (y2 - y1) / len * bend, cy: (y1 + y2) / 2 + (x2 - x1) / len * bend }; };
    const hits = (c, own, lines) => { let n = 0; for (let t = .1; t < 1.05; t += .1) { const u = 1 - t, x = u * u * c.x1 + 2 * u * t * c.cx + t * t * c.x2, y = u * u * c.y1 + 2 * u * t * c.cy + t * t * c.y2;
      for (const r of [...solid, ...lines]) { if (r.n === own) continue; const g = r.n && r.n.classList.contains("note") ? 24 : 0;      // keep clear of other notes, so an arrow isn't read as theirs
        if (x > r.x - g && x < r.x + r.w + g && y > r.y - g && y < r.y + r.h + g) n += x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h ? 1 : .15; } } return n; };
    arrows.setAttribute("viewBox", `0 0 ${book.offsetWidth} ${book.offsetHeight}`);
    arrows.innerHTML = `<path d="${[...book.querySelectorAll(".note")].map(n => {
      const e = n.of, o = e.getBoundingClientRect(), s = spot(e, n.to), to = { ...s, x: s.x + (o.left - b.left) * k, y: s.y + (o.top - b.top) * k };
      let best, cost = Infinity;
      const range = document.createRange(); range.selectNodeContents(n);
      const lines = [...range.getClientRects()].map(r => box(r, b, k)).filter(r => r.w > 2), L = lines.length, top = lines[0], end = lines[L - 1];
      const starts = [...lines.flatMap((r, i) => [[r.x - 6, r.y + r.h / 2, -1, 0, i / Math.max(1, L - 1)], [r.x + r.w + 6, r.y + r.h / 2, 1, 0, i / Math.max(1, L - 1)]]),      // beside the words themselves, not the note's box
        ...AROUND.flatMap(t => [[top.x + top.w * t, top.y - 6, 0, -1, t], [end.x + end.w * t, end.y + end.h + 6, 0, 1, t]])], mine = new Set(n.to.querySelectorAll(".polaroid"));
      const back = solid.filter(r => mine.has(r.n)), clear = z => { while (back.some(r => z[0] > r.x - 4 && z[0] < r.x + r.w + 4 && z[1] > r.y - 4 && z[1] < r.y + r.h + 4)) { z[0] -= z[2] * 2; z[1] -= z[3] * 2; } return z; };
      for (const a of starts) for (const z of rim(to, 10).map(clear)) for (const side of [1, -1]) {      // aimed at the front print, ending on clear paper past the rest of its pile
        const c = curve(a, z, side), tl = Math.hypot(c.x2 - c.cx, c.y2 - c.cy), into = ((c.x2 - c.cx) * z[2] + (c.y2 - c.cy) * z[3]) / tl;      // the head should point into the picture
        const v = hits(c, n, lines) * 1000 + Math.max(0, 48 - c.len) * 20 + Math.max(0, .7 - into) * 400 + c.len * .3 + Math.abs(z[4] - .5) * 60 + Math.abs(a[4] - .5) * 40;      // best into the middle of a side, not a corner
        if (v < cost) { cost = v; best = c; }
      }
      const { x2, y2, cx, cy } = best, tl = Math.hypot(x2 - cx, y2 - cy), hx = (x2 - cx) / tl, hy = (y2 - cy) / tl;
      return `M${f(best.x1)} ${f(best.y1)}Q${f(cx)} ${f(cy)} ${f(x2)} ${f(y2)}M${f(x2 - 10 * hx - 5 * hy)} ${f(y2 - 10 * hy + 5 * hx)}L${f(x2)} ${f(y2)}L${f(x2 - 10 * hx + 5 * hy)} ${f(y2 - 10 * hy - 5 * hx)}`;
    }).join("")}"/>`;
  };
  let queued = false;
  const soon = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); } };      // once a frame at most
  const tie = new ResizeObserver(soon);
  [book, ...book.querySelectorAll(".polaroid, .note")].forEach(n => tie.observe(n));
  addEventListener("resize", soon);
  return book;
};
const stretch = svg => { svg.setAttribute("preserveAspectRatio", "none"); return svg; };
// A looping video plays only while it is on screen (and the drawer, if any, is open), so several on a page cost nothing out of sight.
const seen = new IntersectionObserver(all => all.forEach(({ target: v, isIntersecting: on }) => {
  if (on && !document.querySelector("#panel:not(.open)")) v.play().catch(() => {}); else v.pause();
  if (!v.isConnected) seen.unobserve(v);
}));
const loop = src => { const v = el("video", { src, playsInline: true, muted: true, defaultMuted: true, loop: true, preload: "metadata" }); seen.observe(v); return v; };
// A picture, stack or video placed among the words of a section (`figures` in content.js), with its caption under it.
// With `href` the whole thing is a link.
const plate = f => {
  const inner = [!("film" in f) ? stack(f.photos, f.wide) : !f.film ? el("div", { className: "soon" }, stretch(art("", "0 0 100 64", EMPTY_FILM)), el("span", { textContent: "Video coming soon" })) : f.loop ? loop(f.film) : el("video", { src: f.film, playsInline: true, controls: true, preload: "metadata" }),
    f.caption && el("figcaption", { textContent: f.caption })];
  return el("figure", { className: `plate ${f.place}${f.wide ? " wide" : ""}${"film" in f ? " film" : ""}` }, f.href ? el("a", { href: f.href, target: "_blank", rel: "noopener" }, inner) : inner);
};
const items = b => b.reduce((all, t) => { if (t.math && all.length) all.at(-1).append(el("span", { className: "math", textContent: t.math })); else all.push(point(t)); return all; }, []);      // a formula goes on its own line, inside the bullet before it
const named = ([t, b]) => el("li", { className: "named" }, [el("b", { textContent: t }), el("span", { textContent: b })]);      // a name on its own line, then what it was
// A paragraph may hold links, written [words](address).
const para = t => { const bits = t.split(/\[([^\]]+)\]\(([^)]+)\)/); return el("p", {}, bits.map((x, i) => i % 3 === 0 ? x : i % 3 === 2 ? link(x, bits[i - 1]) : null)); };
const body = b => Array.isArray(b) ? el("ul", {}, items(b)) : typeof b === "object" ? el("ul", {}, Object.entries(b).map(named)) : b.split("\n\n").map(para);
// A section: its heading, the pictures that go before or beside its words, the words, then the ones after them in a row.
const section = (figures = []) => ([t, b]) => {
  const here = figures.filter(f => f.at === t), end = here.filter(f => f.place === "end").map(plate);
  return [label(t), ...here.filter(f => f.place !== "end").map(plate), ...[].concat(body(b)), end.length && el("div", { className: "row" }, end)];
};
const written = o => o.sections && { dense: true, bare: true, still: true, words: () => Object.entries(o.sections).flatMap(section(o.figures)) };
const intern = j => ({ ...job(j), bare: true, still: true, ...written(j) });
const inside = e => e.pages || (e.from.pages || []).map(o => ({ from: o, tab: o.title, title: o.title, meta: [o.meta] }));      // the pages under an entry
const label = t => el("h4", { className: "label", textContent: t });      // a section of a page, as a journal marks one
const skills = k => [label(k.sign), ...[k.pile, k.loose].map(g => el("p", { className: "kit" }, el("b", { textContent: g.title }), g.items.map(t => t.replaceAll(" ", "\u00a0")).join("\u00a0· ")))];
const ENTRIES = {
  // One page, read in order: who he is, pictures of him and his skills, then where he has been and climbing.
  // Laid out like a written project: his picture at the top left with the words centred beside it; the map, the wall and last the skills.
  about: (s, c) => [{ dense: true, from: s, tab: s.title, title: s.title, side: ui => ui.side(s), after: () => skills(c.skills), words: () => [el("div", { className: "intro" }, s.photo && plate({ place: "left", photos: [s.photo] }), words(s))] }],
  // A project written in sections reads like an internship, its pictures placed among the words.
  projects: s => s.items.map((p, i) => ({ id: "project:" + i, from: p, tab: p.name, title: p.name, meta: [p.year, ...(p.tags || [])], ...written(p) })),
  experience: s => s.items.map((j, i) => ({ id: "job:" + i, ...intern(j) })),
  research: s => s.items.map(j => intern(j)),
  // Shown in pictures more than words: SASE is a scrapbook of its events.
  leadership: s => s.items.map(j => j.events ? { ...job(j), bare: true, still: true, words: () => [scrapbook(j.events)] } : job(j)),
  // Undergraduate and graduate, no pictures. A school's courses are listed on its page, a button each (`course:0` on).
  // A course opens as a card over the page (`course`); a constellation opens the same card.
  education: s => {
    const facts = f => f && el("dl", { className: "facts" }, Object.entries(f).flatMap(([k, v]) => [el("dt", { textContent: k + ":" }), el("dd", { textContent: v })]));
    const list = c => c?.length && [label("Relevant coursework"), el("ul", { className: "chips" }, c.map(k => el("li", {}, el("button", { type: "button", textContent: k.name, onclick: e => view(e.currentTarget, course(k)) }))))];
    return s.items.map(j => ({ ...job(j), bare: true, dense: true, words: () => [facts(j.facts), ...words(j), ...(list(j.courses) || [])] }));
  },
  contact: s => [{ bare: true, from: s, tab: s.title, title: s.title, words: () => [...words(s), letter(s.email), el("ul", { className: "contact" }, s.links.map(l => el("li", {}, icon(l))))] }],
};
const heading = (p, tag = "h2") => [el(tag, { textContent: p.title }), text("meta", (p.meta || []).filter(Boolean).join(", "))].filter(Boolean);
const said = (p, ui) => (p.words ? p.words(ui) : words(p.from)).filter(Boolean);

// All the pages of a place: each entry, followed by its own `pages`.
const spread = (at, entries) => entries.flatMap(e => {
  const top = { ...e, at };
  top.subs = inside(e).map(o => ({ ...o, at, top }));
  return [top, ...top.subs];
});

const HOME = { project: "projects", job: "experience", course: "education", ride: "research", skills: "about" };
const home = id => { const kind = id.split(":")[0]; return HOME[kind] || kind; };
const SECTIONS = ["about", "experience", "projects", "research", "leadership", "education", "contact"];
const SPOTS = 2;                                            // empty frames on a page that has no pictures yet
const FILM = /\.(mp4|m4v|mov|webm)$/i;

// ── pictures and videos ───────────────────────────────────────────────
// They come from an entry's `photos` in content.js: a path, or { src, caption }.
const shots = l => (l || []).map(f => typeof f === "string" ? { src: f } : f);
const art = (cls, box, d) => { const t = document.createElement("template"); t.innerHTML = `<svg class="${cls}" viewBox="${box}" preserveAspectRatio="${cls === "torn" || cls === "shape" ? "none" : "xMidYMid"}" aria-hidden="true"><path d="${d}"/></svg>`; return t.content.firstChild; };
// A file tab: a flat top with curved shoulders running down into the folder's edge, open at the bottom.
const TAB = "M0 40C13 40 15 2 30 2H170C185 2 187 40 200 40";
const tab = (text, className, extra = {}) => { const t = el(extra.onclick ? "button" : "span", { className: "tab " + className, ...extra }, el("span", { textContent: text })); t.prepend(art("shape", "0 0 200 40", TAB)); return t; };
const TORN = (() => {                                       // a print with a ragged right and bottom edge
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647; let d = "M.6 .8L99 .4";
  for (let y = 3; y < 98; y += 2.6) d += `L${(98.6 + r() * 1.2).toFixed(2)} ${y.toFixed(1)}`;
  for (let x = 99; x > 1; x -= 1.5) d += `L${x.toFixed(1)} ${(97.6 + r() * 2.2).toFixed(2)}`;
  return d + "Z";
})();
const CLIP = "M14 46L30 12Q34 4 41 8T45 20L26 60Q22 68 15 64T11 52L29 14M20 52L36 18";
const PIN = "M12 31C9 26 3 18 3 11.5a9 9 0 0 1 18 0C21 18 15 26 12 31ZM12 8a3.5 3.5 0 1 0 .1 0Z";
const EMPTY = "M4 4L96 3L97 60L3 61ZM6 58L32 28L48 46L64 22L94 57M74 14a6 6 0 1 0 .1 0", EMPTY_FILM = "M4 4L96 3L97 60L3 61ZM42 20L62 32L42 45Z";
export class UI {
  constructor(content, { changed, wear }) {
    this.changed = changed; this.current = null; this.courses = content.education.items.flatMap(i => i.courses || []); this.cv = content.resume;
    for (const k of ["panel", "page", "prompt", "caption", "book", "sheets", "back", "label", "frame", "world", "loadout", "cards"]) this["$" + k] = document.getElementById(k);
    this.pages = SECTIONS.flatMap(at => spread(at, ENTRIES[at](content[at], content)));      // every page, in order
    document.getElementById("contents").onclick = () => this.open(SECTIONS[0]);
    document.getElementById("close").onclick = () => this.close();
    // The loadout (Q): a card per piece of gear, low on the screen so you can keep moving and try it out above.
    document.getElementById("done").onclick = () => this.choose(false);
    const foot = { name: "On foot", blurb: "Just you: a jump and a quick dash.", icon: "M32 6a7 7 0 1 0 .1 0zM32 21V40M32 25L21 37M32 25L43 37M32 40L24 58M32 40L40 58" };
    this.cards = [{ id: null, g: foot, from: "Nothing equipped" }, ...content.experience.items.filter(j => GEAR[j.gear]).map(j => ({ id: j.gear, g: GEAR[j.gear], from: j.company }))].map(({ id, g, from }, i) => {
      const b = el("button", { type: "button", className: "card", onclick: e => { wear(id); if (e.detail) this.$world.focus({ preventScroll: true }); } }, el("kbd", { textContent: i + 1 }), drawing(g.icon), el("strong", { textContent: g.name }), el("small", { textContent: from }), el("span", { textContent: g.blurb })); b.gear = id; return b;
    });
    this.$cards.append(...this.cards);
    this.signs = Object.fromEntries(SECTIONS.map(at => [at, content[at].sign]));
    // The drawer: a folder per place, their tabs staggered in two columns. The open place stands where it is filed, its
    // tab slid to the left with smaller tabs beside it for each thing in it, and shows the top of its page.
    // Scrolling it, swiping it up or clicking its paper lifts it over the blurred rest; Close, Esc, a click outside or
    // scrolling up past its top let it down again.
    this.folders = Object.fromEntries(SECTIONS.map((at, i) => [at, el("button", { type: "button", className: "folder", style: `--i: ${i}; --col: ${i % 2}`, onclick: () => this.open(at) }, tab(this.signs[at], "big"))]));
    this.$back.replaceChildren(...Object.values(this.folders));
    const lift = e => !this.raised && !e.target.closest("a, button, input, textarea, label, video, [role=button], .strip, .atlas, .wall, #label");
    this.$sheets.addEventListener("wheel", e => {
      if (!this.raised && e.deltaY > 0) { e.preventDefault(); this.raise(true); }
      else if (this.raised && e.deltaY < 0 && this.$sheets.scrollTop <= 0) { e.preventDefault(); this.raise(false); }
    }, { passive: false });
    this.$sheets.addEventListener("touchstart", e => { this.touchY = e.touches[0].clientY; }, { passive: true });
    this.$sheets.addEventListener("touchmove", e => { if (!this.raised && this.touchY - e.touches[0].clientY > 12) this.raise(true); }, { passive: true });
    this.$book.addEventListener("click", e => { if (lift(e)) this.raise(true); });
    document.getElementById("top").onclick = document.getElementById("dim").onclick = () => this.raise(false);
    PHONE.addEventListener("change", () => { if (this.current) this.pictures(); });
  }
  // Opens the drawer at a place, or at one thing in it. If it is open already, it goes there.
  open(id) {
    const at = home(id), was = this.current; this.current = id;
    if (!was) { this.page = null; this.choose(false); this.$panel.inert = false; this.$panel.classList.add("open"); document.body.classList.add("reading"); document.getElementById("close").focus({ preventScroll: true }); this.changed(true); }
    this.show(this.pages.find(p => p.id === id) || this.pages.find(p => p.at === at));
    const k = /^course:(\d+)$/.exec(id); if (k && this.courses[k[1]]) view(null, course(this.courses[k[1]]));      // a constellation: its course's card, over School
  }
  // Shows a page. A new place starts low in the drawer.
  show(p) {
    const was = this.closed ? null : this.page; if (p === was) return;
    this.pinned = null; this.closed = false; this.page = p;
    if (was?.at !== p.at) this.raise(false, true);
    this.pictures(); this.drawer(was); this.$sheets.scrollTop = 0;
  }
  // Left and right (or a gamepad's bumpers) go to the previous or next page, running on into the next place.
  go(by) { if (!this.current) return; const n = this.pages.length; this.show(this.pages[(this.pages.indexOf(this.page) + by + n) % n]); }
  // Lifts the open page over the blurred rest, or lets it back down into the drawer, scrolled to its top.
  raise(on, now) {
    this.raised = on; this.$panel.classList.toggle("up", this.raised);
    if (!this.raised) this.$sheets.scrollTo({ top: 0, behavior: now || CALM.matches ? "auto" : "smooth" });
    else document.getElementById("top").focus({ preventScroll: true });
  }
  // A new place: its folder comes up where it is filed, its tab sliding to the left, then the tabs for the things in it
  // pop up beside it. The folders filed after it drop to the front of the drawer, so their tabs stay in reach.
  drawer(was) {
    const p = this.page, at = p.at, open = p.top || p;
    if (was?.at !== at) {
      const n = SECTIONS.indexOf(at), f = this.folders[at], from = f.getBoundingClientRect().top;
      for (const n of [this.$sheets, this.$book]) n.getAnimations().forEach(a => a.cancel()); this.subs = this.pages.filter(q => q.at === at && !q.top); if (this.subs.length < 2) this.subs = [];
      this.$label.replaceChildren(tab(this.signs[at], "big main", { type: "button", onclick: () => this.file() }), ...this.subs.map(q => tab(q.tab, "sub", { type: "button", onclick: () => this.show(q) })));
      SECTIONS.forEach((s, i) => { const g = this.folders[s]; g.classList.toggle("gone", i === n); g.classList.toggle("front", i > n); g.style.setProperty("--j", i - n - 1); });
      this.$panel.style.setProperty("--open", n); this.$panel.style.setProperty("--m", SECTIONS.length - n - 1);
      this.$book.style.transition = "none"; this.$book.offsetTop; this.$book.style.transition = "";      // it stands at its own folder at once
      if (!CALM.matches) this.slide(f, from);
    }
    this.subs.forEach((q, i) => { const b = this.$label.children[i + 1]; if (q === open) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  }
  // Clicking the open place's tab files its folder back: the tab slides home and every folder is shut again.
  file() {
    if (this.closed) return;
    this.raise(false, true); this.closed = true;
    const f = this.folders[this.page.at], [main, ...subs] = this.$label.children, t = f.firstChild.getBoundingClientRect(), m = main.getBoundingClientRect();
    SECTIONS.forEach(s => this.folders[s].classList.remove("front"));
    const done = () => { if (!this.closed) return; f.classList.remove("gone"); f.focus({ preventScroll: true }); this.resume(); };
    if (CALM.matches) return done();
    const ease = "cubic-bezier(.3, .8, .3, 1)", go = { duration: 420, easing: ease, fill: "forwards" };
    for (const n of [...subs, this.$sheets]) n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" });
    main.animate([{ transform: "none" }, { transform: `translateX(${t.left - m.left}px)` }], go).onfinish = done;
  }
  // With every folder filed, the resume lies in front of them: a page like the rest, lifted the same way, with its PDF to download.
  resume() {
    const r = this.cv; this.$sheets.getAnimations().forEach(a => a.cancel());
    this.$label.replaceChildren(); this.$panel.style.setProperty("--open", SECTIONS.length); this.$sheets.className = "own"; this.$sheets.scrollTop = 0;
    this.$page.replaceChildren(el("h2", { textContent: r.title }), el("p", { className: "get" }, el("a", { href: r.pdf, download: "Jerry Jiang resume.pdf", textContent: "Download PDF" })));
    this.$frame.replaceChildren(el("img", { className: "resume", src: r.page, alt: "Jerry Jiang's resume", decoding: "async" }));
    if (!CALM.matches) this.$sheets.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
  }
  slide(f, from) {
    const [main, ...subs] = this.$label.children, b = this.$book.getBoundingClientRect(), t = f.firstChild.getBoundingClientRect(), m = main.getBoundingClientRect();
    const ease = "cubic-bezier(.3, .8, .3, 1)", dx = `translateX(${t.left - m.left}px)`, dy = Math.abs(from - b.top) < 4 ? 14 : from - b.top;
    this.$book.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 420, easing: ease });
    main.animate([{ transform: dx }, { offset: .4, transform: dx }, { transform: "none" }], { duration: 820, easing: ease });
    subs.forEach((s, i) => s.animate([{ transform: "translateY(100%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, delay: 640 + i * 80, fill: "backwards", easing: "cubic-bezier(.3, 1.5, .5, 1)" }));
  }

  // Lays out the open page: its words, then its pictures (a strip two at a time, one on a phone), or its own side.
  pictures() {
    const p = this.page, all = p.still ? [] : shots(p.from.photos), frame = this.$frame, only = !p.side && !all.length && p.bare;
    const say = said(p, this); if (p.subs?.length) say.push(el("ul", { className: "chips" }, p.subs.map(q => el("li", {}, el("button", { type: "button", textContent: q.tab, onclick: () => this.show(q) })))));      // the way to the pages under it
    this.$sheets.className = only ? "words" : p.side ? "own" : ""; this.$sheets.classList.toggle("dense", !!p.dense);
    this.$page.replaceChildren(...heading(p), ...say);
    if (p.side) frame.replaceChildren(...p.side(this), ...(p.after?.() || []));      // `after` goes under its own side
    else if (only) frame.replaceChildren();
    else frame.replaceChildren(art("torn", "0 0 100 100", TORN), this.reel(all, { spots: SPOTS, empty: [EMPTY, EMPTY_FILM] }), art("clip", "0 0 56 72", CLIP));
    this.popup();
  }
  // A strip of pictures and videos, `per` at a time: swipe, drag or use the arrows for the rest. Empty frames stand in
  // until there are some.
  reel(all, { per = PHONE.matches ? 1 : 2, spots = 0, empty = [EMPTY], cls = "" }) {
    const look = f => FILM.test(f.src) ? el("video", { src: f.src, controls: true, playsInline: true, preload: "metadata" }) : framed({ src: f.src, alt: f.alt || f.caption || "" });
    const frames = all.map(f => el("figure", {}, look(f), f.caption && el("figcaption", { textContent: f.caption })));
    for (let i = all.length ? spots : 0; i < spots; i++) frames.push(el("figure", { className: "empty" }, art("", "0 0 100 64", empty[i % empty.length])));
    const n = Math.ceil(frames.length / per);
    const strip = el("div", { className: "strip", tabIndex: n > 1 ? 0 : -1 }, [...Array(n)].map((_, i) => el("div", { className: "slide" }, frames.slice(i * per, i * per + per))));
    const count = el("span", {}), at = () => Math.min(n - 1, Math.max(0, Math.round(strip.scrollLeft / (strip.clientWidth || 1))));
    const arrow = (by, sign, name) => { const b = el("button", { type: "button", textContent: sign, onclick: () => strip.scrollTo({ left: (at() + by + n) % n * strip.clientWidth, behavior: CALM.matches ? "auto" : "smooth" }) }); b.setAttribute("aria-label", name); return b; };
    let shown = -1; const mark = () => { if (at() === shown) return; shown = at(); count.textContent = `${shown + 1} of ${n}`; for (const v of strip.querySelectorAll("video")) v.pause(); };
    strip.onscroll = mark; if (n > 1) this.drag(strip);
    queueMicrotask(mark);      // once it is on the page
    return el("div", { className: "reel " + cls }, strip, n > 1 && el("div", { className: "bar" }, arrow(-1, "←", "Previous"), count, arrow(1, "→", "Next")));
  }
  // The rest of the About page: a world map with a pin for each place, and climbing videos under it.
  side(s) {
    const spots = place(s.map.pins.map(p => p.at)), pins = s.map.pins.map((pin, i) => this.marker(pin, "pin", spots[i].at, "Cities and pictures from ", art("", "0 0 24 32", PIN), el("span", { textContent: pin.name })));
    const map = el("div", { className: "atlas" }, atlas(spots.map(p => p.lead).join("")), pins);
    const holds = s.climbing.holds.slice(0, HOLDS.length).map((hold, i) => this.marker(hold, "hold", HOLDS[i], "Video: ", art("", "-10 -10 20 20", blob(i * 13 + 2, 8.5))));
    return [label(s.map.title), text("hint", s.map.hint), map,
      label(s.climbing.title), text("hint", s.climbing.hint), el("div", { className: "wall" }, wall(), holds)];
  }
  // A pin on the map or a hold on the wall: a button over the drawing that opens its pictures or video.
  marker(item, cls, [x, y], say, ...look) {
    const b = el("button", { type: "button", className: cls, onclick: () => this.pin(this.pinned === item ? null : item) }, look);
    b.style.left = x + "%"; b.style.top = y + "%"; b.pin = item; b.setAttribute("aria-label", say + item.name); return b;
  }
  // Its pictures (four at a time) or video (one), over the map and wall. A country lists its cities along the top.
  pin(item) { this.pinned = item; this.city = 0; this.popup(); }
  popup() {
    const item = this.pinned; this.$frame.querySelector(".popup")?.remove();
    let film = false; for (const b of this.$frame.querySelectorAll(".pin, .hold")) { b.setAttribute("aria-pressed", b.pin === item); if (b.pin === item) film = b.classList.contains("hold"); }
    if (!item) return;
    const cities = item.cities || [], one = cities[this.city] || item;
    const row = (cities.length > 1 || cities[0]?.name !== item.name) && el("ul", { className: "chips cities" }, cities.map((c, i) => el("li", {}, el("button", { type: "button", textContent: c.name, ariaPressed: i === this.city, onclick: () => { this.city = i; this.popup(); } }))));
    const box = el("div", { className: "popup", role: "dialog" }, el("h3", { textContent: item.name }),
      el("button", { type: "button", className: "shut", textContent: "Close", onclick: () => this.pin(null) }), row,
      this.reel(shots(one.photos), film ? { per: 1, spots: 1, empty: [EMPTY_FILM] } : { per: PHONE.matches ? 1 : 4, spots: 2, cls: "gallery" }));
    box.setAttribute("aria-label", item.name); this.$frame.append(box);
  }
  hush() { for (const v of this.$sheets.querySelectorAll("video")) v.pause(); }
  drag(strip) {                                             // fingers scroll it by themselves; this is for a mouse
    let from = null;
    strip.onpointerdown = e => { if (e.pointerType !== "mouse" || e.button || e.target.closest("video, button")) return; from = { x: e.clientX, left: strip.scrollLeft }; strip.setPointerCapture(e.pointerId); strip.style.scrollSnapType = "none"; };
    strip.onpointermove = e => { if (from) strip.scrollLeft = from.left + from.x - e.clientX; };
    strip.onpointerup = strip.onpointercancel = e => {
      if (!from) return;
      const w = strip.clientWidth, by = from.x - e.clientX, i = Math.round(from.left / w) + (Math.abs(by) > 40 ? Math.sign(by) : 0); from = null;
      strip.scrollTo({ left: i * w, behavior: CALM.matches ? "auto" : "smooth" }); const snap = () => { strip.style.scrollSnapType = ""; strip.onscrollend = null; }; strip.onscrollend = snap; setTimeout(snap, 900);      // not before it arrives, or it jerks
    };
  }

  close() {
    if (!this.current) return;
    this.hush(); this.raise(false, true); this.current = null; this.$panel.inert = true; this.$panel.classList.remove("open"); document.body.classList.remove("reading"); this.$world.focus({ preventScroll: true }); this.changed(false);
  }
  choose(open) {
    if (open === !!this.choosing || (open && this.current)) return;
    this.choosing = open; this.$loadout.inert = !open; this.$loadout.classList.toggle("open", open); document.body.classList.toggle("choosing", open);
    this.$world.focus({ preventScroll: true });      // you can still walk about with it open
  }
  pick(i) { if (this.choosing) this.cards[i]?.click(); }
  step(by) { const n = this.cards.length; this.pick((this.cards.findIndex(b => b.gear === (this.worn || null)) + by + n) % n); }
  // Keeps the loadout cards in step with what is worn.
  wear(id) {
    this.worn = id; for (const b of this.cards) b.setAttribute("aria-pressed", b.gear === (id || null));
  }
  near(place) {
    if (place === this.place) return; this.place = place;
    if (place) { this.$prompt.children[1].textContent = place.verb || "Open"; this.$prompt.lastElementChild.textContent = place.label; }
    this.$prompt.classList.toggle("on", !!place);
  }
  say(text) { if (text === this.said) return; this.said = text; if (text) this.$caption.textContent = text; this.$caption.classList.toggle("on", !!text); }
}

// No WebGL, or something failed: show the same content as an ordinary page.
export function plain(c) {
  document.body.className = "plain";
  document.body.replaceChildren(el("main", {}, el("h1", { textContent: c.name }), el("p", { textContent: c.tagline }), el("p", {}, link(c.resume.pdf, "Resume (PDF)")), SECTIONS.map(id => el("section", {}, el("h2", { textContent: c[id].sign }), ENTRIES[id](c[id], c).map(e => el("article", {}, heading(e, "h3"), said(e), e.after?.(), inside(e).flatMap(o => [el("h4", { textContent: o.title }), ...said(o)])))))));
}
