// Logica de învățare: ce calcule exersăm, ce știe copilul și cum explicăm. Fără DOM, ca să poată fi testată separat.

export const KNOWN = 2;            // de la acest nivel („cutie”) un calcul e considerat știut
export const FAST_MS = 4000;       // sub atât, un calcul știut e considerat rapid
export const MUL_STAGES = [[2, 5, 10], [3, 4], [6, 7, 8, 9]];
export const ADD_STAGES = ["10", "20", "100"];

const rand = n => Math.floor(Math.random() * n);
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// 7+5 și 5+7 sunt același calcul pentru statistici
export const keyOf = (op, a, b) => op === "-" ? `${a}-${b}` : `${Math.min(a, b)}${op}${Math.max(a, b)}`;
export const parseKey = k => { const m = /^(\d+)([+x-])(\d+)$/.exec(k); return m && { op: m[2], a: +m[1], b: +m[3] }; };
export const result = f => f.op === "+" ? f.a + f.b : f.op === "-" ? f.a - f.b : f.a * f.b;
export const known = s => !!s && s.box >= KNOWN;
export const fast = s => known(s) && s.ms > 0 && s.ms <= FAST_MS;

// ---------- Ce calcule intră în joc ----------
function addFacts(stage) {
  const out = [];
  if (stage === "10") for (const a of range(1, 9)) for (const b of range(a, 9)) { if (a + b <= 10) out.push({ op: "+", a, b }); }
  if (stage === "20") for (const a of range(1, 10)) for (const b of range(a, 10)) { if (a + b > 10) out.push({ op: "+", a, b }); }
  return out;
}
function addFacts100(stats) {
  const out = new Map(), put = (a, b) => out.set(keyOf("+", a, b), { op: "+", a: Math.min(a, b), b: Math.max(a, b) });
  for (let i = 0; i < 6; i++) { const a = 1 + rand(9); put(a * 10, (1 + rand(10 - a)) * 10); }                          // 40 + 30
  for (let i = 0; i < 10; i++) { const a = 11 + rand(80); put(a, 2 + rand(8)); }                                        // 27 + 5
  for (let i = 0; i < 8; i++) { const a = 11 + rand(50); put(a, 11 + rand(Math.max(1, 89 - a))); }                      // 34 + 25
  for (const [k, s] of Object.entries(stats)) { const f = parseKey(k); if (f && f.op === "+" && f.a + f.b > 20 && !known(s)) out.set(k, f); }
  return [...out.values()].filter(f => f.a + f.b <= 100);
}
// Scăderi: până la 10, apoi trecerea peste 10 (13 − 5), apoi până la 100
function subFacts(stage) {
  const out = [];
  if (stage === "10") for (const a of range(2, 10)) for (const b of range(1, a - 1)) out.push({ op: "-", a, b });
  if (stage === "20") for (const a of range(11, 20)) for (const b of range(2, 10)) { if (a - b <= 10) out.push({ op: "-", a, b }); }
  return out;
}
function subFacts100(stats) {
  const out = new Map(), put = (a, b) => out.set(keyOf("-", a, b), { op: "-", a, b });
  for (let i = 0; i < 6; i++) { const a = 3 + rand(8); put(a * 10, (1 + rand(a - 1)) * 10); }                          // 70 - 30
  for (let i = 0; i < 10; i++) put(21 + rand(79), 2 + rand(8));                                                        // 32 - 5
  for (let i = 0; i < 8; i++) { const a = 30 + rand(70); put(a, 11 + rand(a - 19)); }                                  // 54 - 23
  for (const [k, s] of Object.entries(stats)) { const f = parseKey(k); if (f && f.op === "-" && f.a > 20 && !known(s)) out.set(k, f); }
  return [...out.values()];
}
export function mulFacts(tables) {
  const m = new Map();
  for (const t of tables) for (const b of range(1, 10)) m.set(keyOf("x", t, b), { op: "x", a: Math.min(t, b), b: Math.max(t, b) });
  return [...m.values()];
}
const share = (facts, stats) => facts.length ? facts.filter(f => known(stats[keyOf(f.op, f.a, f.b)])).length / facts.length : 0;

