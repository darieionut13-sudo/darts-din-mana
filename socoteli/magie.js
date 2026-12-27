// Magie: cele 10 semne din degete (recunoaștere + desen) și cele 10 magii (indicii + imagini). Fără DOM.
// Punctele mâinii sunt cele din MediaPipe: 0 încheietura, 1–4 degetul mare, 5–8 arătătorul, 9–12 mijlociul, 13–16 inelarul, 17–20 degetul mic.

const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// ---------- Recunoașterea ----------
// p = puncte în pixeli, w = puncte 3D în metri (pentru degete îndreptate spre cameră). ease 0..1 = cât de îngăduitori suntem.
function readHand({ p, w }, ease) {
  const q = w || p, ext = b => d3(q[b + 3], q[b]) / (d3(q[b], q[b + 1]) + d3(q[b + 1], q[b + 2]) + d3(q[b + 2], q[b + 3]) || 1);
  const e = [5, 9, 13, 17].map(ext), S = Math.max(d2(p[0], p[9]), d2(p[5], p[17]) * 1.3, 1);
  const up = e.map(x => x > .84 - .1 * ease), down = e.map(x => x < .72 + .1 * ease);
  const thumbUp = p[4].y < Math.min(...[5, 6, 9, 10, 13, 17].map(i => p[i].y)) - .22 * S && d2(p[4], p[5]) > .45 * S;
  return { p, S, up, down, thumbUp, spread: (d2(p[8], p[12]) + d2(p[12], p[16]) + d2(p[16], p[20])) / (3 * S), pinch: d2(p[4], p[8]) / S, center: mid(p[0], p[9]) };
}
const is = (h, ...want) => want.every((v, i) => v ? h.up[i] : h.down[i]);
const ONE = {
  victorie: h => is(h, 1, 1, 0, 0),
  pumn: h => is(h, 0, 0, 0, 0) && !h.thumbUp,
  palma: (h, z) => is(h, 1, 1, 1, 1) && h.spread > .27 - .1 * z,
  bagheta: h => is(h, 1, 0, 0, 0),
  inel: (h, z) => h.pinch < .38 + .15 * z && [1, 2, 3].filter(i => h.up[i]).length >= 2 && d2(h.p[8], h.p[5]) > .3 * h.S,
  deget: h => is(h, 0, 0, 0, 0) && h.thumbUp,
  coarne: h => is(h, 1, 0, 0, 1),
};
const TWO = {
  aripi: (a, b, S, z) => [a, b].every(h => is(h, 1, 1, 1, 1)) && d2(a.center, b.center) < (3 + z) * S,
  acoperis: (a, b, S, z) => { const g = tips(a, b); return g.i < (.6 + .3 * z) * S && g.t < (.75 + .35 * z) * S && g.im.y < g.tm.y - .5 * S && !curved(a) && !curved(b); },
  inima: (a, b, S, z) => { const g = tips(a, b); return g.i < (.7 + .3 * z) * S && g.t < (.8 + .35 * z) * S && g.im.y < g.tm.y - .25 * S && (curved(a) || curved(b)); },
};
const tips = (a, b) => ({ i: d2(a.p[8], b.p[8]), t: d2(a.p[4], b.p[4]), im: mid(a.p[8], b.p[8]), tm: mid(a.p[4], b.p[4]) });
const curved = h => h.p[8].y > Math.min(h.p[6].y, h.p[7].y) + .04 * h.S;          // la inimă, vârful arătătorului coboară; la acoperiș e cel mai sus
// întoarce mâinile care fac semnul sau null
export function matches(sign, hands, ease = 0) {
  const H = hands.map(h => readHand(h, ease));
  if (ONE[sign]) { const h = H.find(h => ONE[sign](h, ease)); return h ? [h] : null; }
  return H.length === 2 && TWO[sign](H[0], H[1], (H[0].S + H[1].S) / 2, ease) ? H : null;
}
export const needsTwo = s => !!TWO[s];

