// Modă: garderoba (64 de piese) și personajul care le poartă. Totul e desenat pe canvas, din articulațiile corpului.
const INK = "#1d2a44", TAU = Math.PI * 2;
const add = (a, b, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k }), lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const len = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const CATS = [
  { id: "dress", name: "Rochii și costume", ask: "Alege o rochie sau un costum!" }, { id: "top", name: "Tricouri și geci", ask: "Alege un tricou sau o geacă!" },
  { id: "bottom", name: "Pantaloni și fuste", ask: "Alege pantaloni sau o fustă!" }, { id: "shoes", name: "Încălțăminte", ask: "Ce încălțăm?" },
  { id: "hat", name: "Pălării", ask: "Alege ceva pentru cap!" }, { id: "glasses", name: "Ochelari", ask: "Alege ochelarii!" },
  { id: "bag", name: "Genți și accesorii", ask: "Ce iei cu tine?" }, { id: "hair", name: "Coafuri", ask: "Alege coafura!" },
];
// [id, nume, desen, culori, ocazii]
const L = {
  dress: [["d1", "Rochia de prințesă", "gown", ["#ff8cc3", "#ffd0e6", "#ffc93c"], "petrecere"], ["d2", "Rochia cu buline", "aline", ["#e23b3b", "#ffffff", "dots"], ""], ["d5", "Salopeta de blugi", "overall", ["#3f6fb5", "#ffc93c"], "strada"], ["d6", "Costumul de supererou", "hero", ["#2f7cf6", "#e23b3b", "#ffc93c"], ""],
    ["d4", "Rochia cu stele", "gown", ["#3b3fa8", "#7a7ff0", "#ffe99a", "stars"], "petrecere"], ["d3", "Rochia curcubeu", "tier", ["#ff5b5b", "#ff9a3d", "#ffd23c", "#3cc47c", "#3f8bff", "#9b6bff"], ""], ["d7", "Rochia sport", "aline", ["#1f9e8f", "#ffffff", "stripes"], "sport"], ["d8", "Costumul de astronaut", "astro", ["#eef2fb", "#ff8a3d"], ""]],
  top: [["t1", "Tricoul cu stea", "tee", ["#ffc93c", "#ffffff", "star"], ""], ["t2", "Hanoracul mov", "hoodie", ["#8b5cf6", "#d9c8ff"], "strada"], ["t3", "Geaca de blugi", "jacket", ["#5b8fd6", "#ffffff"], "strada"], ["t6", "Pelerina de ploaie", "rain", ["#ffd23c", "#e0a100"], "ploaie"],
    ["t4", "Geaca de rocker", "jacket", ["#2b2f3d", "#e23b3b", "zip"], "strada"], ["t5", "Tricoul în dungi", "tee", ["#ffffff", "#2f7cf6", "stripes"], ""], ["t7", "Geaca de iarnă", "puffer", ["#e23b3b", "#ff8a7a"], "iarna"], ["t8", "Maioul sport", "tank", ["#33c46f", "#ffffff", "num"], "sport"]],
  bottom: [["b1", "Blugii", "pants", ["#3f6fb5", "#ffc93c"], "strada"], ["b2", "Fusta plisată", "skirt", ["#e2589a", "#b83a78"], ""], ["b3", "Pantalonii de trening", "pants", ["#1d2a44", "#ffffff", "side"], "sport"], ["b5", "Fusta tutu", "tutu", ["#c79bff", "#eadcff"], "petrecere"],
    ["b4", "Pantalonii scurți", "shorts", ["#ff8a3d", "#ffffff"], "plaja"], ["b6", "Pantalonii cargo", "pants", ["#7d8a4f", "#5c6737", "cargo"], "strada"], ["b7", "Blugii rupți", "pants", ["#8db4e6", "#ffffff", "torn"], "strada"], ["b8", "Pantalonii de schi", "pants", ["#19a3b8", "#ffffff", "ski"], "iarna"]],
  shoes: [["s1", "Adidașii", "sneaker", ["#ffffff", "#e23b3b"], "sport strada"], ["s2", "Cizmele de ploaie", "boot", ["#e23b3b", "#ffffff"], "ploaie"], ["s4", "Pantofii sclipitori", "flat", ["#ffc93c", "#fff3c4"], "petrecere"], ["s3", "Sandalele", "sandal", ["#b5703c", "#33c46f"], "plaja"],
    ["s5", "Bocancii", "boot", ["#3a3340", "#ffc93c", "short"], "strada"], ["s6", "Ghetele de iarnă", "boot", ["#8a5a3a", "#ffffff", "fur"], "iarna"], ["s7", "Rolele", "roller", ["#ff5fa2", "#3f8bff"], "strada"], ["s8", "Tenișii înalți", "sneaker", ["#2b2f3d", "#ffffff", "high"], "strada"]],
  hat: [["h1", "Șapca", "cap", ["#e23b3b", "#ffffff"], "strada"], ["h2", "Căciula cu moț", "beanie", ["#2f7cf6", "#ffffff"], "iarna"], ["h3", "Pălăria de paie", "straw", ["#f0cf7a", "#e23b3b"], "plaja"], ["h4", "Coroana", "crown", ["#ffc93c", "#e23b3b"], "petrecere"],
    ["h5", "Bereta", "beret", ["#c2305a"], ""], ["h6", "Pălăria elegantă", "fedora", ["#4a3d85", "#ffc93c"], ""], ["h7", "Pălăria de ploaie", "rainhat", ["#ffd23c", "#e0a100"], "ploaie"], ["h8", "Urechile de pisică", "cat", ["#2b2f3d", "#ff8cc3"], ""]],
  glasses: [["g1", "Ochelarii de soare", "sun", ["#1d2a44", "#1d2a44"], "plaja strada"], ["g2", "Ochelarii inimă", "heart", ["#e23b3b", "#ff8ca0"], "petrecere"], ["g3", "Ochelarii rotunzi", "round", ["#1d2a44", "rgba(170,220,255,.45)"], ""], ["g5", "Ochelarii de schi", "goggle", ["#ff8a3d", "#6cc4ff"], "iarna"],
    ["g4", "Ochelarii stea", "star", ["#ffc93c", "#8b5cf6"], "petrecere"], ["g6", "Ochelarii pixeli", "pixel", ["#1d2a44", "#ffffff"], "strada"], ["g7", "Ochelarii colorați", "round", ["#ff5fa2", "rgba(255,201,60,.6)"], ""], ["g8", "Ochelarii de înot", "goggle", ["#2f7cf6", "#a9f0d8"], ""]],
  bag: [["p1", "Rucsacul", "back", ["#1d9a5b", "#ffc93c"], "strada"], ["p2", "Geanta roșie", "hand", ["#e23b3b", "#ffc93c"], ""], ["p3", "Borseta", "cross", ["#2b2f3d", "#33c46f"], "strada"], ["p5", "Umbrela", "umbrella", ["#8b5cf6", "#ffd23c"], "ploaie"],
    ["p4", "Geanta de plajă", "hand", ["#ffe3b0", "#19a3b8", "big"], "plaja"], ["p6", "Poșeta aurie", "hand", ["#ffc93c", "#ffffff", "small"], "petrecere"], ["p7", "Geanta de sport", "cross", ["#2f7cf6", "#ffffff", "big"], "sport"], ["p8", "Skateboardul", "skate", ["#ff8a3d", "#1d2a44"], "strada"]],
  hair: [["r1", "Părul scurt", "short", ["#5a3a22"], ""], ["r2", "Părul lung", "long", ["#3a2a20"], ""], ["r3", "Codițele", "pig", ["#d9902f", "#e23b3b"], ""], ["r4", "Părul creț", "curly", ["#2b2020"], ""],
    ["r5", "Creasta", "mohawk", ["#33c46f"], ""], ["r6", "Cocul", "bun", ["#8a3b1e", "#ffc93c"], ""], ["r7", "Părul roz", "long", ["#ff7ab8"], ""], ["r8", "Părul albastru", "short", ["#2f7cf6"], ""]],
};
export const ITEMS = Object.fromEntries(Object.entries(L).flatMap(([cat, l]) => l.map(([id, name, k, c, tags]) => [id, { id, cat, name, k, c, opt: c.find(x => !/^(#|rgba)/.test(x)), tags: tags ? tags.split(" ") : [] }])));
export const byCat = cat => L[cat].map(x => x[0]);
export const SKINS = ["#ffd9b8", "#f0bd8f", "#c98a5a", "#8a5638"];
export const newLook = () => ({ hair: "r1" });
// rochia înlocuiește tricoul și pantalonii, și invers; încă o alegere a aceleiași piese o scoate
export function wear(look, id) {
  const it = ITEMS[id], l = { ...look };
  if (l[it.cat] === id && it.cat !== "hair") { delete l[it.cat]; return l; }
  if (it.cat === "dress") { delete l.top; delete l.bottom; } if (it.cat === "top" || it.cat === "bottom") delete l.dress;
  l[it.cat] = id; return l;
}
// ---------- Cererile pentru „Stilistul” ----------
export const REQUESTS = [
  { tag: "ploaie", say: "Afară plouă! Găsește 3 lucruri pentru ploaie.", title: "Plouă!", no: "la ploaie" }, { tag: "iarna", say: "Ninge! Găsește 3 lucruri pentru iarnă.", title: "Ninge!", no: "iarna" },
  { tag: "plaja", say: "Mergem la plajă! Găsește 3 lucruri pentru plajă.", title: "La plajă!", no: "la plajă" }, { tag: "petrecere", say: "Mergem la o petrecere! Găsește 3 lucruri de petrecere.", title: "La petrecere!", no: "la petrecere" },
  { tag: "sport", say: "Facem sport! Găsește 3 lucruri pentru sport.", title: "La sport!", no: "la sport" }, { tag: "strada", say: "Ieșim în oraș! Găsește 3 lucruri în stil de stradă.", title: "Stil de stradă!", no: "la stilul de stradă" },
];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
// ce nu are voie să apară ca variantă greșită, fiindcă ar merge și ea
const ALSO = { ploaie: ["iarna"], iarna: ["ploaie"], plaja: ["sport"], petrecere: [], sport: ["plaja", "strada"], strada: ["sport"] };
export function options(tag) {
  const all = Object.values(ITEMS).filter(i => i.cat !== "hair"), good = [], cats = new Set();
  for (const i of shuffle(all.filter(i => i.tags.includes(tag)))) {
    if (good.length === 3 || cats.has(i.cat) || i.cat === "dress" && (cats.has("top") || cats.has("bottom")) || cats.has("dress") && (i.cat === "top" || i.cat === "bottom")) continue;
    good.push(i); cats.add(i.cat);
  }
  const bad = shuffle(all.filter(i => i.tags.length && !i.tags.includes(tag) && !i.tags.some(t => ALSO[tag].includes(t)))).slice(0, 6 - good.length);
  return { good: good.map(i => i.id), all: shuffle([...good, ...bad].map(i => i.id)) };
}

// ---------- Personajul ----------
// J: articulațiile în pixeli (ls, rs, le, re, lw, rw, lh, rh, lk, rk, la, ra), head, tilt, T = lungimea trunchiului
export function standing(x, y, T, t = 0) {
  const p = (a, b) => ({ x: x + a * T, y: y + b * T }), s = Math.sin(t) * .03;
  return { T, head: p(s, -.62), tilt: s, ls: p(-.36, 0), rs: p(.36, 0), le: p(-.62, .5), re: p(.62, .5), lw: p(-.7, 1), rw: p(.7, 1), lh: p(-.2, 1), rh: p(.2, 1), lk: p(-.24, 1.9), rk: p(.24, 1.9), la: p(-.26, 2.75), ra: p(.26, 2.75) };
}
const star = (c, x, y, r, n = 5) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); };
const heart = (c, x, y, r) => { c.beginPath(); c.moveTo(x, y + r * .9); c.bezierCurveTo(x - r * 1.5, y - r * .2, x - r * .8, y - r * 1.1, x, y - r * .4); c.bezierCurveTo(x + r * .8, y - r * 1.1, x + r * 1.5, y - r * .2, x, y + r * .9); c.closePath(); };

export function drawDoll(c, J, look, { skin = SKINS[1], only = null, blink = false } = {}) {
  const T = J.T, o = Math.max(2, T * .035), it = k => look[k] && (!only || only === k) ? ITEMS[look[k]] : null, body = !only;
  const sh = lerp(J.ls, J.rs, .5), hp = lerp(J.lh, J.rh, .5), sw = Math.max(len(J.ls, J.rs), 1), w = Math.max(sw, T * .62), dn = { x: hp.x - sh.x, y: hp.y - sh.y }, ac = { x: (J.rs.x - J.ls.x) / sw, y: (J.rs.y - J.ls.y) / sw };
  if (ac.x < 0) { ac.x *= -1; ac.y *= -1; }
  const P = (u, v) => ({ x: sh.x + dn.x * v + ac.x * u * w / 2, y: sh.y + dn.y * v + ac.y * u * w / 2 });
  const dress = it("dress"), top = it("top"), bottom = it("bottom"), shoes = it("shoes"), hat = it("hat"), glasses = it("glasses"), bag = it("bag"), hair = it("hair");
  const ink = (fill, lw = o) => { if (fill) { c.fillStyle = fill; c.fill(); } c.strokeStyle = INK; c.lineWidth = lw; c.lineJoin = c.lineCap = "round"; c.stroke(); };
  const limb = (pts, lw, col, edge = true) => { const go = (x, s) => { c.beginPath(); pts.forEach(p => c.lineTo(p.x, p.y)); c.lineWidth = x; c.strokeStyle = s; c.lineCap = c.lineJoin = "round"; c.stroke(); }; if (edge) go(lw + o * 2, INK); go(lw, col); };
  const poly = (pts, fill, curve = true) => { c.beginPath(); pts.forEach(([u, v], i) => { const p = P(u, v); if (!i) c.moveTo(p.x, p.y); else if (curve) { const q = P(...pts[i - 1]), m = lerp(q, p, .5); c.quadraticCurveTo(q.x, q.y, m.x, m.y); c.lineTo(p.x, p.y); } else c.lineTo(p.x, p.y); }); c.closePath(); if (fill) ink(fill); };
  const clipped = (draw) => { c.save(); c.clip(); draw(); c.restore(); };
  const lineP = (a, b, col, lw) => { const p = P(...a), q = P(...b); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = "round"; c.stroke(); };
  const dot = (u, v, r, col) => { const p = P(u, v); c.beginPath(); c.arc(p.x, p.y, r * T, 0, TAU); c.fillStyle = col; c.fill(); };
  const redo = pts => poly(pts, null);
  const legs = [[J.lh, J.lk, J.la], [J.rh, J.rk, J.ra]], arms = [[J.ls, J.le, J.lw], [J.rs, J.re, J.rw]].map(([a, b, d]) => { const m = P(0, 0), e = { x: a.x - m.x, y: a.y - m.y }, f = w / sw; return [add(m, e, f * .94), b, d]; });
  const legTo = (l, t) => t <= .5 ? [l[0], lerp(l[0], l[1], t * 2)] : [l[0], l[1], lerp(l[1], l[2], t * 2 - 1)];
  const armTo = (l, t) => t <= .5 ? [l[0], lerp(l[0], l[1], t * 2)] : [l[0], l[1], lerp(l[1], l[2], t * 2 - 1)];
  const swing = Math.sin((J.lk.x + J.rk.x) / T) * .04, HR = T * .44, H = J.head;
  const inHead = f => { c.save(); c.translate(H.x, H.y); c.rotate(J.tilt || 0); f(); c.restore(); };

  // --- în spatele corpului ---
  if (dress?.k === "hero") { c.beginPath(); const a = P(-.95, .02), b = P(.95, .02), d = P(1.9 + swing * 6, 2.3), e = P(-1.9 + swing * 6, 2.3), m = P(swing * 6, 2.15); c.moveTo(a.x, a.y); c.quadraticCurveTo(P(-1.5, 1).x, P(-1.5, 1).y, e.x, e.y); c.quadraticCurveTo(m.x, m.y, d.x, d.y); c.quadraticCurveTo(P(1.5, 1).x, P(1.5, 1).y, b.x, b.y); ink(dress.c[1]); }
  if (bag?.k === "back") { poly([[-1.25, .02], [1.25, .02], [1.35, .9], [-1.35, .9]], bag.c[0], !only); if (only) { poly([[-.85, .45], [.85, .45], [.85, .8], [-.85, .8]], bag.c[1], false); lineP([-.5, .02], [-.3, -.12], INK, o * 2); lineP([.5, .02], [.3, -.12], INK, o * 2); lineP([-.3, -.12], [.3, -.12], INK, o * 2); } }
  if (hair && (hair.k === "long" || hair.k === "pig" || hair.k === "curly")) inHead(() => {
    if (hair.k === "long") { c.beginPath(); c.moveTo(-HR * 1.05, -HR * .2); c.quadraticCurveTo(-HR * 1.35, HR * 1.5, -HR * .95, HR * 1.95); c.quadraticCurveTo(0, HR * 1.6, HR * .95, HR * 1.95); c.quadraticCurveTo(HR * 1.35, HR * 1.5, HR * 1.05, -HR * .2); c.closePath(); ink(hair.c[0]); }
    if (hair.k === "pig") for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * HR * 1.32, HR * .62, HR * .3, HR * .72, s * -.25, 0, TAU); ink(hair.c[0]); c.beginPath(); c.arc(s * HR * 1.12, 0, HR * .16, 0, TAU); ink(hair.c[1]); }
    if (hair.k === "curly") { for (let i = 0; i < 13; i++) { const a = Math.PI * (.85 + i / 12 * 1.3); c.beginPath(); c.arc(Math.cos(a) * HR * 1.05, Math.sin(a) * HR * 1.02, HR * .42, 0, TAU); ink(hair.c[0]); } c.beginPath(); c.arc(0, 0, HR * 1.12, 0, TAU); c.fillStyle = hair.c[0]; c.fill(); }
  });

  // --- picioare, pantaloni, încălțăminte ---
  if (body) legs.forEach(l => limb(l, T * .25, skin));
  if (body && !bottom && !dress) legs.forEach(l => limb(legTo(l, .3), T * .3, "#c3cbdb"));
  const pants = bottom && (bottom.k === "pants" || bottom.k === "shorts") ? { col: bottom.c[0], to: bottom.k === "shorts" ? .4 : .93, w: { cargo: .4, ski: .42 }[bottom.opt] || .35 } : dress && { overall: { col: dress.c[0], to: .9, w: .37 }, hero: { col: dress.c[0], to: .95, w: .29 }, astro: { col: dress.c[0], to: .95, w: .44 } }[dress.k];
  const boots = shoes?.k === "boot";
  const wearPants = () => { if (!pants) return; legs.forEach((l, i) => {
    const q = legTo(l, pants.to); limb(q, T * pants.w, pants.col); const s = i ? 1 : -1, at = (t, d) => { const p = t <= .5 ? lerp(l[0], l[1], t * 2) : lerp(l[1], l[2], t * 2 - 1); return { x: p.x + s * d * T, y: p.y }; };
    const opt = bottom?.opt;
    if (opt === "side") for (const d of [.1, .14]) limb([at(.03, d), at(.5, d), at(.92, d)], T * .018, "#fff", false);
    if (opt === "torn") for (const [t, d] of [[.42, 0], [.56, .03], [.25, -.04]]) { const p = at(t, d); c.beginPath(); c.ellipse(p.x, p.y, T * .1, T * .035, 0, 0, TAU); c.fillStyle = skin; c.fill(); c.strokeStyle = "#fff"; c.lineWidth = o * .7; c.stroke(); }
    if (opt === "cargo") { const p = at(.42, .1); c.beginPath(); c.rect(p.x - T * .1, p.y - T * .1, T * .2, T * .24); ink(bottom.c[1]); }
    if (opt === "ski") { const a = at(.5, -.16), b = at(.5, .16); limb([a, b], T * .07, "#fff", false); }
    if (bottom?.id === "b1") limb([at(.9, -.13), at(.9, .13)], T * .05, "#cfe0f7", false);
    if (bottom?.k === "shorts") limb([at(.36, -.12), at(.36, .12)], T * .05, "#fff", false);
    if (dress?.k === "astro") limb([at(.55, -.2), at(.55, .2)], T * .06, dress.c[1], false);
  }); const hip = [[-1, .78], [1, .78], [1.02, 1.06], [0, 1.16], [-1.02, 1.06]]; poly(hip, pants.col, false); if (bottom) lineP([-.95, .82], [.95, .82], bottom.c[1], T * .05); };
  if (!boots) wearPants();
  const foot = (l, i) => { const a = l[2], s = J.ls.x < J.rs.x === !i ? -1 : 1; return { a, s, k: l[1] }; };
  if (body || shoes) legs.forEach((l, i) => {
    const { a, s, k } = foot(l, i); if (only && only !== "shoes") return;
    const sole = (col, r = 1) => { c.beginPath(); c.ellipse(a.x + s * T * .1, a.y + T * .07, T * .25 * r, T * .115 * r, 0, 0, TAU); ink(col); }, base = (col, h = .025) => { c.beginPath(); c.roundRect(a.x + s * T * .1 - T * .26, a.y + T * .13, T * .52, T * (h + .05), T * .03); ink(col); };
    if (!shoes) { sole("#ffffff", .9); return; }
    const up = lerp(a, k, shoes.opt === "short" ? .22 : shoes.opt === "fur" ? .32 : .45), C = shoes.c;
    if (shoes.k === "boot") { limb([up, a], T * .31, C[0]); sole(C[0], 1.08); base("#2b2f3d"); limb([add(up, { x: -T * .13, y: 0 }), add(up, { x: T * .13, y: 0 })], T * (shoes.opt === "fur" ? .13 : .06), C[1], shoes.opt === "fur"); }
    if (shoes.k === "sneaker") { if (shoes.opt === "high") limb([lerp(a, k, .15), a], T * .28, C[0]); sole(C[0], 1.08); base("#ffffff"); limb([{ x: a.x + s * T * .06, y: a.y }, { x: a.x + s * T * .2, y: a.y + T * .06 }], T * .035, C[1], false); limb([{ x: a.x - s * T * .04, y: a.y + T * .01 }, { x: a.x + s * T * .1, y: a.y + T * .09 }], T * .035, C[1], false); }
    if (shoes.k === "flat") { sole(C[0]); star(c, a.x + s * T * .2, a.y + T * .05, T * .07); c.fillStyle = C[1]; c.fill(); }
    if (shoes.k === "sandal") { sole(skin, .92); base(C[0]); limb([{ x: a.x + s * T * .02, y: a.y + T * .1 }, { x: a.x + s * T * .13, y: a.y }, { x: a.x + s * T * .24, y: a.y + T * .1 }], T * .05, C[1]); }
    if (shoes.k === "roller") { limb([lerp(a, k, .28), a], T * .3, C[0]); sole(C[0], 1.05); base("#ffffff"); for (const d of [-.1, .1, .3]) { c.beginPath(); c.arc(a.x + s * T * d, a.y + T * .25, T * .06, 0, TAU); ink(C[1]); } }
  });
  if (boots) { wearPants(); if (pants && !only) legs.forEach((l, i) => { const { a, s, k } = foot(l, i), up = lerp(a, k, shoes.opt === "short" ? .22 : shoes.opt === "fur" ? .32 : .45); limb([up, a], T * .36, shoes.c[0]); c.beginPath(); c.ellipse(a.x + s * T * .1, a.y + T * .07, T * .27, T * .124, 0, 0, TAU); ink(shoes.c[0]); limb([add(up, { x: -T * .15, y: 0 }), add(up, { x: T * .15, y: 0 })], T * (shoes.opt === "fur" ? .13 : .06), shoes.c[1], shoes.opt === "fur"); }); }

  // --- trunchi și haine de sus ---
  const torso = (v, hem = 1.02, s = 1.1, waist = .86) => [[-s * .62, -.06], [-s, .06], [-waist, .55], [-hem, v], [hem, v], [waist, .55], [s, .06], [s * .62, -.06]];
  if (body) { const n = P(0, -.02); limb([n, H], T * .2, skin); poly(torso(1.02), "#e9edf5"); }
  const skirt = (v0, v1, w0, w1, col, waves = 5) => { c.beginPath(); const a = P(-w0, v0), b = P(w0, v0); c.moveTo(a.x, a.y); const y = P(0, v1), hx = swing * 3; let q = P(-w1 + hx, v1); c.quadraticCurveTo(P(-w1 * .75, (v0 + v1) / 2).x, P(0, (v0 + v1) / 2 - .06).y, q.x, q.y); for (let i = 0; i < waves; i++) { const p = P(-w1 + hx + (i + 1) * 2 * w1 / waves, v1), m = P(-w1 + hx + (i + .5) * 2 * w1 / waves, v1 + .12); c.quadraticCurveTo(m.x, m.y, p.x, p.y); } c.quadraticCurveTo(P(w1 * .75, (v0 + v1) / 2).x, P(0, (v0 + v1) / 2 - .06).y, b.x, b.y); c.closePath(); ink(col); };
  if (bottom?.k === "skirt") { skirt(.8, 1.55, .92, 1.55, bottom.c[0], 7); for (let i = -2; i <= 2; i++) lineP([i * .32, .9], [i * .52 + swing * 3, 1.5], bottom.c[1], o); lineP([-.9, .83], [.9, .83], bottom.c[1], T * .07); }
  if (bottom?.k === "tutu") { skirt(.8, 1.42, .92, 2.1, bottom.c[1], 9); skirt(.8, 1.24, .92, 1.75, bottom.c[0], 8); for (let i = -2; i <= 2; i++) { const p = P(i * .55, 1.12); star(c, p.x, p.y, T * .05); c.fillStyle = "#fff"; c.fill(); } lineP([-.9, .83], [.9, .83], "#fff", T * .06); }
  let sleeve = body && !dress && !top ? { to: .22, col: "#e9edf5", w: .23 } : null;
  const pattern = (g, v1) => { const [a, b] = g.c; if (g.opt === "dots") for (let v = .12; v < v1; v += .22) for (let u = -2.2; u <= 2.2; u += .5) dot(u + (Math.round(v / .22) % 2) * .25, v, .045, b); if (g.opt === "stripes") for (let v = .16; v < v1; v += .2) lineP([-2.4, v], [2.4, v], b, T * .07); if (g.opt === "stars") for (let i = 0; i < 26; i++) { const p = P((i * .618 % 1) * 4 - 2, .2 + (i * .37 % 1) * (v1 - .25)); star(c, p.x, p.y, T * .05); c.fillStyle = g.c[2]; c.fill(); } };
  if (dress) {
    const C = dress.c;
    if (dress.k === "gown") { skirt(.55, 2.55, .82, 2.15, C[0], 7); clipped(() => { pattern(dress, 2.6); if (!dress.opt) for (const [u, v] of [[-1.2, 2.3], [-.4, 2.45], [.5, 2.3], [1.3, 2.45], [-.8, 1.7], [.2, 1.8], [.9, 1.6]]) dot(u, v, .06, C[1]); }); if (!dress.opt) skirt(.55, 1.5, .82, 1.45, C[1], 5); poly(torso(.62, .84), C[0]); lineP([-.84, .58], [.84, .58], C[2], T * .09); for (const s of [-1, 1]) { const p = P(s * 1.05, .06); c.beginPath(); c.arc(p.x, p.y, T * .17, 0, TAU); ink(C[1]); } sleeve = null; }
    if (dress.k === "aline") { const pts = [[-.7, -.06], [-1.1, .06], [-.88, .55], [-1.65 + swing * 3, 1.72], [1.65 + swing * 3, 1.72], [.88, .55], [1.1, .06], [.7, -.06]]; poly(pts, C[0]); redo(pts); clipped(() => pattern(dress, 1.9)); poly(pts); ink(null); sleeve = { to: .24, col: C[0], w: .27 }; if (!dress.opt || dress.opt === "dots") lineP([-.86, .58], [.86, .58], "#1d2a44", T * .07); }
    if (dress.k === "tier") { for (let i = 5; i >= 2; i--) skirt(.5, .82 + (i - 1) * .3, .84, 1.1 + (i - 1) * .24, C[i], 6); skirt(.5, .85, .84, 1.12, C[1], 5); poly(torso(.58, .84), C[0]); sleeve = { to: .2, col: C[0], w: .27 }; }
    if (dress.k === "overall") { poly(torso(1.02), "#ffffff"); for (const v of [.18, .34, .5]) { redo(torso(1.02)); clipped(() => lineP([-1.3, v], [1.3, v], "#e23b3b", T * .06)); } poly([[-.62, .38], [.62, .38], [.98, .8], [1, 1.08], [-1, 1.08], [-.98, .8]], C[0], false); for (const s of [-1, 1]) { lineP([s * .56, .42], [s * .66, -.03], INK, T * .13); lineP([s * .56, .42], [s * .66, -.03], C[0], T * .085); dot(s * .56, .44, .045, C[1]); } poly([[-.32, .55], [.32, .55], [.28, .82], [-.28, .82]], "#5b8fd6", false); sleeve = { to: .25, col: "#ffffff", w: .26 }; }
    if (dress.k === "hero") { poly(torso(1.02), C[0]); lineP([-.96, .9], [.96, .9], C[2], T * .1); const p = P(0, .38); c.beginPath(); c.arc(p.x, p.y, T * .2, 0, TAU); ink(C[2]); star(c, p.x, p.y, T * .15); c.fillStyle = C[1]; c.fill(); sleeve = { to: 1, col: C[0], w: .22 }; }
    if (dress.k === "astro") { poly(torso(1.05, 1.1, 1.25, 1.1), C[0]); poly([[-.5, .4], [.5, .4], [.5, .75], [-.5, .75]], "#cdd6ea", false); dot(-.28, .5, .04, "#e23b3b"); dot(0, .5, .04, "#ffc93c"); dot(.28, .5, .04, "#33c46f"); lineP([-1.05, .92], [1.05, .92], C[1], T * .07); sleeve = { to: .95, col: C[0], w: .34 }; }
  }
  if (top) {
    const C = top.c, k = top.k;
    if (k === "tee" || k === "tank") { const pts = torso(1.0, 1.02, k === "tank" ? .82 : 1.12); poly(pts, C[0]); redo(pts); clipped(() => pattern(top, 1.1)); poly(pts); ink(null); const p = P(0, .42); if (top.opt === "star") { star(c, p.x, p.y, T * .22); ink(C[1]); } if (top.opt === "num") { c.fillStyle = C[1]; c.font = `800 ${T * .42}px "Baloo 2",sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("7", p.x, p.y + T * .03); } sleeve = k === "tank" ? null : { to: .26, col: C[0], w: .28 }; }
    if (k === "hoodie") { poly(torso(1.08, 1.06, 1.16, 1), C[0]); poly([[-.5, .62], [.5, .62], [.72, .92], [-.72, .92]], C[1], false); const p = P(0, .02); c.beginPath(); c.ellipse(p.x, p.y, T * .27, T * .12, 0, 0, TAU); ink(C[1]); for (const s of [-1, 1]) lineP([s * .16, .1], [s * .18, .38], "#fff", T * .035); sleeve = { to: .97, col: C[0], w: .29 }; }
    if (k === "jacket" || k === "puffer") { const f = k === "puffer"; poly(torso(1, 1), f ? C[0] : "#ffffff"); if (!f && !top.opt) dot(0, .45, .12, "#ffc93c"); for (const s of [-1, 1]) { const pts = [[s * .2, -.04], [s * 1.18, .05], [s * (f ? 1.2 : 1.02), .55], [s * (f ? 1.18 : 1.1), 1.04], [s * (f ? .03 : .42), 1.04], [s * (f ? .03 : .34), .4]]; poly(pts, C[0], false); if (f) for (const v of [.28, .52, .76]) lineP([s * .08, v], [s * 1.08, v], C[1], T * .035); else { poly([[s * .2, -.05], [s * .72, .02], [s * .42, .3]], top.opt ? "#474d61" : "#86b2ee", false); lineP([s * .6, .55], [s * .92, .55], top.opt ? "#cfd6e6" : "#ffc93c", T * .035); } } if (f) lineP([0, .02], [0, 1.02], "#fff", T * .03); sleeve = { to: .97, col: C[0], w: f ? .36 : .28 }; }
    if (k === "rain") { poly([[-.75, -.06], [-1.15, .06], [-1.1, .6], [-1.6 + swing * 3, 1.5], [1.6 + swing * 3, 1.5], [1.1, .6], [1.15, .06], [.75, -.06]], C[0]); lineP([0, 0], [0, 1.45], C[1], T * .035); for (const v of [.25, .6, .95]) dot(.14, v, .045, "#1d2a44"); sleeve = { to: .92, col: C[0], w: .34 }; }
  }
  if (bag?.k === "back" && !only) for (const s of [-1, 1]) { lineP([s * .62, -.02], [s * .78, .7], INK, T * .11); lineP([s * .62, -.02], [s * .78, .7], bag.c[0], T * .07); }
  if (bag?.k === "cross") { const big = bag.opt === "big"; const s0 = only ? [.35, .45] : [-.75, -.02]; lineP(s0, [.95, .95], INK, T * .09); lineP(s0, [.95, .95], bag.c[1], T * .05); const p = P(.95, 1.05), a = T * (big ? .52 : .32), h = T * (big ? .32 : .24); c.beginPath(); c.roundRect(p.x - a / 2, p.y - h / 2, a, h, h * .35); ink(bag.c[0]); c.beginPath(); c.moveTo(p.x - a * .35, p.y - h * .12); c.lineTo(p.x + a * .35, p.y - h * .12); c.strokeStyle = bag.c[1]; c.lineWidth = o; c.stroke(); }

  // --- brațe ---
  arms.forEach((l, i) => { if (body) { limb(l, T * .185, skin); const d = lerp(l[1], l[2], 1.12); c.beginPath(); c.arc(d.x, d.y, T * .125, 0, TAU); ink(dress?.k === "astro" ? dress.c[1] : skin); } if (sleeve) { limb(armTo(l, sleeve.to), T * sleeve.w, sleeve.col); if (top?.k === "puffer") for (const t of [.3, .55, .8]) { const p = armTo(l, t).at(-1); c.beginPath(); c.arc(p.x, p.y, T * .03, 0, TAU); c.fillStyle = top.c[1]; c.fill(); } } });
  if (bag && ["hand", "umbrella", "skate"].includes(bag.k)) {
    const l = arms[0], g = lerp(l[1], l[2], 1.14), C = bag.c;
    if (bag.k === "hand") { const k = { big: 1.5, small: .75 }[bag.opt] || 1, a = T * .42 * k, h = T * .32 * k, y = g.y + T * .16; c.beginPath(); c.ellipse(g.x, y, a * .3, T * .17, 0, Math.PI, TAU); c.strokeStyle = INK; c.lineWidth = T * .075; c.stroke(); c.strokeStyle = C[1]; c.lineWidth = T * .035; c.stroke(); c.beginPath(); c.roundRect(g.x - a / 2, y, a, h, T * .06); ink(C[0]); if (bag.opt === "big") for (const d of [.3, .62]) { c.beginPath(); c.moveTo(g.x - a * .46, y + h * d); c.lineTo(g.x + a * .46, y + h * d); c.strokeStyle = C[1]; c.lineWidth = T * .05; c.stroke(); } else { c.beginPath(); c.arc(g.x, y + h * .4, T * .05, 0, TAU); ink(C[1]); } }
    if (bag.k === "umbrella") { const t = { x: g.x, y: g.y - T * 1.05 }; limb([{ x: g.x, y: g.y + T * .15 }, t], T * .035, "#8a5a3a"); c.beginPath(); c.arc(t.x, t.y + T * .1, T * .62, Math.PI, TAU); for (let i = 3; i >= 0; i--) c.quadraticCurveTo(t.x + T * (-.62 + (i + .5) * .31), t.y - T * .04, t.x + T * (-.62 + i * .31), t.y + T * .1); c.closePath(); ink(C[0]); c.beginPath(); c.moveTo(t.x - T * .31, t.y + T * .1); c.quadraticCurveTo(t.x - T * .28, t.y - T * .35, t.x, t.y - T * .52); c.quadraticCurveTo(t.x + T * .28, t.y - T * .35, t.x + T * .31, t.y + T * .1); c.quadraticCurveTo(t.x, t.y - T * .06, t.x - T * .31, t.y + T * .1); c.fillStyle = C[1]; c.fill(); }
    if (bag.k === "skate") { c.save(); c.translate(g.x, g.y + T * .1); c.rotate(1.35); c.beginPath(); c.roundRect(-T * .6, -T * .1, T * 1.2, T * .17, T * .085); ink(C[0]); for (const d of [-.36, .36]) { c.beginPath(); c.arc(d * T, T * .15, T * .085, 0, TAU); ink("#ffffff"); } c.restore(); }
  }

  // --- cap ---
  if (only && !["hat", "glasses", "hair"].includes(only)) return;
  inHead(() => {
    if (body) { for (const s of [-1, 1]) { c.beginPath(); c.arc(s * HR * .98, HR * .08, HR * .17, 0, TAU); ink(skin); } }
    if (body || only === "hair") { c.beginPath(); c.arc(0, 0, HR, 0, TAU); ink(only ? "#f3f5fa" : skin); }
    if (body) { for (const s of [-1, 1]) { c.fillStyle = INK; c.beginPath(); if (blink) c.rect(s * HR * .36 - HR * .12, HR * .06, HR * .24, HR * .05); else c.ellipse(s * HR * .36, HR * .08, HR * .1, HR * .14, 0, 0, TAU); c.fill(); if (!blink) { c.fillStyle = "#fff"; c.beginPath(); c.arc(s * HR * .36 + HR * .03, HR * .03, HR * .04, 0, TAU); c.fill(); } c.fillStyle = "rgba(255,110,110,.35)"; c.beginPath(); c.arc(s * HR * .6, HR * .36, HR * .14, 0, TAU); c.fill(); } c.beginPath(); c.arc(0, HR * .3, HR * .3, .25, Math.PI - .25); c.strokeStyle = INK; c.lineWidth = o; c.lineCap = "round"; c.stroke(); }
    if (hair) { const C = hair.c, capShape = () => { c.beginPath(); c.arc(0, 0, HR * 1.06, Math.PI * .97, Math.PI * 2.03); c.quadraticCurveTo(HR * .7, -HR * .42, HR * .1, -HR * .42); c.quadraticCurveTo(-HR * .5, -HR * .4, -HR * 1.05, HR * .1); c.closePath(); ink(C[0]); };
      if (hair.k === "mohawk") { if (!hat) { c.beginPath(); c.moveTo(-HR * .28, -HR * .85); for (let i = 0; i < 5; i++) { c.lineTo(HR * (-.34 + i * .15), -HR * (1.55 - Math.abs(i - 2) * .1)); c.lineTo(HR * (-.2 + i * .13), -HR * 1.12); } c.lineTo(HR * .3, -HR * .8); c.closePath(); ink(C[0]); } }
      else if (hair.k === "curly") { for (let i = 0; i < 7; i++) { const a = Math.PI * (1.08 + i / 6 * .84); c.beginPath(); c.arc(Math.cos(a) * HR * .88, Math.sin(a) * HR * .86, HR * .27, 0, TAU); c.fillStyle = C[0]; c.fill(); } }
      else { capShape(); if (hair.k === "bun" && !hat) { c.beginPath(); c.arc(0, -HR * 1.28, HR * .42, 0, TAU); ink(C[0]); c.beginPath(); c.ellipse(0, -HR * .98, HR * .3, HR * .09, 0, 0, TAU); ink(C[1]); } if (hair.k === "short" && !hat) { c.beginPath(); c.moveTo(-HR * .3, -HR * .98); c.quadraticCurveTo(-HR * .1, -HR * 1.4, HR * .25, -HR * 1.3); c.quadraticCurveTo(HR * .1, -HR * 1.12, HR * .3, -HR * .98); c.closePath(); ink(C[0]); } } }
    if (glasses) { const C = glasses.c, y = HR * .08, X = HR * .4, g = glasses.k;
      if (g === "goggle") { c.beginPath(); c.moveTo(-HR * 1.02, y); c.lineTo(HR * 1.02, y); c.strokeStyle = INK; c.lineWidth = HR * .24; c.stroke(); c.strokeStyle = C[0]; c.lineWidth = HR * .16; c.stroke(); c.beginPath(); c.roundRect(-HR * .82, y - HR * .32, HR * 1.64, HR * .62, HR * .28); ink(C[0]); c.beginPath(); c.roundRect(-HR * .68, y - HR * .2, HR * 1.36, HR * .38, HR * .18); ink(C[1]); }
      else if (g === "pixel") { c.fillStyle = C[0]; const q = HR * .16; c.fillRect(-HR * .95, y - q * 1.5, HR * 1.9, q); for (const s of [-1, 1]) { c.fillRect(s * X - q * 2, y - q * .6, q * 4, q); c.fillRect(s * X - q * 1.2, y + q * .3, q * 2.4, q); c.fillStyle = C[1]; c.fillRect(s * X - q * 1.4, y - q * .6, q * .8, q * .8); c.fillStyle = C[0]; } }
      else { c.beginPath(); c.moveTo(-HR, y - HR * .06); c.lineTo(HR, y - HR * .06); c.strokeStyle = C[0]; c.lineWidth = HR * .09; c.stroke(); for (const s of [-1, 1]) { if (g === "heart") heart(c, s * X, y, HR * .32); else if (g === "star") star(c, s * X, y, HR * .44); else if (g === "sun") { c.beginPath(); c.roundRect(s * X - HR * .32, y - HR * .22, HR * .64, HR * .46, HR * .16); } else { c.beginPath(); c.arc(s * X, y, HR * .32, 0, TAU); } c.fillStyle = C[1]; c.fill(); c.strokeStyle = C[0]; c.lineWidth = HR * .1; c.lineJoin = "round"; c.stroke(); if (g !== "round") { c.beginPath(); c.moveTo(s * X - HR * .14, y + HR * .02); c.lineTo(s * X, y - HR * .12); c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = HR * .06; c.stroke(); } } } }
    if (hat) { const C = hat.c, h = hat.k, dome = (k = 1.08, top = 1) => { c.beginPath(); c.moveTo(-HR * k, -HR * .36); c.bezierCurveTo(-HR * k, -HR * 1.55 * top, HR * k, -HR * 1.55 * top, HR * k, -HR * .36); c.closePath(); }, brim = (r, y, t, col) => { c.beginPath(); c.ellipse(0, y, r, t, 0, 0, TAU); ink(col); };
      if (h === "cap") { dome(); ink(C[0]); c.beginPath(); c.ellipse(HR * .62, -HR * .38, HR * .95, HR * .17, .05, 0, TAU); ink(C[0]); star(c, -HR * .1, -HR * .82, HR * .22); c.fillStyle = C[1]; c.fill(); }
      if (h === "beanie") { dome(1.12, 1.1); ink(C[0]); c.beginPath(); c.roundRect(-HR * 1.15, -HR * .6, HR * 2.3, HR * .36, HR * .15); ink(C[1]); c.beginPath(); c.arc(0, -HR * 1.36, HR * .28, 0, TAU); ink(C[1]); }
      if (h === "straw") { brim(HR * 1.85, -HR * .42, HR * .34, C[0]); dome(.92, 1); ink(C[0]); c.beginPath(); c.roundRect(-HR * .92, -HR * .66, HR * 1.84, HR * .2, HR * .05); ink(C[1]); }
      if (h === "crown") { c.beginPath(); c.moveTo(-HR * .82, -HR * .55); c.lineTo(-HR * .98, -HR * 1.42); c.lineTo(-HR * .48, -HR * 1.05); c.lineTo(0, -HR * 1.62); c.lineTo(HR * .48, -HR * 1.05); c.lineTo(HR * .98, -HR * 1.42); c.lineTo(HR * .82, -HR * .55); c.quadraticCurveTo(0, -HR * .75, -HR * .82, -HR * .55); ink(C[0]); for (const [x, y] of [[-.42, -.8], [0, -.86], [.42, -.8]]) { c.beginPath(); c.arc(HR * x, HR * y, HR * .1, 0, TAU); ink(C[1], o * .6); } }
      if (h === "beret") { c.beginPath(); c.ellipse(-HR * .2, -HR * .82, HR * 1.18, HR * .5, -.14, 0, TAU); ink(C[0]); c.beginPath(); c.moveTo(-HR * .2, -HR * 1.3); c.lineTo(-HR * .14, -HR * 1.52); c.strokeStyle = INK; c.lineWidth = o * 1.6; c.stroke(); }
      if (h === "fedora") { brim(HR * 1.5, -HR * .42, HR * .24, C[0]); c.beginPath(); c.moveTo(-HR * .88, -HR * .45); c.lineTo(-HR * .7, -HR * 1.35); c.quadraticCurveTo(0, -HR * 1.05, HR * .7, -HR * 1.35); c.lineTo(HR * .88, -HR * .45); c.closePath(); ink(C[0]); c.beginPath(); c.roundRect(-HR * .86, -HR * .72, HR * 1.72, HR * .22, HR * .04); ink(C[1]); }
      if (h === "rainhat") { dome(1.05, 1.02); ink(C[0]); c.beginPath(); c.moveTo(-HR * 1.05, -HR * .5); c.quadraticCurveTo(-HR * 1.75, -HR * .2, -HR * 1.6, HR * .02); c.quadraticCurveTo(0, -HR * .62, HR * 1.6, HR * .02); c.quadraticCurveTo(HR * 1.75, -HR * .2, HR * 1.05, -HR * .5); c.quadraticCurveTo(0, -HR * .85, -HR * 1.05, -HR * .5); ink(C[0]); }
      if (h === "cat") { c.beginPath(); c.arc(0, 0, HR * 1.1, Math.PI * 1.12, Math.PI * 1.88); c.strokeStyle = C[0]; c.lineWidth = HR * .14; c.stroke(); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * HR * .28, -HR * 1.04); c.lineTo(s * HR * .78, -HR * 1.68); c.lineTo(s * HR * .98, -HR * .62); c.closePath(); ink(C[0]); c.beginPath(); c.moveTo(s * HR * .5, -HR * 1.02); c.lineTo(s * HR * .74, -HR * 1.36); c.lineTo(s * HR * .84, -HR * .8); c.closePath(); c.fillStyle = C[1]; c.fill(); } } }
  });
}

// ---------- Pictograma unei piese: doar haina, decupată și centrată ----------
const icons = {};
export function icon(id, make) {
  if (icons[id]) return icons[id];
  const it = ITEMS[id], T = 100, a = make(520, 620), c = a.getContext("2d", { willReadFrequently: true }), J = standing(260, 190, T); if (it.cat === "bag" && it.k !== "back" && it.k !== "cross") J.le = { x: 215, y: 250 }, J.lw = { x: 200, y: 300 };
  if (it.cat === "shoes") { J.la.x = 240; J.ra.x = 280; J.lk.x = 242; J.rk.x = 278; }
  drawDoll(c, J, { [it.cat]: id }, { only: it.cat });
  const d = c.getImageData(0, 0, 520, 620).data; let x0 = 520, x1 = 0, y0 = 620, y1 = 0;
  for (let y = 0; y < 620; y += 2) for (let x = 0; x < 520; x += 2) if (d[(y * 520 + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = x1 - x0 + 8, h = y1 - y0 + 8, s = Math.max(w, h), out = make(200, 200); out.getContext("2d").drawImage(a, x0 - 4, y0 - 4, w, h, 100 - w / s * 100, 100 - h / s * 100, w / s * 200, h / s * 200);
  return icons[id] = out;
}
