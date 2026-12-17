import { GEAR } from "./gear.js";

// The flat parts: the notebook, the prompt, and the pages that open.
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.flat().filter(Boolean)); return n; };
const link = (url, text) => url ? el("a", { href: url, textContent: text, ...(url.startsWith("http") ? { target: "_blank", rel: "noopener" } : {}) }) : null;
const list = points => points?.length ? el("ul", {}, points.map(t => el("li", { textContent: t }))) : null;
const text = (className, t) => t ? el("p", { className, textContent: t }) : null;
function drawing(d) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS(svg.namespaceURI, "path");
  svg.setAttribute("viewBox", "0 0 64 64"); svg.setAttribute("aria-hidden", "true"); path.setAttribute("d", d); svg.append(path); return svg;
}
function gearCard(id, equip) {
  const g = GEAR[id], svg = drawing(g.icon);
  const b = el("button", { type: "button", className: "equip", onclick: () => equip(id) }); b.dataset.gear = id; b.setAttribute("aria-label", "Equip " + g.name);
  return el("div", { className: "gearcard" }, svg, el("div", {}, el("strong", { textContent: g.name }), el("p", { textContent: g.blurb })), b);
}

// Whatever words an entry has, in order.
const words = o => [...[].concat(o.body || o.summary || o.about || []).map(t => text("", t)), list(o.points), text("note", o.note), (o.demo || o.code) && el("p", { className: "links" }, link(o.demo, "See it live"), link(o.code, "Read the code"))].filter(Boolean);

// One notebook for the whole island, with a tab per place and, under the open one, a smaller tab for each thing in it.
// ENTRIES says, for each place: the name on the tab, the heading, the line under it, and the entry in content.js it
// came from. `id` is the name a single easel, plinth or star opens it by. `bare` ones have no spots for pictures.
const job = (j, equip) => ({ from: j, tab: j.tab || j.company, title: j.role || j.company, meta: [j.role && j.company, j.dates], extra: () => equip && GEAR[j.gear] && gearCard(j.gear, equip) });
const chips = names => el("ul", { className: "chips" }, names.map(t => el("li", { textContent: t })));
const inside = e => e.pages || (e.from.pages || []).map(o => ({ from: o, tab: o.title, title: o.title, meta: [o.meta] }));      // the pages under an entry
const ENTRIES = {
  about: s => [{ from: s, tab: s.title, title: s.title }, ...s.interests.map(i => ({ from: i, tab: i.name, title: i.name }))],
  projects: s => s.items.map((p, i) => ({ id: "project:" + i, from: p, tab: p.name, title: p.name, meta: [p.year, ...(p.tags || [])] })),
  experience: (s, equip) => s.items.map((j, i) => ({ id: "job:" + i, ...job(j, equip) })),
  research: s => s.items.map(j => job(j)),
  leadership: s => s.items.map(j => job(j)),
  skills: s => [s.pile, s.loose].map(g => ({ bare: true, from: g, tab: g.title, title: g.title, words: () => [chips(g.items)] })),
  education: s => {
    const all = s.items.flatMap(i => i.courses || []), name = "Relevant coursework";
    return [...s.items.map(j => job(j)), ...(all.length ? [{ bare: true, from: {}, tab: name, title: name,
      pages: all.map((k, i) => ({ bare: true, id: "course:" + i, from: k, tab: k.name, title: k.name, meta: [name] })) }] : [])];
  },
  contact: s => [{ bare: true, from: s, tab: s.title, title: s.title, words: () => [...words(s), el("ul", { className: "contact" }, s.links.map(l => el("li", {}, link(l.url, l.label))))] }],
};
const heading = (p, tag = "h2") => [el(tag, { textContent: p.title }), text("meta", (p.meta || []).filter(Boolean).join(", "))].filter(Boolean);
const said = p => [...(p.words ? p.words() : words(p.from)), p.extra?.()].filter(Boolean);

// All the pages of a place: each entry, followed by its own `pages`. `key` is the name its pictures are filed under.
const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const spread = (at, entries) => entries.flatMap(e => {
  const top = { ...e, at, key: at + "/" + slug(e.tab) };
  top.subs = inside(e).map(o => ({ ...o, at, key: top.key + "/" + slug(o.tab), top }));
  return [top, ...top.subs];
});