// Nivelul automat: trecem mai departe când 80% din calculele nivelului sunt știute
export function addStage(p) {
  if (p.addLevel !== "auto") return p.addLevel;
  return share(addFacts("10"), p.stats) < .8 ? "10" : share(addFacts("20"), p.stats) < .8 ? "20" : "100";
}
export function subStage(p) {
  if (p.subLevel !== "auto") return p.subLevel;
  return share(subFacts("10"), p.stats) < .8 ? "10" : share(subFacts("20"), p.stats) < .8 ? "20" : "100";
}
export function mulTables(p) {
  if (p.tables.length) return { now: [...p.tables], old: [] };
  const old = [];
  for (const st of MUL_STAGES) { if (st === MUL_STAGES.at(-1) || share(mulFacts(st), p.stats) < .8) return { now: st, old }; old.push(...st); }
}
// Lista de calcule cu importanța fiecăruia; cele din nivelurile trecute rămân în joc, dar mai rar
export function pool(op, p) {
  if (op === "+") {
    const s = addStage(p), auto = p.addLevel === "auto", W = (l, w) => l.map(f => ({ ...f, w }));
    if (s === "10") return W(addFacts("10"), 1);
    if (s === "20") return [...W(addFacts("20"), 1), ...(auto ? W(addFacts("10"), .3) : [])];
    return [...W(addFacts100(p.stats), 1), ...(auto ? W(addFacts("20"), .3) : [])];
  }
  if (op === "-") {
    const s = subStage(p), auto = p.subLevel === "auto", W = (l, w) => l.map(f => ({ ...f, w }));
    if (s === "10") return W(subFacts("10"), 1);
    if (s === "20") return [...W(subFacts("20"), 1), ...(auto ? W(subFacts("10"), .3) : [])];
    return [...W(subFacts100(p.stats), 1), ...(auto ? W(subFacts("20"), .3) : [])];
  }
  const { now, old } = mulTables(p), m = new Map();
  for (const f of mulFacts(old)) m.set(keyOf("x", f.a, f.b), { ...f, w: .35 });
  for (const f of mulFacts(now)) m.set(keyOf("x", f.a, f.b), { ...f, w: 1 });
  for (const f of m.values()) if (f.a === 1) f.w *= .3;       // 1 × n e ușor, apare rar
  return [...m.values()];
}

// ---------- Alegerea următorului calcul: greșitele și lentele revin mai des ----------
export function weight(s, learning) {
  if (!s || !s.n) return learning > 6 ? .6 : 3;               // nu îngrămădim prea multe calcule noi deodată
  const w = [8, 5, 2, 1, .6, .4][s.box];
  return known(s) && s.ms > 1.6 * FAST_MS ? w * 2 : w;
}
export function pick(facts, stats, recent = []) {
  const k = f => keyOf(f.op, f.a, f.b);
  let list = facts.filter(f => !recent.includes(k(f)));
  if (!list.length) list = facts;
  const learning = facts.filter(f => { const s = stats[k(f)]; return s && s.n && !known(s); }).length;
  const ws = list.map(f => (f.w ?? 1) * weight(stats[k(f)], learning));
  let r = Math.random() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) { r -= ws[i]; if (r <= 0) return list[i]; }
  return list.at(-1);
}
export function record(stats, key, ok, ms = 0) {
  const s = stats[key] || (stats[key] = { n: 0, ok: 0, box: 0, ms: 0 });
  s.n++;
  if (!ok) { s.box = Math.max(0, s.box - 2); return s; }
  s.ok++;
  s.box = s.n === 1 && ms > 0 && ms < FAST_MS ? KNOWN : Math.min(5, s.box + 1);     // din prima și repede: îl știa deja
  if (ms > 0) s.ms = Math.round(s.ms ? s.ms * .6 + ms * .4 : ms);
  return s;
}

// ---------- Răspunsuri greșite, dar credibile ----------
export function choices(f, n) {
  const r = result(f), c = f.op === "+"
    ? [r - 1, r + 1, r - 2, r + 2, ...(r > 12 ? [r - 10] : []), ...(r > 9 && r <= 90 ? [r + 10] : [])]
    : f.op === "-" ? [r - 1, r + 1, r - 2, r + 2, r + 3, f.a + f.b, ...(r > 12 ? [r - 10] : []), ...(f.a > 20 && r < 90 ? [r + 10] : [])]
    : [f.a * (f.b + 1), f.a * (f.b - 1), (f.a + 1) * f.b, (f.a - 1) * f.b, f.a + f.b, r + 1, r + 2, r - 1];
  const wrong = [...new Set(c)].filter(x => x > 0 && x !== r);
  return shuffle([r, ...shuffle(wrong).slice(0, n - 1)]);
}