// ---------- Desenul semnului (mână stilizată din aceleași 21 de puncte) ----------
const FAN = [[-.28, -.95, .85, -11], [-.05, -1, .95, -3], [.16, -.95, .87, 6], [.36, -.85, .7, 17]];
function template(up, thumb, spread = 1) {
  const p = [[0, 0], [-.26, -.2], [-.48, -.44]];
  p.push(...({ out: [[-.76, -.66], [-1, -.84]], in: [[-.32, -.66], [-.02, -.62]], up: [[-.86, -.5], [-1.2, -.52]], ring: [[-.72, -.68], [-.8, -.92]] })[thumb]);
  FAN.forEach(([x, y, L, a], i) => {
    const t = a * spread * Math.PI / 180, s = Math.sin(t), c = -Math.cos(t);
    if (thumb === "ring" && !i) p.push([x, y], [-.5, -1.36], [-.76, -1.22], [-.83, -.96]);
    else for (const k of up[i] ? [0, .5, .77, 1] : [0, .36, .2, .06]) p.push([x + s * L * k, y + c * L * k + (up[i] ? 0 : .02)]);
  });
  return p;
}
const turn = (p, deg, dx = 0, dy = 0, flip = 1) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return p.map(([x, y]) => [flip * (x * c - y * s) + dx, x * s + y * c + dy]); };
const HEART = [[1.45, .75], [1.2, .62], [.85, .5], [.42, .48], [.05, .62], [1.05, -.3], [.72, -.82], [.36, -.78], [.05, -.42], [1.2, -.32], [.92, -.98], [.6, -1.02], [.36, -.86], [1.36, -.28], [1.16, -.94], [.88, -1.1], [.66, -1.02], [1.5, -.16], [1.38, -.72], [1.18, -.94], [1, -.98]];
const ROOF = [[1.25, .75], [1, .62], [.68, .5], [.34, .42], [.04, .4], [.78, 0], [.47, -.48], [.25, -.82], [.03, -1.15], [.98, -.06], [.72, -.55], [.52, -.86], [.36, -1.12], [1.14, -.02], [.95, -.42], [.8, -.68], [.68, -.88], [1.26, .1], [1.15, -.2], [1.05, -.4], [.96, -.56]];
const mirror = p => p.map(([x, y]) => [-x, y]);
export const SIGNS = {
  victorie: [template([1, 1, 0, 0], "in", 1.7)], pumn: [template([0, 0, 0, 0], "in")], palma: [template([1, 1, 1, 1], "out", 1.5)], bagheta: [template([1, 0, 0, 0], "in")],
  inel: [template([1, 1, 1, 1], "ring", 1.2)], deget: [turn(template([0, 0, 0, 0], "up"), 90)], coarne: [template([1, 0, 0, 1], "in", 1.3)],
  aripi: [turn(template([1, 1, 1, 1], "out", 1.2), 14, .98), turn(template([1, 1, 1, 1], "out", 1.2), 14, -.98, 0, -1)],
  inima: [HEART, mirror(HEART)], acoperis: [ROOF, mirror(ROOF)],
};
const n1 = v => v.toFixed(2);
export function signSVG(sign) {
  const hands = SIGNS[sign], all = hands.flat(), xs = all.map(p => p[0]), ys = all.map(p => p[1]), m = .3, x0 = Math.min(...xs) - m, y0 = Math.min(...ys) - m, w = Math.max(...xs) + m - x0, h = Math.max(...ys) + m - y0;
  const one = p => {
    const P = i => `${n1(p[i][0])} ${n1(p[i][1])}`, ln = (ids, sw, c) => `<path d="M${ids.map(P).join("L")}" stroke="${c}" stroke-width="${sw}"/>`, part = (ids, sw) => ln(ids, sw + .09, "#1d2a44") + ln(ids, sw, "#ffc56b");
    const L = (i, j) => Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]), fingers = [17, 13, 9, 5].map(b => L(b, b + 3) > .35 * (L(b, b + 1) + L(b + 1, b + 2) + L(b + 2, b + 3)) ? part([b, b + 1, b + 2, b + 3], .24) : part([b, b + 1], .27));
    const palm = `<path d="M${[0, 1, 5, 9, 13, 17].map(P).join("L")}Z" stroke-width=".33" stroke="#1d2a44" fill="#1d2a44"/>`, skin = `<path d="M${[0, 1, 5, 9, 13, 17].map(P).join("L")}Z" stroke-width=".24" stroke="#ffc56b" fill="#ffc56b"/>`;
    return palm + fingers.join("") + skin + part([1, 2, 3, 4], .26);
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n1(x0)} ${n1(y0)} ${n1(w)} ${n1(h)}" width="${Math.round(w * 100)}" height="${Math.round(h * 100)}"><g fill="none" stroke-linecap="round" stroke-linejoin="round">${hands.map(one).join("")}</g></svg>`;
}

