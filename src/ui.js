import { GEAR } from "./gear.js";

// The flat parts: the list of places, the prompt, and the pages that open.
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.flat().filter(Boolean)); return n; };
const link = (url, text) => url ? el("a", { href: url, textContent: text, ...(url.startsWith("http") ? { target: "_blank", rel: "noopener" } : {}) }) : null;
const list = points => points?.length ? el("ul", {}, points.map(t => el("li", { textContent: t }))) : null;
const job = (j, equip) => el("article", {}, el("h3", { textContent: j.role || j.company }), el("p", { className: "meta", textContent: [j.role && j.company, j.dates].filter(Boolean).join(", ") }),
  equip && GEAR[j.gear] && gearCard(j.gear, equip), list(j.points), j.note && el("p", { className: "note", textContent: j.note }));

function gearCard(id, equip) {
  const g = GEAR[id], svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS(svg.namespaceURI, "path");
  svg.setAttribute("viewBox", "0 0 64 64"); svg.setAttribute("aria-hidden", "true"); path.setAttribute("d", g.icon); svg.append(path);
  const b = el("button", { type: "button", className: "equip", onclick: () => equip(id) }); b.dataset.gear = id; b.setAttribute("aria-label", "Equip " + g.name);
  return el("div", { className: "gearcard" }, svg, el("div", {}, el("strong", { textContent: g.name }), el("p", { textContent: g.blurb })), b);
}
const project = (p, tag) => el("article", {}, el(tag, { textContent: p.name }), el("p", { className: "meta", textContent: [p.year, ...(p.tags || [])].filter(Boolean).join(", ") }), el("p", { textContent: p.summary }), list(p.points), el("p", { className: "links" }, link(p.demo, "See it live"), link(p.code, "Read the code")));

export function page(c, id, equip) {
  if (id.startsWith("project:")) return [project(c.projects.items[+id.slice(8)], "h2")];
  const s = c[id], head = el("h2", { textContent: s.title });
  if (id === "projects") return [head, ...s.items.map(p => project(p, "h3"))];
  if (id === "experience" || id === "education") return [head, equip && s.intro && el("p", { textContent: s.intro }), ...s.items.map(j => job(j, equip))].filter(Boolean);
  if (id === "skills") return [head, el("ul", { className: "chips" }, s.items.map(t => el("li", { textContent: t })))];
  return [head, ...(s.body || []).map(t => el("p", { textContent: t })), s.links && el("ul", { className: "contact" }, s.links.map(l => el("li", {}, link(l.url, l.label))))].filter(Boolean);
}
export const SECTIONS = ["about", "projects", "experience", "skills", "education", "contact"];

export class UI {
  constructor(content, { go, changed, equip, swap }) {
    this.equip = equip; this.badge = document.getElementById("gear"); this.badge.onclick = e => { swap(); e.currentTarget.blur(); };
    this.c = content; this.changed = changed; this.current = null;
    this.panel = document.getElementById("panel"); this.body = document.getElementById("page"); this.prompt = document.getElementById("prompt"); this.caption = document.getElementById("caption");
    this.nav = {};
    document.getElementById("places").append(...SECTIONS.map(id => this.nav[id] = el("button", { type: "button", textContent: content[id].sign, onclick: () => go(id) })));
    document.getElementById("close").onclick = () => this.close();
  }
  open(id) {
    this.current = id; this.body.replaceChildren(...page(this.c, id, this.equip)); this.wear(this.worn); this.body.scrollTop = 0;
    this.panel.inert = false; this.panel.classList.add("open"); document.body.classList.add("reading"); document.getElementById("close").focus({ preventScroll: true });
    this.nav[id.split(":")[0].replace(/^project$/, "projects")]?.classList.add("seen"); this.changed(true);
  }
  close() {
    if (!this.current) return;
    this.current = null; this.panel.inert = true; this.panel.classList.remove("open"); document.body.classList.remove("reading"); document.getElementById("world").focus({ preventScroll: true }); this.changed(false);
  }
  // Keeps every equip button and the corner badge in step with what is worn.
  wear(id) {
    this.worn = id; this.badge.hidden = !id; if (id) this.badge.lastElementChild.textContent = GEAR[id].name;
    for (const b of this.body.querySelectorAll(".equip")) { const on = b.dataset.gear === id; b.textContent = on ? "Take off" : "Equip"; b.setAttribute("aria-label", (on ? "Take off " : "Equip ") + GEAR[b.dataset.gear].name); b.classList.toggle("on", on); }
  }
  near(place) {
    if (place === this.place) return; this.place = place;
    if (place) this.prompt.lastElementChild.textContent = place.label;
    this.prompt.classList.toggle("on", !!place);
  }
  say(text) { if (text === this.said) return; this.said = text; if (text) this.caption.textContent = text; this.caption.classList.toggle("on", !!text); }
}

// No WebGL, or something failed: show the same content as an ordinary page.
export function plain(c) {
  document.body.className = "plain";
  document.body.replaceChildren(el("main", {}, el("h1", { textContent: c.name }), el("p", { textContent: c.tagline }), SECTIONS.map(id => el("section", {}, page(c, id)))));
}