// ---------- Tabla pentru „Perechi”: exact o pereche corectă ----------
export function pairBoard(sum, n = 6) {
  const u = sum === 100 ? 10 : 1, T = sum / u, half = T / 2;
  const a = 1 + rand(T - 1), used = new Set([a, T - a]), nums = [a, T - a];
  for (const x of shuffle(range(1, T - 1))) {
    if (nums.length >= n) break;
    if (used.has(x) || used.has(T - x) || x === half && a === half) continue;
    used.add(x); nums.push(x);
  }
  const [x, y, ...rest] = nums, L = [x], R = [y];                 // câte un număr din pereche pe fiecare parte
  rest.forEach((v, i) => (i % 2 ? L : R).push(v));
  const sides = Math.random() < .5 ? [L, R] : [R, L];
  return { a: a * u, b: (T - a) * u, left: shuffle(sides[0]).map(v => v * u), right: shuffle(sides[1]).map(v => v * u) };
}

// ---------- Explicații: strategia pe care o arată Bobo după o greșeală ----------
export function explain(f) {
  const r = result(f);
  if (f.op === "+") {
    const big = Math.max(f.a, f.b), small = Math.min(f.a, f.b);
    if (big % 10 === 0 || big + small <= 10) return `${big} + ${small} = ${r}`;
    if (small >= 10) {
      const t1 = big - big % 10, t2 = small - small % 10, u = big % 10 + small % 10;
      return small % 10 ? `${t1} + ${t2} = ${t1 + t2}, ${big % 10} + ${small % 10} = ${u}, împreună ${r}` : `${t1} + ${t2} = ${t1 + t2}, apoi + ${big % 10} = ${r}`;
    }
    const need = 10 - big % 10;
    if (small > need) return `${big} + ${need} = ${big + need}, apoi + ${small - need} = ${r}`;
    return `${big} + ${small} = ${r}`;
  }
  if (f.op === "-") {
    const { a, b } = f, steps = []; let x = a, u = b % 10;
    if (a <= 10 || a - b === 0) return `${a} − ${b} = ${r}`;
    if (a % 10 === 0 && b < 10 && b > 5) return `${a} − 10 = ${a - 10}, apoi + ${10 - b} = ${r}`;
    if (b >= 10) steps.push(b - u);
    if (u) { const over = (a % 10); if (over && u > over) steps.push(over, u - over); else steps.push(u); }
    return steps.map((d, i) => { const y = x - d, t = i ? `apoi − ${d} = ${y}` : `${x} − ${d} = ${y}`; x = y; return t; }).join(", ");
  }
  const { a, b } = f;
  if (a === 1 || b === 1 || a === 10 || b === 10) return `${a} × ${b} = ${r}`;
  if (a <= 5) return `${a} ori ${b}: ${Array(a).fill(b).join(" + ")} = ${r}`;
  if (b <= 5) return `${a} × ${b} e la fel ca ${b} × ${a}: ${Array(b).fill(a).join(" + ")} = ${r}`;
  if (a === 9) return `10 × ${b} = ${10 * b}, minus ${b} = ${r}`;
  if (b === 9) return `${a} × 10 = ${10 * a}, minus ${a} = ${r}`;
  return `5 × ${b} = ${5 * b}, ${a - 5} × ${b} = ${(a - 5) * b}, împreună ${r}`;
}

// ---------- Cei mici (4–5 ani): numerele 1–3, apoi 1–5, apoi 1–10 ----------
export function micMax(p) {
  if (p.micLevel !== "auto") return +p.micLevel;
  const all = n => range(1, n).every(i => known(p.mic[i]));
  return !all(3) ? 3 : !all(5) ? 5 : 10;
}
export function micPick(p, from, to, last) {
  const ns = range(from, to).filter(n => n !== last || from === to), ws = ns.map(n => weight(p.mic[n], 0));
  let r = Math.random() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ns.length; i++) { r -= ws[i]; if (r <= 0) return ns[i]; }
  return ns.at(-1);
}
export const near = (n, max, k) => shuffle([n, ...shuffle(range(1, max).filter(x => x !== n)).sort((a, b) => Math.abs(a - n) - Math.abs(b - n)).slice(0, k + 1).sort(() => Math.random() - .5).slice(0, k - 1)]);
export function micPair(max) {
  const gap = max <= 3 ? 2 : max <= 5 ? 2 : 3, top = Math.max(4, Math.min(max, 9)), a = 1 + rand(top - gap), b = Math.min(top, a + gap + rand(2));
  return shuffle([a, b]);
}
// Șiruri care se repetă: AB, apoi AAB și ABC; întoarce indicii elementelor, ultimul e răspunsul
export function pattern(hard) {
  const u = hard ? [[0, 1], [0, 0, 1], [0, 1, 2]][rand(3)] : [0, 1], n = u.length === 2 ? 5 + rand(2) : 6 + rand(2);
  return Array.from({ length: n }, (_, i) => u[i % u.length]);
}