// ---------- Imaginile magiilor (200 × 200) ----------
const K = `stroke="#1d2a44" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const svg = s => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400">${s}</svg>`;
const eyes = (x1, x2, y, r = 5) => `<circle cx="${x1}" cy="${y}" r="${r}" fill="#1d2a44"/><circle cx="${x2}" cy="${y}" r="${r}" fill="#1d2a44"/>`;
const HAT = `<path d="M52 118h96l-8 68H60z" fill="#3a2f6b" ${K}/><path d="M55 138h90l-2 16H57z" fill="#e23b3b"/><ellipse cx="100" cy="118" rx="68" ry="13" fill="#4a3d85" ${K}/><ellipse cx="100" cy="117" rx="45" ry="7" fill="#1d1638"/>`;
const wing = c => `<path d="M100 96C60 20 8 40 22 88C28 108 60 110 100 100Z" fill="${c[0]}" ${K}/><path d="M100 104C60 106 30 122 44 154C58 178 92 150 100 112Z" fill="${c[1]}" ${K}/><circle cx="50" cy="76" r="11" fill="${c[2]}"/><circle cx="64" cy="138" r="8" fill="${c[2]}"/>`;
const petals = (c, n = 8) => Array.from({ length: n }, (_, i) => `<ellipse cx="100" cy="42" rx="16" ry="26" fill="${c}" ${K} transform="rotate(${i * 360 / n} 100 74)"/>`).join("");
const snail = (a, b, c) => `<path d="M24 168C20 140 34 128 44 110L36 84M44 110L56 84M44 108C62 106 60 150 92 150H168C186 150 188 168 176 168Z" fill="#f2c79a" ${K}/><circle cx="35" cy="82" r="6" fill="#1d2a44"/><circle cx="57" cy="82" r="6" fill="#1d2a44"/><circle cx="120" cy="104" r="52" fill="${a}" ${K}/><circle cx="120" cy="104" r="35" fill="${b}" ${K}/><circle cx="120" cy="104" r="17" fill="${c}" ${K}/><path d="M34 140q8 8 16 0" fill="none" ${K}/>`;
const balloon = c => `<path d="M100 150q14 20 0 44" fill="none" ${K}/><path d="M100 16C52 16 40 62 50 92C60 122 84 138 100 146C116 138 140 122 150 92C160 62 148 16 100 16Z" fill="${c}" ${K}/><path d="M92 146h16l5 12H87z" fill="${c}" ${K}/><path d="M72 44q8-14 22-14" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`;
export const ART = {
  joben: svg(HAT),
  iepure: svg(`<path d="M78 74C58 40 62 4 76 4S96 40 94 70M122 74C142 40 138 4 124 4S104 40 106 70" fill="#fff" ${K}/><path d="M78 60C70 40 72 18 77 18S86 40 86 60M122 60C130 40 128 18 123 18S114 40 114 60" fill="#ffb3c7"/><circle cx="100" cy="94" r="38" fill="#fff" ${K}/>${eyes(86, 114, 88, 6)}<path d="M94 100h12l-6 7z" fill="#ff7d9c" ${K}/><path d="M100 107q-8 10-15 3M100 107q8 10 15 3" fill="none" ${K}/>`),
  moneda: svg(`<circle cx="100" cy="104" r="66" fill="#e0a100" ${K}/><circle cx="100" cy="100" r="66" fill="#ffc93c" ${K}/><circle cx="100" cy="100" r="50" fill="none" stroke="#e0a100" stroke-width="5"/><path d="M100 60l12 26 28 3-21 19 6 28-25-14-25 14 6-28-21-19 28-3z" fill="#fff3c4" stroke="#e0a100" stroke-width="4" stroke-linejoin="round"/>`),
  balon1: svg(balloon("#e23b3b")), balon2: svg(`<defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1">${["#ff5b5b", "#ff9a3d", "#ffd23c", "#3cc47c", "#3f8bff", "#9b6bff"].map((c, i) => `<stop offset="${i * 20}%" stop-color="${c}"/>`).join("")}</linearGradient></defs>${balloon("url(#g)")}`),
  omida: svg(`${[164, 136, 108, 80].map((x, i) => `<circle cx="${x}" cy="${136 - (i % 2) * 12}" r="24" fill="${i % 2 ? "#8bd450" : "#5fb83a"}" ${K}/>`).join("")}<path d="M42 84L32 60M62 82L68 58" fill="none" ${K}/><circle cx="32" cy="58" r="5" fill="#e23b3b"/><circle cx="68" cy="56" r="5" fill="#e23b3b"/><circle cx="52" cy="112" r="32" fill="#8bd450" ${K}/>${eyes(42, 64, 106)}<path d="M42 122q11 10 22 0" fill="none" ${K}/>`),
  fluture: svg(`${wing(["#ff8a3d", "#ffc93c", "#fff"])}<g transform="translate(200 0) scale(-1 1)">${wing(["#ff8a3d", "#ffc93c", "#fff"])}</g><path d="M96 78L82 50M104 78L118 50" fill="none" ${K}/><rect x="91" y="76" width="18" height="74" rx="9" fill="#5b3a8c" ${K}/>`),
  boboc: svg(`<path d="M100 190C98 150 104 120 118 98" fill="none" stroke="#7f8f5a" stroke-width="9" stroke-linecap="round"/><path d="M100 160Q70 160 62 178Q88 186 100 168Z" fill="#9aa86f" ${K}/><path d="M112 98C120 70 150 74 158 100C162 124 150 134 142 132C128 128 112 116 112 98Z" fill="#a99a8c" ${K}/><path d="M124 92q8 18 20 36M140 88q8 16 10 30" fill="none" ${K}/>`),
  floare: svg(`<path d="M100 192V96" stroke="#1d9a5b" stroke-width="10" stroke-linecap="round"/><path d="M100 164Q62 158 54 128Q92 126 100 156ZM100 172Q138 166 146 138Q108 136 100 164Z" fill="#33c46f" ${K}/>${petals("#ff5fa2")}<circle cx="100" cy="74" r="21" fill="#ffc93c" ${K}/>${eyes(93, 107, 71, 3)}<path d="M93 80q7 6 14 0" fill="none" stroke="#1d2a44" stroke-width="3" stroke-linecap="round"/>`),
  deal: svg(`<path d="M10 176Q100 130 190 176V192H10Z" fill="#5fb83a" ${K}/>`),
  casa: svg(`<path d="M10 176Q100 146 190 176V192H10Z" fill="#5fb83a" ${K}/><rect x="52" y="92" width="96" height="82" fill="#fff1d0" ${K}/><path d="M132 40h18v36h-18z" fill="#b5553c" ${K}/><path d="M36 96L100 34L164 96Z" fill="#e23b3b" ${K}/><path d="M86 174v-40a14 14 0 0 1 28 0v40z" fill="#8a5a22" ${K}/><rect x="62" y="108" width="18" height="18" fill="#8fd3ff" ${K}/><rect x="120" y="108" width="18" height="18" fill="#8fd3ff" ${K}/>`),
  soare: svg(`${Array.from({ length: 12 }, (_, i) => `<path d="M100 14v22" stroke="#ff9a1f" stroke-width="10" stroke-linecap="round" transform="rotate(${i * 30} 100 100)"/>`).join("")}<circle cx="100" cy="100" r="52" fill="#ffc93c" ${K}/>${eyes(84, 116, 94, 6)}<path d="M82 112q18 18 36 0" fill="none" ${K}/>`),
  luna: svg(`<path d="M128 26A78 78 0 1 0 172 132A64 64 0 1 1 128 26Z" fill="#ffe99a" ${K}/><path d="M66 116q8 6 14 0" fill="none" ${K}/><path d="M68 138q10 10 20 4" fill="none" ${K}/>`),
  broasca: svg(`<ellipse cx="52" cy="160" rx="28" ry="16" fill="#33a65a" ${K}/><ellipse cx="148" cy="160" rx="28" ry="16" fill="#33a65a" ${K}/><ellipse cx="100" cy="124" rx="60" ry="50" fill="#4cc870" ${K}/><circle cx="68" cy="72" r="22" fill="#4cc870" ${K}/><circle cx="132" cy="72" r="22" fill="#4cc870" ${K}/><circle cx="68" cy="70" r="13" fill="#fff"/><circle cx="132" cy="70" r="13" fill="#fff"/>${eyes(70, 130, 71, 6)}<path d="M68 122q32 28 64 0" fill="none" ${K}/>`),
  print: svg(`<path d="M44 192C44 142 70 128 100 128S156 142 156 192Z" fill="#7a4fe0" ${K}/><path d="M84 132L100 156L116 132" fill="#fff" ${K}/><circle cx="100" cy="88" r="42" fill="#f3c08f" ${K}/><path d="M58 84C56 50 80 46 100 46S144 50 142 84C130 74 122 64 118 62C104 74 76 76 58 84Z" fill="#6b4226" ${K}/><path d="M66 50L60 12L82 30L100 6L118 30L140 12L134 50Z" fill="#ffc93c" ${K}/><circle cx="100" cy="36" r="6" fill="#e23b3b"/>${eyes(86, 114, 90)}<path d="M86 106q14 12 28 0" fill="none" ${K}/>`),
  racheta: svg(`<path d="M78 150L100 196L122 150Z" fill="#ff9a1f" ${K}/><path d="M90 150L100 176L110 150Z" fill="#ffe26b"/><path d="M66 102L34 142L68 144ZM134 102L166 142L132 144Z" fill="#e23b3b" ${K}/><path d="M100 6C134 36 142 96 132 152H68C58 96 66 36 100 6Z" fill="#f4f7ff" ${K}/><path d="M100 6C116 20 126 38 131 58H69C74 38 84 20 100 6Z" fill="#e23b3b" ${K}/><circle cx="100" cy="88" r="17" fill="#6cc4ff" ${K}/>`),
  melc1: svg(snail("#b08a62", "#c9a57c", "#b08a62")), melc2: svg(snail("#ff5b8a", "#ffd23c", "#3f8bff")),
};

// ---------- Cele 10 magii ----------
// kind: apare / dispare / culoare / transforma; clue = ghicitoarea, how = semnul spus pe înțeles
export const SPELLS = [
  { id: "iepure", sign: "victorie", kind: "apare", name: "Iepurașul din joben", from: "joben", to: "iepure", want: "Să scoatem ceva din joben!", clue: "Are urechi lungi și iubește morcovii. Fă-i urechile din degete!", how: "Ridică două degete, ca două urechi.", done: "A apărut un iepuraș!" },
  { id: "moneda", sign: "pumn", kind: "dispare", name: "Moneda care dispare", from: "moneda", want: "Să facem moneda să dispară!", clue: "Mâna devine tare ca o piatră și toate degetele se ascund.", how: "Strânge pumnul.", done: "Moneda a dispărut!" },
  { id: "balon", sign: "palma", kind: "culoare", name: "Balonul curcubeu", from: "balon1", to: "balon2", want: "Să schimbăm culoarea balonului!", clue: "Strălucește pe cer și are cinci colțuri. Fă o stea din mâna ta!", how: "Deschide palma și răsfiră toate degetele.", done: "Balonul are toate culorile!" },
  { id: "noapte", sign: "bagheta", kind: "culoare", name: "Ziua devine noapte", from: "soare", to: "luna", want: "Să colorăm cerul în noapte!", clue: "Orice magician are una: e subțire, dreaptă și arată spre cer.", how: "Ridică doar degetul arătător, ca pe o baghetă.", done: "S-a făcut noapte!" },
  { id: "racheta", sign: "deget", kind: "dispare", name: "Racheta zboară", from: "racheta", want: "Să trimitem racheta departe, în spațiu!", clue: "Așa arăți când ceva e super! Un singur deget stă în picioare.", how: "Strânge pumnul și ridică degetul mare.", done: "Racheta a zburat în spațiu!" },
  { id: "broasca", sign: "inel", kind: "transforma", name: "Broasca fermecată", from: "broasca", to: "print", want: "Să transformăm broasca!", clue: "E rotund, strălucește și prinții îl poartă pe deget.", how: "Fă un inel: unește degetul mare cu arătătorul.", done: "Broasca s-a transformat în prinț!" },
  { id: "melc", sign: "coarne", kind: "culoare", name: "Melcul colorat", from: "melc1", to: "melc2", want: "Să colorăm casa melcului!", clue: "Melc, melc, codobelc, scoate coarne! Fă-i cornițele!", how: "Ridică arătătorul și degetul mic. Celelalte stau strânse.", done: "Melcul are o casă colorată!" },
  { id: "omida", sign: "aripi", kind: "transforma", name: "Omida și fluturele", from: "omida", to: "fluture", want: "Să transformăm omida!", clue: "Zboară din floare în floare și are două aripi. Fă-i aripile cu amândouă mâinile!", how: "Ține palmele deschise, una lângă alta.", done: "Omida s-a transformat în fluture!" },
  { id: "casa", sign: "acoperis", kind: "apare", name: "Căsuța din deal", from: "deal", to: "casa", want: "Să facem să apară ceva pe deal!", clue: "Are vârf și te apără de ploaie. Fă un acoperiș cu amândouă mâinile!", how: "Unește vârfurile arătătoarelor sus și degetele mari jos.", done: "A apărut o căsuță!" },
  { id: "floare", sign: "inima", kind: "transforma", name: "Floarea ofilită", from: "boboc", to: "floare", want: "Să trezim floarea!", clue: "Bate în pieptul tău și înseamnă iubire. Fă una cu amândouă mâinile!", how: "Fă o inimă: degetele mari jos, arătătoarele îndoite sus.", done: "Floarea a înflorit!" },
];
