// Modă: catalogul hainelor și regulile de îmbrăcat. Personajul 3D care le poartă e în moda3d.js.
export const CATS = [
  { id: "dress", name: "Rochii și costume", ask: "Alege o rochie sau un costum!", askM: "Alege un costum sau o salopetă!" }, { id: "top", name: "Tricouri și geci", ask: "Alege un tricou sau o geacă!" },
  { id: "bottom", name: "Pantaloni și fuste", ask: "Alege pantaloni sau o fustă!", askM: "Alege pantalonii!" }, { id: "shoes", name: "Încălțăminte", ask: "Ce încălțăm?" },
  { id: "hat", name: "Pălării", ask: "Alege ceva pentru cap!" }, { id: "glasses", name: "Ochelari", ask: "Alege ochelarii!" },
  { id: "bag", name: "Genți și accesorii", ask: "Ce iei cu tine?" }, { id: "hair", name: "Coafuri", ask: "Alege coafura!" },
];
// [id, nume, ocazii]; modelul 3D e în 3d/<id>.bin, iar pictograma în 3d/i/<id>.webp
const L = {
  dress: [["d1", "Rochia de gală cu stele", "petrecere"], ["d2", "Rochia cu buline", ""], ["d5", "Salopeta de blugi", "strada"], ["d8", "Costumul elegant", "petrecere"], ["d3", "Rochia cu volane", ""], ["d4", "Rochia sclipitoare", "petrecere"], ["d6", "Kimonoul", ""], ["d7", "Rochia de vară", "plaja"]],
  top: [["t1", "Tricoul cu stea", ""], ["t2", "Hanoracul mov", "strada"], ["t3", "Cămașa de blugi", "strada"], ["t6", "Pelerina de ploaie", "ploaie"], ["t4", "Sacoul de piele", "strada"], ["t5", "Bluza marinar", ""], ["t7", "Geaca de iarnă", "iarna"], ["t8", "Tricoul sport", "sport"], ["t9", "Geaca verde", "strada"]],
  bottom: [["b1", "Blugii", "strada"], ["b2", "Fusta în carouri", ""], ["b3", "Colanții sport", "sport"], ["b5", "Fusta tutu", "petrecere"], ["b4", "Pantalonii scurți", "plaja"], ["b6", "Pantalonii kaki", "strada"], ["b7", "Blugii gri", "strada"], ["b8", "Pantalonii de schi", "iarna"]],
  shoes: [["s1", "Adidașii albi", "sport strada"], ["s2", "Cizmele de ploaie", "ploaie"], ["s4", "Pantofii sclipitori", "petrecere"], ["s7", "Tenișii albaștri", "sport strada"], ["s5", "Bocancii", "strada"], ["s6", "Cizmele de iarnă", "iarna"], ["s8", "Pantofii maro", ""], ["s9", "Pantofii negri", "petrecere"], ["s3", "Pantofii de drumeție", ""]],
  hat: [["h1", "Șapca", "strada"], ["h2", "Căciula cu moț", "iarna"], ["h3", "Pălăria de paie", "plaja"], ["h4", "Coroana", "petrecere"], ["h5", "Bereta", ""], ["h6", "Pălăria elegantă", ""], ["h7", "Pălăria de ploaie", "ploaie"], ["h8", "Căștile", "strada"]],
  glasses: [["g1", "Ochelarii de soare", "plaja strada"], ["g2", "Ochelarii inimă", "petrecere"], ["g3", "Ochelarii rotunzi", ""], ["g5", "Ochelarii de schi", "iarna"], ["g4", "Ochelarii stea", "petrecere"], ["g6", "Ochelarii albi", "strada"], ["g7", "Ochelarii portocalii", ""], ["g8", "Ochelarii de înot", ""]],
  bag: [["p1", "Rucsacul", "strada"], ["p2", "Geanta roșie", ""], ["p3", "Borseta", "strada"], ["p5", "Umbrela", "ploaie"], ["p4", "Geanta de plajă", "plaja"], ["p6", "Poșeta aurie", "petrecere"], ["p7", "Geanta de sport", "sport"], ["p8", "Skateboardul", "strada"]],
  hair: [["r1", "Părul ciufulit", ""], ["r2", "Părul lung", ""], ["r3", "Codițele împletite", ""], ["r4", "Părul creț", ""], ["r5", "Părul verde", ""], ["r6", "Cocul", ""], ["r7", "Părul roz", ""], ["r8", "Părul albastru", ""], ["r9", "Coada", ""], ["r0", "Părul negru", ""], ["ra", "Părul scurt", ""], ["rb", "Bretonul", ""]],
};
export const ITEMS = Object.fromEntries(Object.entries(L).flatMap(([cat, l]) => l.map(([id, name, tags]) => [id, { id, cat, name, tags: tags ? tags.split(" ") : [] }])));
// Personajul: „f” fată, „m” băiat. Hainele care se găsesc numai la unul dintre ei; restul sunt pentru amândoi.
export const WHO = { f: { name: "Fată", say: "Ai ales fata!" }, m: { name: "Băiat", say: "Ai ales băiatul!" } };
const ONLY = { f: "d1 d2 d3 d4 d6 d7 b2 b5 s4 p2 p6 g2 r2 r3 r6 r7 r9".split(" "), m: ["ra", "rb"] };
export const fits = (id, who) => !(ONLY[who === "m" ? "f" : "m"].includes(id));
export const byCat = (cat, who) => L[cat].map(x => x[0]).filter(id => fits(id, who));
const START = { f: "r2", m: "r1" }, SHOW = { f: { hair: "r2", dress: "d2", shoes: "s1" }, m: { hair: "r1", top: "t1", bottom: "b1", shoes: "s7" } };
// schimbă personajul; fiecare își păstrează hainele
export function become(k, who) {
  k.looks ||= {}; if (k.who === who) return; const old = k.look || {};
  if (k.who) k.looks[k.who] = old; else if (Object.keys(old).length > 1) k.looks[who] ||= Object.fromEntries(Object.entries(old).filter(([, id]) => fits(id, who)));
  k.who = who; k.look = { hair: START[who], ...k.looks[who] };
}
// cum apare pe cartonașul de alegere
export const preview = (k, who) => { const l = k.who === who ? k.look : k.looks?.[who]; return l && Object.keys(l).length > 2 ? l : SHOW[who]; };
export const SKINS = ["#eec3a6", "#d9a47c", "#a06c4c", "#6b4530"];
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
export function options(tag, who) {
  const all = Object.values(ITEMS).filter(i => i.cat !== "hair" && fits(i.id, who)), good = [], cats = new Set();
  for (const i of shuffle(all.filter(i => i.tags.includes(tag)))) {
    if (good.length === 3 || cats.has(i.cat) || i.cat === "dress" && (cats.has("top") || cats.has("bottom")) || cats.has("dress") && (i.cat === "top" || i.cat === "bottom")) continue;
    good.push(i); cats.add(i.cat);
  }
  const bad = shuffle(all.filter(i => i.tags.length && !i.tags.includes(tag) && !i.tags.some(t => ALSO[tag].includes(t)))).slice(0, 6 - good.length);
  return { good: good.map(i => i.id), all: shuffle([...good, ...bad].map(i => i.id)) };
}

// proporțiile personajului 3D, în lungimi de trunchi (umeri–șolduri)
export const PROP = { sh: .409, hip: .226, arm: .545, palm: .17, thigh: .885, shin: .955, feet: 2.97, top: .8, m: .443 };
// J: articulațiile în pixeli (ls, rs, le, re, lw, rw, lh, rh, lk, rk, la, ra), head, tilt, yaw, T = lungimea trunchiului
export function standing(x, y, T, t = 0) {
  const p = (a, b) => ({ x: x + a * T, y: y + b * T }), s = Math.sin(t) * .02;
  return { T, head: p(s, -.45), tilt: s, yaw: 0, ls: p(-.409, 0), rs: p(.409, 0), le: p(-.56, .52), re: p(.56, .52), lw: p(-.62, 1.04), rw: p(.62, 1.04), lh: p(-.226, 1), rh: p(.226, 1), lk: p(-.27, 1.88), rk: p(.27, 1.88), la: p(-.3, 2.83), ra: p(.3, 2.83) };
}
const icons = {};
export function icon(id) { if (!icons[id]) { icons[id] = new Image(); icons[id].src = new URL(`3d/i/${id}.webp`, import.meta.url).href; } return icons[id]; }