const HOME = { project: "projects", job: "experience", course: "education", ride: "research" };
const home = id => { const kind = id.split(":")[0]; return HOME[kind] || kind; };
const SECTIONS = ["about", "experience", "projects", "research", "leadership", "skills", "education", "contact"];
const CALM = matchMedia("(prefers-reduced-motion: reduce)"), PHONE = matchMedia("(max-width: 760px)");      // a phone gets one long sheet
const SPOTS = 2;                                            // empty frames on a page that has no pictures yet
const FILM = /\.(mp4|m4v|mov|webm)$/i;

// ── pictures and videos ───────────────────────────────────────────────
// They come from an entry's `photos` in content.js and from photos/list.json, which serve.py writes to when you add
// some on your own computer. Only there can they be saved, so only there do the buttons show.
const MINE = ["localhost", "127.0.0.1"].includes(location.hostname);
const art = (cls, box, d) => { const t = document.createElement("template"); t.innerHTML = `<svg class="${cls}" viewBox="${box}" preserveAspectRatio="${cls === "torn" ? "none" : "xMidYMid"}" aria-hidden="true"><path d="${d}"/></svg>`; return t.content.firstChild; };
const TORN = (() => {                                       // a print with a ragged right and bottom edge
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647; let d = "M.6 .8L99 .4";
  for (let y = 3; y < 98; y += 2.6) d += `L${(98.6 + r() * 1.2).toFixed(2)} ${y.toFixed(1)}`;
  for (let x = 99; x > 1; x -= 1.5) d += `L${x.toFixed(1)} ${(97.6 + r() * 2.2).toFixed(2)}`;
  return d + "Z";
})();
const CLIP = "M14 46L30 12Q34 4 41 8T45 20L26 60Q22 68 15 64T11 52L29 14M20 52L36 18";
const EMPTY = "M4 4L96 3L97 60L3 61ZM6 58L32 28L48 46L64 22L94 57M74 14a6 6 0 1 0 .1 0", EMPTY_FILM = "M4 4L96 3L97 60L3 61ZM42 20L62 32L42 45Z";
// Shrinks a picture before it is saved. Redrawing it also drops hidden details such as where it was taken.
async function shrink(file) {
  const img = await createImageBitmap(file), k = Math.min(1, 1800 / Math.max(img.width, img.height)), c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); img.close();
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error("empty")), "image/jpeg", 0.86));
}

// A still copy of a page, for the sheet that turns. It remembers how far things were scrolled.
function copy(page) {
  const c = page.cloneNode(true), from = page.querySelectorAll("#page, #more, .strip");
  c.querySelectorAll("#page, #more, .strip").forEach((e, i) => { e.dataset.at = from[i].scrollTop + " " + from[i].scrollLeft; });
  c.querySelectorAll("video").forEach(v => v.removeAttribute("src")); c.querySelectorAll("img").forEach(i => { i.decoding = "sync"; });
  return c;
}

export class UI {
  constructor(content, { changed, equip, wear }) {
    this.equip = id => { equip(id); if (this.worn === id) this.close(); };      // step out of the way to show it off
    this.changed = changed; this.current = null; this.photos = {};
    for (const k of ["panel", "page", "prompt", "caption", "tabs", "left", "right", "book", "leaf", "under", "frame", "more", "turn", "world", "loadout", "cards"]) this["$" + k] = document.getElementById(k);
    this.pages = SECTIONS.flatMap(at => spread(at, ENTRIES[at](content[at], this.equip)));      // the whole book, in order
    document.getElementById("contents").onclick = () => this.open(SECTIONS[0]);
    this.group = {};
    for (const at of SECTIONS) {                            // a closed tab only lets the edges of the ones inside it peek out
      const mine = this.pages.filter(p => p.at === at), many = mine.length > 1;
      const subs = !many ? [] : mine.filter(p => !p.top).map(p => p.button = el("button", { type: "button", textContent: p.tab, onclick: () => this.show(p) }));
      this.$tabs.append(this.group[at] = el("div", { className: "group" }, el("button", { type: "button", className: "main", textContent: content[at].sign, onclick: () => this.page?.at === at ? this.fold(!this.folded) : this.open(at) }),
        subs.length > 0 && el("div", { className: "peek" }, subs.slice(0, 3).map(() => el("i"))), subs.length > 0 && el("div", { className: "subs" }, el("div", {}, subs))));
      if (many) this.group[at].firstElementChild.setAttribute("aria-expanded", "false");
    }
    document.getElementById("close").onclick = () => this.close();
    // The loadout (Q): a card per piece of gear, low on the screen so you can keep moving and try it out above.
    document.getElementById("done").onclick = () => this.choose(false);
    const foot = { name: "On foot", blurb: "Just you: a jump and a quick dash.", icon: "M32 6a7 7 0 1 0 .1 0zM32 21V40M32 25L21 37M32 25L43 37M32 40L24 58M32 40L40 58" };
    this.cards = [{ id: null, g: foot, from: "Nothing equipped" }, ...content.experience.items.filter(j => GEAR[j.gear]).map(j => ({ id: j.gear, g: GEAR[j.gear], from: j.company }))].map(({ id, g, from }, i) => {
      const b = el("button", { type: "button", className: "card", onclick: e => { wear(id); if (e.detail) this.$world.focus({ preventScroll: true }); } }, el("kbd", { textContent: i + 1 }), drawing(g.icon), el("strong", { textContent: g.name }), el("small", { textContent: from }), el("span", { textContent: g.blurb })); b.gear = id; return b;
    });
    this.$cards.append(...this.cards);
    this.$turn.firstElementChild.onclick = () => this.turn(-1); this.$turn.lastElementChild.onclick = () => this.turn(1);
    PHONE.addEventListener("change", () => { if (this.current) this.pictures(); });
    fetch("photos/list.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : {}).then(all => { this.photos = all; if (this.current) this.pictures(); }).catch(() => {});
  }
  // Opens the notebook at a place, or at one thing in it. If it is open already, it turns to it.
  open(id) {
    const at = home(id), was = this.current; this.current = id;
    if (!was) this.page = null;
    this.show(this.pages.find(p => p.id === id) || this.pages.find(p => p.at === at));
    if (was) return;
    this.choose(false); this.$panel.inert = false; this.$panel.classList.add("open"); document.body.classList.add("reading"); document.getElementById("close").focus({ preventScroll: true }); this.changed(true);
  }
  // Turns to a page: words on the left and pictures on the right, or the title on the left when there are only words.
  show(p) {
    const was = this.page; if (p === was) return;
    const flat = !was || CALM.matches || PHONE.matches, old = flat ? null : [copy(this.$left), copy(this.$right)];
    this.page = p;
    for (const at of SECTIONS) { const main = this.group[at].firstElementChild; if (at === p.at) main.setAttribute("aria-current", "true"); else main.removeAttribute("aria-current"); }
    const tab = (p.top || p).button;                        // pages under an entry share its tab
    for (const q of this.pages) if (q.button && q.button === tab) tab.setAttribute("aria-current", "page"); else q.button?.removeAttribute("aria-current");
    this.pictures(); this.$page.scrollTop = this.$more.scrollTop = this.$book.scrollTop = 0;
    [...this.$turn.children].forEach((b, i) => { b.lastElementChild.textContent = this.beside(i ? 1 : -1).tab; });      // where each button leads
    this.fold(was?.at === p.at && this.folded);
    if (old) this.turned(old, this.pages.indexOf(p) < this.pages.indexOf(was));
  }
  // Opens or closes the tabs under the current place, then brings the current one into view once they have finished moving.
  fold(shut) {
    const p = this.page; this.folded = shut;
    for (const at of SECTIONS) { const g = this.group[at], on = at === p.at && !shut; g.classList.toggle("on", on); if (g.children[1]) g.firstElementChild.setAttribute("aria-expanded", on); }
    clearTimeout(this.settle); this.settle = setTimeout(() => ((!shut && (p.top || p).button) || this.group[p.at].firstElementChild).scrollIntoView({ block: "nearest", inline: "center", behavior: CALM.matches ? "auto" : "smooth" }), 300);
  }
  // A real sheet swings across, with copies of the pages on its two sides. The page it will land on keeps its old look
  // until then, under another copy.
  turned([left, right], back) {
    const { $leaf: leaf, $under: under } = this, side = back ? this.$right : this.$left;
    for (const n of [leaf, under]) { n.getAnimations().forEach(a => a.cancel()); n.style.width = this.$right.offsetWidth + "px"; n.style.left = (n === leaf ? this.$right : side).offsetLeft + "px"; }
    const fresh = copy(back ? this.$right : this.$left), [front, rear] = back ? [fresh, left] : [right, fresh];
    under.replaceChildren((back ? right : left).cloneNode(true)); leaf.replaceChildren(front, rear); front.classList.add("front"); rear.classList.add("rear");
    for (const n of [under, leaf]) n.querySelectorAll("[data-at]").forEach(e => { [e.scrollTop, e.scrollLeft] = e.dataset.at.split(" "); });
    const go = leaf.animate(["rotateY(0)", "rotateY(-180deg)"].map((transform, i, all) => ({ transform: back ? all[1 - i] : transform })), { duration: 620, easing: "cubic-bezier(.4, .1, .25, 1)", fill: "both" });
    leaf.hidden = under.hidden = false; this.going = go;
    go.onfinish = () => { if (this.going !== go) return; leaf.hidden = under.hidden = true; leaf.replaceChildren(); under.replaceChildren(); go.cancel(); };
  }
  beside(by) { const n = this.pages.length; return this.pages[(this.pages.indexOf(this.page) + by + n) % n]; }
  turn(by) { if (this.current) this.show(this.beside(by)); }

  // Lays out the open page. The print on the right holds two pictures or videos at a time (one on a phone): swipe, drag
  // or use the arrows for the rest.
  pictures(to = 0) {
    const p = this.page, list = (l, more) => (l || []).map(f => ({ ...more, ...(typeof f === "string" ? { src: f } : f) })), all = [...list(p.from.photos), ...list(this.photos[p.key], { added: true })];
    const spots = all.length || p.bare ? 0 : SPOTS, frame = this.$frame, only = !all.length && !spots;
    const say = said(p); if (p.subs?.length) say.push(el("ul", { className: "chips" }, p.subs.map(q => el("li", {}, el("button", { type: "button", textContent: q.tab, onclick: () => this.show(q) })))));      // the way to the pages under it
    this.$left.className = this.$right.className = only ? "words" : "both"; this.$page.replaceChildren(...heading(p), ...(only ? [] : say)); this.$more.replaceChildren(...(only ? say : [])); this.wear(this.worn);
    const add = MINE && el("label", { className: "add" }, "Add pictures or videos", el("input", { type: "file", accept: "image/*,video/mp4,video/webm,video/quicktime", multiple: true, onchange: e => this.save(p, [...e.target.files]) }));
    this.count = all.length;
    if (only) return frame.replaceChildren(...(add ? [add] : []));
    const look = f => FILM.test(f.src) ? el("video", { src: f.src, controls: true, playsInline: true, preload: "metadata" }) : el("img", { src: f.src, alt: f.alt || f.caption || "", draggable: false, decoding: "async" });
    const shots = all.map(f => el("figure", {}, look(f), (f.caption || (MINE && f.added)) && el("figcaption", {}, f.caption || "", MINE && f.added && el("button", { type: "button", className: "drop", textContent: "Remove", onclick: () => this.drop(p, f) }))));
    for (let i = 0; i < spots; i++) shots.push(el("figure", { className: "empty" }, art("", "0 0 100 64", i % 2 ? EMPTY_FILM : EMPTY)));
    const per = PHONE.matches ? 1 : 2, n = Math.ceil(shots.length / per);
    const strip = el("div", { className: "strip", tabIndex: n > 1 ? 0 : -1 }, [...Array(n)].map((_, i) => el("div", { className: "slide" }, shots.slice(i * per, i * per + per))));
    const count = el("span", {}), at = () => Math.min(n - 1, Math.max(0, Math.round(strip.scrollLeft / (strip.clientWidth || 1))));
    const arrow = (by, sign, name) => { const b = el("button", { type: "button", textContent: sign, onclick: () => strip.scrollTo({ left: (at() + by + n) % n * strip.clientWidth, behavior: CALM.matches ? "auto" : "smooth" }) }); b.setAttribute("aria-label", name); return b; };
    let shown = -1; const mark = () => { if (at() === shown) return; shown = at(); count.textContent = `${shown + 1} of ${n}`; this.hush(); };
    strip.onscroll = mark; if (n > 1) this.drag(strip);
    frame.replaceChildren(art("torn", "0 0 100 100", TORN), strip, ...(n > 1 || add ? [el("div", { className: "bar" }, n > 1 ? [arrow(-1, "←", "Previous pictures"), count, arrow(1, "→", "Next pictures")] : [], el("i", {}), add)] : []), art("clip", "0 0 56 72", CLIP));
    strip.scrollLeft = Math.floor(to / per) * strip.clientWidth; mark();
  }
  hush() { for (const v of this.$frame.querySelectorAll("video")) v.pause(); }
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
  async ask(method, query, body) {
    const r = await fetch("photos?" + new URLSearchParams(query), { method, body });
    if (!r.ok) throw new Error(r.status === 400 ? "That file isn't a picture or video, or is over 95 MB." : "To save these, start the site with: python3 serve.py");
    this.photos = await r.json();
  }
  async save(p, files) {
    const here = () => this.current && this.page === p, before = this.count; let wrong = "", saved = 0;
    for (const f of files) {
      let small = f; if (!FILM.test(f.name)) try { small = await shrink(f); } catch { wrong = `${f.name} couldn't be read. Try a JPEG, PNG or MP4.`; continue; }
      try { await this.ask("POST", { page: p.key }, small); saved++; } catch (e) { wrong = e instanceof TypeError ? "The server has stopped. Start it with: python3 serve.py" : e.message; break; }
    }
    if (!here()) return;
    if (saved) this.pictures(before);
    if (wrong) this.tell(wrong);
  }
  async drop(p, f) {
    try { await this.ask("DELETE", { page: p.key, src: f.src }); if (this.page === p) this.pictures(); } catch (e) { this.tell(e.message); }
  }
  tell(t) { this.$frame.querySelector(".wrong")?.remove(); this.$frame.append(el("p", { className: "wrong", role: "alert", textContent: t })); }

  close() {
    if (!this.current) return;
    this.hush(); this.current = null; this.$panel.inert = true; this.$panel.classList.remove("open"); document.body.classList.remove("reading"); this.$world.focus({ preventScroll: true }); this.changed(false);
  }
  choose(open) {
    if (open === !!this.choosing || (open && this.current)) return;
    this.choosing = open; this.$loadout.inert = !open; this.$loadout.classList.toggle("open", open); document.body.classList.toggle("choosing", open);
    this.$world.focus({ preventScroll: true });      // you can still walk about with it open
  }
  pick(i) { if (this.choosing) this.cards[i]?.click(); }
  step(by) { const n = this.cards.length; this.pick((this.cards.findIndex(b => b.gear === (this.worn || null)) + by + n) % n); }
  // Keeps every equip button in step with what is worn.
  wear(id) {
    this.worn = id; for (const b of this.cards) b.setAttribute("aria-pressed", b.gear === (id || null));
    for (const b of this.$book.querySelectorAll(".equip")) { const on = b.dataset.gear === id; b.textContent = on ? "Take off" : "Equip"; b.setAttribute("aria-label", (on ? "Take off " : "Equip ") + GEAR[b.dataset.gear].name); b.classList.toggle("on", on); }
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
  document.body.replaceChildren(el("main", {}, el("h1", { textContent: c.name }), el("p", { textContent: c.tagline }), SECTIONS.map(id => el("section", {}, el("h2", { textContent: c[id].sign }), ENTRIES[id](c[id]).map(e => el("article", {}, heading(e, "h3"), said(e), inside(e).flatMap(o => [el("h4", { textContent: o.title }), ...said(o)])))))));
}
