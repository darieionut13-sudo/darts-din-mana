import * as M from "./calcule.js?v=7";
import * as G from "./magie.js?v=7";
import * as D from "./moda.js?v=10";
import * as E from "./eroi.js?v=9";
const MP = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const POSE_MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const HAND_MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const DEMO = new URLSearchParams(location.search).has("demo");      // pentru teste: corpul vine din window.__lm, fără cameră
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const any = a => a[(Math.random() * a.length) | 0];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: Math.min(a.v, b.v) });

// ---------- Memorie locală ----------
const newKid = name => ({ name, stats: {}, addLevel: "auto", tables: [], stars: 0, log: [], best: {}, mic: {}, micLevel: "auto", subLevel: "auto", group: "mici", magii: [], look: { hair: "r1" }, skin: 1, album: [] });
let db = { kids: [newKid("Copilul 1")], cur: 0, voice: true, lines: true, hold: 1, holdV: 2, opts: 3, len: 1 };
try { const v = JSON.parse(localStorage.getItem("bobo-socoteli")); if (v && v.kids?.length) db = { ...db, ...v, kids: v.kids.map(k => ({ ...newKid(""), ...k, look: Object.fromEntries(Object.entries(k.look || { hair: "r1" }).filter(([, id]) => D.ITEMS[id])) })), hold: v.holdV === 2 ? v.hold : (v.hold || .5) * 2, holdV: 2 }; } catch {}
db.cur = clamp(db.cur | 0, 0, db.kids.length - 1);
const save = () => { try { localStorage.setItem("bobo-socoteli", JSON.stringify(db)); } catch {} };
const kid = () => db.kids[db.cur];

// ---------- Voce și sunete ----------
let roVoice = null;
const pickVoice = () => { try { roVoice = speechSynthesis.getVoices().find(v => /^ro/i.test(v.lang)) || null; } catch {} };
try { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; } catch {}
const spoken = t => t.replace(/×/g, " ori ").replace(/\+/g, " plus ").replace(/−/g, " minus ").replace(/=/g, " egal ").replace(/\?/g, m => m);
function speak(t) {
  if (!db.voice) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(spoken(t)); u.lang = "ro-RO"; if (roVoice) u.voice = roVoice; u.pitch = 1.15; speechSynthesis.speak(u); } catch {}
}
const hush = () => { try { speechSynthesis.cancel(); } catch {} };
let audio = null;
function tone(freqs, dur = .14, type = "triangle", gap = .8, vol = .2) {
  try {
    audio = audio || new AudioContext();
    freqs.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * dur * gap;
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur + .05);
    });
  } catch {}
}
const SFX = {
  pop: () => tone([1200, 1800], .05, "square", .7), good: () => tone([660, 990], .12), bad: () => tone([260, 200], .16),
  drum: () => { tone([120, 80], .16, "sine", .5, .3); tone([700], .03, "square"); }, jump: () => tone([400, 650, 950], .06, "sine", .6),
  cut: () => tone([1400, 700], .05, "sawtooth", .6), tick: () => tone([520], .1),
  fanfare: () => { tone([523, 659, 784], .16); setTimeout(() => tone([1046, 1046, 1318], .22, "square", .9, .12), 420); },
};
// ritm simplu pentru „Toba tablei”
const beat = { id: 0, t0: 0, spb: .72, start() { this.stop(); this.t0 = performance.now(); let i = 0; this.id = setInterval(() => { i++ % 2 ? tone([1900], .03, "square", 1, .03) : tone([95, 60], .12, "sine", .5, .22); }, this.spb * 500); }, stop() { clearInterval(this.id); this.id = 0; },
  phase() { return ((performance.now() - this.t0) / (this.spb * 1000)) % 1; } };

// ---------- Desene ----------
const boboSVG = () => `<ellipse cx="80" cy="150" rx="46" ry="7" fill="#1d2a44" opacity=".12"/>
  <circle cx="80" cy="86" r="58" fill="#ff8a3d"/><path d="M30 64a58 58 0 0 1 100 0" fill="none" stroke="#2f7cf6" stroke-width="13" stroke-linecap="round"/>
  <circle cx="60" cy="84" r="10" fill="#fff"/><circle cx="100" cy="84" r="10" fill="#fff"/><circle cx="62" cy="86" r="5" fill="#1d2a44"/><circle cx="102" cy="86" r="5" fill="#1d2a44"/>
  <circle cx="46" cy="104" r="7" fill="#ffb07a"/><circle cx="114" cy="104" r="7" fill="#ffb07a"/><path d="M64 106q16 14 32 0" fill="none" stroke="#1d2a44" stroke-width="5" stroke-linecap="round"/>
  <path d="M24 92q-16-14-8-32M136 92q16-14 8-32" fill="none" stroke="#ff8a3d" stroke-width="12" stroke-linecap="round"/>`;
const IMG = "../miscare/img/", SPR = {};
const BAL = ["red", "blue", "green", "purple", "orange", "yellow"];
[...BAL.map(b => "balloon_" + b), "apple", "drum", "soccer", "tennis", "basketball", "bell", "gem", "snowball", "log"].forEach(n => { const im = new Image(); im.onload = () => { SPR[n] = im; }; im.src = IMG + n + ".png"; });
function spr(ctx, n, x, y, w, rot = 0, col = "#ff5b5b") {
  const im = SPR[n]; ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  if (im) { const h = w * im.height / im.width; ctx.drawImage(im, -w / 2, -h / 2, w, h); }
  else { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, w / 2, 0, 7); ctx.fill(); }
  ctx.restore();
}
function num(ctx, t, x, y, size, fill = "#fff", line = "#1d2a44") {
  ctx.save(); ctx.font = `800 ${size}px "Baloo 2",sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  if (line) { ctx.strokeStyle = line; ctx.lineWidth = Math.max(5, size * .2); ctx.strokeText(t, x, y + size * .06); }
  ctx.fillStyle = fill; ctx.fillText(t, x, y + size * .06); ctx.restore();
}
function ring(ctx, x, y, r, k) { if (k <= 0) return; ctx.save(); ctx.lineCap = "round"; ctx.strokeStyle = "rgba(29,42,68,.55)"; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + k * 6.283); ctx.stroke(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 8; ctx.stroke(); ctx.restore(); }
function pad(ctx, x, y, r, fill, line = "#fff") { ctx.save(); ctx.shadowColor = "rgba(29,42,68,.35)"; ctx.shadowBlur = 12; ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = line; ctx.lineWidth = Math.max(3, r * .09); ctx.stroke(); ctx.restore(); }

// Confetti și stele 2D
let bits = [];
const COLS = ["#ff5b5b", "#ffc93c", "#20b26b", "#2f7cf6", "#8b5cf6", "#ff8a3d"];
const burst = (x, y, n = 22) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(120, 480); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, s: rnd(6, 13), r: rnd(0, 6), l: rnd(.6, 1.2), c: any(COLS) }); } };
const rain = () => { for (let i = 0; i < 170; i++) bits.push({ x: rnd(0, W), y: rnd(-H * .7, 0), vx: rnd(-40, 40), vy: rnd(60, 200), s: rnd(7, 14), r: rnd(0, 6), l: rnd(3, 5), c: any(COLS) }); };
function drawBits(dt) {
  bits = bits.filter(b => (b.l -= dt) > 0);
  for (const b of bits) { b.vy += 420 * dt; b.vy = Math.min(b.vy, 420); b.x += b.vx * dt; b.y += b.vy * dt; b.r += 5 * dt; ctx.save(); ctx.globalAlpha = Math.min(1, b.l * 2); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.fillStyle = b.c; ctx.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * .66); ctx.restore(); }
}

// Explicația cu obiecte: rame de zece la adunări, rânduri la înmulțiri
function explainSVG(f) {
  const r = M.result(f), A = "#2f7cf6", B = "#ff8a3d"; let o = "", w, h;
  if (f.op === "x") {
    const s = 24; w = f.b * s + 78; h = f.a * s + 8;
    for (let i = 0; i < f.a; i++) { for (let j = 0; j < f.b; j++) o += `<circle cx="${16 + j * s}" cy="${16 + i * s}" r="9" fill="${i % 2 ? B : A}"/>`; o += `<text x="${w - 8}" y="${23 + i * s}" text-anchor="end" font-size="20" font-weight="700" fill="#1d2a44">${(i + 1) * f.b}</text>`; }
  } else if (f.op === "-" && f.a <= 20) {
    const s = 34; w = f.a > 10 ? 5 * s * 2 + 34 : 5 * s + 8; h = 2 * s + 8;
    for (let i = 0; i < (f.a > 10 ? 20 : 10); i++) {
      const x = 4 + (i % 5) * s + (i > 9 ? 5 * s + 22 : 0) + s / 2, y = 4 + (Math.floor(i / 5) % 2) * s + s / 2;
      o += `<rect x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" fill="none" stroke="#c9d6ea" stroke-width="2"/>` + (i < r ? `<circle cx="${x}" cy="${y}" r="12" fill="${A}"/>` : i < f.a ? `<circle cx="${x}" cy="${y}" r="12" fill="#ffd9bf"/><path d="M${x - 8} ${y - 8}l16 16M${x + 8} ${y - 8}l-16 16" stroke="#c93838" stroke-width="4" stroke-linecap="round"/>` : "");
    }
  } else if (f.op === "+" && r <= 20) {
    const big = Math.max(f.a, f.b), s = 34; w = r > 10 ? 5 * s * 2 + 34 : 5 * s + 8; h = 2 * s + 8;
    for (let i = 0; i < (r > 10 ? 20 : 10); i++) { const x = 4 + (i % 5) * s + (i > 9 ? 5 * s + 22 : 0), y = 4 + (Math.floor(i / 5) % 2) * s; o += `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="none" stroke="#c9d6ea" stroke-width="2"/>` + (i < r ? `<circle cx="${x + s / 2}" cy="${y + s / 2}" r="12" fill="${i < big ? A : B}"/>` : ""); }
  } else {
    let x = 6; h = 124; const put = (n, c) => { for (let i = 0; i < Math.floor(n / 10); i++, x += 16) o += `<rect x="${x}" y="4" width="12" height="116" rx="3" fill="${c}"/>` + Array.from({ length: 9 }, (_, j) => `<path d="M${x} ${15.6 + j * 11.6}h12" stroke="#fff" stroke-width="1.5"/>`).join(""); for (let i = 0; i < n % 10; i++) o += `<rect x="${x + (i > 4 ? 15 : 0)}" y="${108 - (i % 5) * 15}" width="12" height="12" rx="3" fill="${c}"/>`; x += n % 10 > 5 ? 32 : n % 10 ? 17 : 0; x += 18; };
    if (f.op === "-") { put(r, A); o += `<g opacity=".4">`; put(f.b, B); o += "</g>"; } else { put(Math.max(f.a, f.b), A); put(Math.min(f.a, f.b), B); } w = x;
  }
  return `<svg viewBox="0 0 ${w} ${h}" width="${Math.min(w * 1.5, 520)}" aria-hidden="true" font-family="'Baloo 2',sans-serif">${o}</svg>`;
}

// ---------- Corpul și mâinile ----------
const P = { nose: 0, ls: 11, rs: 12, lw: 15, rw: 16, li: 19, ri: 20, lh: 23, rh: 24 };
const VIS = .5;
function makeBody(lm) {
  const b = {};
  for (const [k, i] of Object.entries(P)) b[k] = { x: lm[i].x * VW, y: lm[i].y * VH, v: lm[i].visibility ?? 1 };
  b.sh = mid(b.ls, b.rs); b.hp = mid(b.lh, b.rh);
  b.sw = Math.max(dist(b.ls, b.rs), 1);
  b.T = clamp(dist(b.sh, b.hp), b.sw, b.sw * 1.8);                // unitatea de măsură: lungimea trunchiului
  b.hands = [["lw", "li"], ["rw", "ri"]].map(([w, i]) => { const m = mid(b[w], b[i]); return { ...m, v: b[w].v }; });
  return b;
}

// ---------- Unde stau răspunsurile (în unități de trunchi, față de umeri) ----------
const SPOTS = {
  2: [[-1.1, -.6], [1.1, -.6]],
  3: [[-.95, -.95], [.95, -.95], [1.38, .12]],
  4: [[-.95, -.95], [.95, -.95], [-1.38, .12], [1.38, .12]],
  pairs4: [[-1.35, .1], [-1, -.8], [1.35, .1], [1, -.8]],
  pairs6: [[-1.3, .4], [-1.4, -.35], [-.9, -1.05], [1.3, .4], [1.4, -.35], [.9, -1.05]],
  drums: [[-1.05, .3], [1.05, .3]],
};
function place(st, b, spots, base = .32) {
  const a = st.anchor || (st.anchor = { x: b.sh.x, y: b.sh.y, T: b.T });
  const off = dist(a, b.sh) / b.T + Math.abs(a.T - b.T) / b.T;
  if (off > .45) st.follow = true; if (off < .1) st.follow = false;     // țintele stau pe loc și se mută doar când copilul s-a mutat
  if (st.follow) { const k = Math.min(1, ctl.dt * 5); a.x += (b.sh.x - a.x) * k; a.y += (b.sh.y - a.y) * k; a.T += (b.T - a.T) * k; }
  const T = a.T, m = base * T * 1.1, top = Math.max(0, ($("q").getBoundingClientRect().bottom + 8 - oy) / scale);
  const pts = spots.map(([x, y]) => ({ x: clamp(a.x + x * T, m, VW - m), y: clamp(a.y + y * T, top + m, VH - m) }));
  let dmin = 1e9; pts.forEach((p, i) => pts.slice(i + 1).forEach(q => { dmin = Math.min(dmin, dist(p, q)); }));
  const r = Math.max(.15 * T, Math.min(base * T, dmin / 2.15));
  return pts.map(p => ({ ...p, r }));
}
const segHit = (p, q, c, r) => { const dx = q.x - p.x, dy = q.y - p.y, L = dx * dx + dy * dy, t = L ? clamp(((c.x - p.x) * dx + (c.y - p.y) * dy) / L, 0, 1) : 0; return Math.hypot(p.x + t * dx - c.x, p.y + t * dy - c.y) < r; };
// O țintă poate fi aleasă doar după ce mâinile au fost măcar o clipă în afara ei
function touch(o, b, mode) {
  const on = b.hands.findIndex(h => h.v > .35 && dist(h, o) < o.r * 1.1);
  if (!o.armed) { if (on < 0) o.armed = true; o.t = 0; return false; }
  if (mode && b.prev) {
    const cut = b.hands.some((h, i) => h.v > .35 && b.prev[i].v > .35 && (mode === "tap" ? on === i : dist(h, b.prev[i]) / b.T / Math.max(ctl.dt, .01) > 2.2) && segHit(b.prev[i], h, o, o.r));
    if (cut) return true;
  }
  o.t = on >= 0 ? (o.t || 0) + ctl.dt : Math.max(0, (o.t || 0) - ctl.dt * 2);
  return o.t >= db.hold;
}

// ---------- Întrebarea cu variante (folosită de mai multe jocuri) ----------
const symbol = f => ({ "+": "+", "-": "−", x: "×" })[f.op];
const nice = k => k.replace("x", " × ").replace("+", " + ").replace("-", " − ");
const setQ = html => { if ($("qText").innerHTML !== html) $("qText").innerHTML = html; };
const showQ = (f, ans) => setQ(`${f.a} ${symbol(f)} ${f.b} = <b class="${ans == null ? "" : "ok"}">${ans ?? "?"}</b>`);
function nextFact(op, filter, flip = true) {
  const s = session, due = s.retry.findIndex(r => r.op === op && r.at <= s.asked && (!filter || filter(r.f)));
  let f;
  if (due >= 0) f = s.retry.splice(due, 1)[0].f;
  else { let p = M.pool(op, kid()); if (filter) { const q = p.filter(filter); p = q.length ? q : M.pool(op, { ...kid(), addLevel: "20", subLevel: "20" }).filter(filter); if (!p.length) p = M.pool(op, kid()); } f = M.pick(p, kid().stats, s.recent); }
  s.asked++; s.recent = [...s.recent, M.keyOf(op, f.a, f.b)].slice(-4);
  return flip && op !== "-" && Math.random() < .5 ? { op, a: f.b, b: f.a } : { op, a: f.a, b: f.b };
}
function answer(f, ok, ms = 0) {
  const k = M.keyOf(f.op, f.a, f.b), was = M.known(kid().stats[k]);
  const s = M.record(kid().stats, k, ok, Math.round(ms));
  round.n++; if (ok) { round.ok++; if (ms) round.ms.push(ms); }
  if (ok && !was && M.known(s)) session.learned.add(k);
  if (ok) session.retry = session.retry.filter(r => M.keyOf(r.op, r.f.a, r.f.b) !== k);
  if (!ok) { session.learned.delete(k); if (!session.retry.some(r => M.keyOf(r.op, r.f.a, r.f.b) === k)) session.retry.push({ op: f.op, f: { op: f.op, a: f.a, b: f.b }, at: session.asked + 2 }); }
  save();
}
function explain(f, ms = 6500) {
  const t = M.explain(f);
  msg(`<div class="explain"><h2>Hai să vedem împreună</h2>${explainSVG(f)}<p class="how">${t}</p></div>`);
  speak(t); st.pause = ctl.now + ms; st.after = () => { msg(""); };
}
function ask(st, f, opts = {}) {
  st.q = { f, ms: 0, tried: false, opts: M.choices(f, db.opts).map((v, i) => ({ v, col: BAL[(i + session.asked) % BAL.length] })), spots: M.shuffle(SPOTS[db.opts]) };
  if (db.opts === 3 && Math.random() < .5) st.q.spots = st.q.spots.map(([x, y]) => [-x, y]);
  showQ(f); if (!opts.quiet) speak(`${f.a} ${symbol(f)} ${f.b}`);
}
// întoarce true când s-a răspuns corect
function quiz(st, b, mode) {
  const q = st.q; q.ms += ctl.dt * 1000;
  place(st, b, q.spots).forEach((p, i) => Object.assign(q.opts[i], p));
  const hit = q.opts.find(o => !o.gone && touch(o, b, mode));
  if (!hit) return false;
  hit.gone = ctl.now;
  if (hit.v === M.result(q.f)) {
    if (!q.tried) answer(q.f, true, Math.max(1, q.ms - (hit.t >= db.hold ? db.hold * 1000 : 0)));     // cât ține mâna nu e timp de gândire
    q.opts.forEach(o => { o.gone = o.gone || ctl.now - 1e4; });
    showQ(q.f, hit.v); SFX.pop(); q.won = true; ctl.rep(hit, `${any(["Da", "Bravo", "Așa e"])}! ${hit.v}`);
    return true;
  }
  if (!q.tried) { q.tried = true; answer(q.f, false); }
  SFX.bad(); hit.bad = true; q.opts.forEach(o => { o.armed = false; o.t = 0; });
  if (st.timed) { showQ(q.f, M.result(q.f)); speak(M.result(q.f) + ""); st.pause = ctl.now + 1500; st.after = () => { st.q = null; }; q.opts.forEach(o => { o.gone = o.gone || ctl.now - 1e4; }); }
  else explain(q.f);
  return false;
}
function drawOpts(st, skin) {
  if (!st.q) return;
  for (const o of st.q.opts) {
    if (o.x == null) continue;
    const s = toScreen(o), r = o.r * scale, age = o.gone ? ctl.now - o.gone : 0;
    if (o.gone && age > 420) continue;
    if (skin === "snow") {
      if (!o.gone) { spr(ctx, "snowball", s.x, s.y, r * 2.1, 0, "#fff"); num(ctx, o.v, s.x, s.y, r * .95, "#1d2a44", "#fff"); }
      else { ctx.save(); ctx.globalAlpha = 1 - age / 420; ctx.fillStyle = "#fff"; for (let i = 0; i < 12; i++) { const a = i * .52, d = r * (.4 + age / 200); ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d + age * age * .0004, r * (.26 - (i % 3) * .06), 0, 7); ctx.fill(); } ctx.restore(); }
    } else if (skin === "apple") {
      if (!o.gone) { spr(ctx, "apple", s.x, s.y - r * .1, r * 2.1); num(ctx, o.v, s.x, s.y + r * .1, r * .95); }
      else for (const d of [-1, 1]) { ctx.save(); ctx.globalAlpha = 1 - age / 420; ctx.translate(s.x + d * age * .12, s.y + age * age * .0009); ctx.rotate(d * age / 600); ctx.beginPath(); ctx.rect(d < 0 ? -r * 2 : 0, -r * 2, r * 2, r * 4); ctx.clip(); spr(ctx, "apple", 0, -r * .1, r * 2.1); ctx.restore(); }
    } else {
      const bob = Math.sin(ctl.now / 420 + o.v) * r * .06;
      if (!o.gone) {
        ctx.save(); ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x, s.y + r * 1.1 + bob); ctx.quadraticCurveTo(s.x + r * .3, s.y + r * 1.6, s.x, s.y + r * 2.1); ctx.stroke(); ctx.restore();
        spr(ctx, "balloon_" + o.col, s.x, s.y + r * .1 + bob, r * 1.85); num(ctx, o.v, s.x, s.y - r * .05 + bob, r * .95);
      } else { ctx.save(); ctx.globalAlpha = 1 - age / 420; if (o.bad) spr(ctx, "balloon_" + o.col, s.x + Math.sin(age / 30) * 12, s.y - age * .25, r * 1.85 * (1 - age / 600)); ctx.restore(); }
    }
    if (!o.gone) ring(ctx, s.x, s.y, r * 1.15, (o.t || 0) / db.hold);
  }
}
const len = n => [Math.round(n * .6), n, Math.round(n * 1.5)][db.len];

// Săritura: umerii și șoldurile urcă repede, împreună. Întoarce true o dată pentru fiecare săritură.
function jumped(st, b) {
  const hipOk = b.lh.v > VIS && b.rh.v > VIS, y1 = b.sh.y, y2 = hipOk ? b.hp.y : b.nose.y;
  if (!st.base) st.base = [y1, y2];
  const rise = Math.min(st.base[0] - y1, st.base[1] - y2) / b.T, need = .11;
  if (!st.up) {
    const k = Math.min(1, ctl.dt * (rise > .04 ? .8 : 4)); st.base[0] += (y1 - st.base[0]) * k; st.base[1] += (y2 - st.base[1]) * k;
    if (rise > need) { st.up = ctl.now; return true; }
  } else if (rise < need * .4) st.up = 0;
  else if (ctl.now - st.up > 1200) { st.up = 0; st.base = [y1, y2]; }          // s-a mutat, nu a sărit
  return false;
}

// ============ Cei mici (4–5 ani) ============
// Bobo spune tot cu voce, greșeala doar scoate varianta și arată cum se numără.
const SHAPES = { cerc: ["cercul", 0], patrat: ["pătratul", 0], triunghi: ["triunghiul", 0], stea: ["steaua", 1], inima: ["inima", 1] };
const COLORS = { rosu: ["#e23b3b", "roșu", "roșie"], albastru: ["#2f7cf6", "albastru", "albastră"], verde: ["#1d9a5b", "verde", "verde"], galben: ["#ffc21f", "galben", "galbenă"] };
const shapeName = o => `${SHAPES[o.s][0]} ${COLORS[o.c][1 + SHAPES[o.s][1]]}`;
const SHAPE_D = {
  cerc: "M0-44A44 44 0 1 1 0 44A44 44 0 1 1 0-44Z", patrat: "M-39-39H39V39H-39Z", triunghi: "M0-44L46 38H-46Z",
  stea: "M" + Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 21 : 49; return `${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`; }).join("L") + "Z",
  inima: "M0 42C-62 0-46-42-22-42C-8-42 0-30 0-22C0-30 8-42 22-42C46-42 62 0 0 42Z",
};
const shapeSVG = (o, size) => `<svg viewBox="-54 -54 108 108" width="${size}" height="${size}" style="vertical-align:middle"><path d="${SHAPE_D[o.s]}" fill="${COLORS[o.c][0]}" stroke="#1d2a44" stroke-width="5" stroke-linejoin="round"/></svg>`;
function drawShape(o, x, y, r) {
  ctx.save(); ctx.translate(x, y); ctx.scale(r / 50, r / 50); const p = new Path2D(SHAPE_D[o.s]); ctx.lineJoin = "round";
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 16; ctx.stroke(p); ctx.fillStyle = COLORS[o.c][0]; ctx.fill(p); ctx.strokeStyle = "#1d2a44"; ctx.lineWidth = 5; ctx.stroke(p); ctx.restore();
}
const THINGS = ["apple", "soccer", "tennis", "basketball", "bell", "gem"];
const things = (name, n, x, y, sz, lit = -1) => { const c = n > 6 ? 5 : n > 3 && sz > 60 ? Math.ceil(n / 2) : n; for (let i = 0; i < n; i++) { const row = Math.floor(i / c), inRow = Math.min(c, n - row * c), rows = Math.ceil(n / c), k = i === lit ? 1.35 : 1; spr(ctx, name, x + (i % c - (inRow - 1) / 2) * sz * 1.12, y + (row - (rows - 1) / 2) * sz * 1.1, sz * k, 0, "#ff8a3d"); } };
const band = h => { const w = Math.min(W * .74, 860), y = H - 78 - h / 2; ctx.save(); ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, y - h / 2, w, h, 28); ctx.fill(); ctx.restore(); return { x: W / 2, y, w }; };
const canHear = () => db.voice && !!roVoice;
// Bobo repetă întrebarea dacă cel mic stă pe gânduri
const tell = (st, t) => { st.told = t; st.toldAt = ctl.now; speak(t); };
const nudge = (st, b) => { if (b.hands.some(h => h.y < b.sh.y + .7 * b.T)) st.toldAt = Math.max(st.toldAt, ctl.now - 6000); if (ctl.now - st.toldAt > 9000) { st.show?.(); tell(st, st.told); } };
const later = (st, ms, fn) => setTimeout(() => { if (phase === "go" && ctl.st === st) fn(); }, ms);
function micAnswer(ok, n) { round.n++; if (ok) round.ok++; if (n) { M.record(kid().mic, n, ok); save(); } }
const setOpts = (st, list) => { const n = list.length; st.c = { tries: 0, opts: list, spots: M.shuffle(SPOTS[n]) }; if (n === 3 && Math.random() < .5) st.c.spots = st.c.spots.map(([x, y]) => [-x, y]); };
// întoarce varianta aleasă; cea greșită dispare
function choose(st, b, base = .42) {
  const c = st.c; place(st, b, c.spots, base).forEach((p, i) => Object.assign(c.opts[i], p));
  const hit = c.opts.find(o => !o.gone && touch(o, b)); if (!hit) return null;
  hit.gone = ctl.now; c.tries++; c.opts.forEach(o => { o.armed = false; o.t = 0; });
  if (hit.ok) { SFX.pop(); c.opts.forEach(o => { if (o !== hit) o.gone = o.gone || ctl.now - 1e4; }); } else SFX.bad();
  return hit;
}
function drawChoice(st, draw) {
  if (!st.c) return;
  for (const o of st.c.opts) {
    if (o.x == null) continue; const s = toScreen(o), r = o.r * scale, age = o.gone ? ctl.now - o.gone : 0; if (age > 400) continue;
    const help = !o.gone && o.ok && st.c.tries ? 1 + .07 * Math.sin(ctl.now / 160) : 1;          // după o greșeală, răspunsul bun pulsează
    ctx.save(); ctx.globalAlpha = 1 - age / 400; draw(o, s.x + (o.gone && !o.ok ? Math.sin(age / 30) * 12 : 0), s.y, r * help * (o.gone && o.ok ? 1 + age / 700 : 1)); ctx.restore();
    if (!o.gone) ring(ctx, s.x, s.y, r * 1.12, (o.t || 0) / db.hold);
  }
}
// Bobo numără obiectele unul câte unul; întoarce cât durează
function countAloud(st, n, end) { for (let i = 0; i < n; i++) later(st, 500 + i * 850, () => { st.lit = i; speak(String(i + 1)); }); later(st, 600 + n * 850, () => { st.lit = -1; speak(end); }); return 2200 + n * 850; }
const dots = (n, x, y, r, col) => { const c = n > 5 ? 5 : n; ctx.save(); ctx.fillStyle = col; ctx.strokeStyle = "#1d2a44"; ctx.lineWidth = 2; for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(x + (i % c - (Math.min(c, n - Math.floor(i / c) * c) - 1) / 2) * r * 2.5, y + Math.floor(i / c) * r * 2.5, r, 0, 7); ctx.fill(); ctx.stroke(); } ctx.restore(); };
const micOpts = () => M.micMax(kid()) <= 3 ? 2 : 3;
const ANS = n => n === 1 ? "E unul singur!" : `Sunt ${n}!`;

const MICI = {
  cate: {
    name: "Câte sunt?", color: "#2f7cf6", bg: "#d5e8ff",
    short: "Numără obiectele de jos și ține mâna pe numărul potrivit.",
    icon: `${[0, 1, 2].map(i => `<image href="${IMG}apple.png" x="${28 + i * 46}" y="38" width="42" height="47"/>`).join("")}<circle cx="236" cy="60" r="38" fill="#2f7cf6"/><g class="n"><text x="236" y="76" font-size="46">3</text></g>`,
    update(b, st) {
      if (!st.c) {
        const max = M.micMax(kid()); st.n = M.micPick(kid(), 1, max, st.n); st.max = max; st.thing = any(THINGS); st.lit = -1;
        setOpts(st, M.near(st.n, Math.max(max, 4), micOpts()).map((v, i) => ({ v, ok: v === st.n, col: BAL[(i + ctl.count) % 5] }))); setQ("Câte sunt?"); tell(st, "Câte sunt?");
      }
      nudge(st, b); const h = choose(st, b); if (!h) return;
      if (h.ok) { if (st.c.tries === 1) micAnswer(true, st.n); setQ(`<b class="ok">${st.n}</b>`); ctl.rep(h, `Bravo! ${ANS(st.n)}`); st.wait(2000, () => { st.c = null; }); }
      else { if (st.c.tries === 1) micAnswer(false, st.n); st.wait(countAloud(st, st.n, ANS(st.n)), () => { st.toldAt = ctl.now; }); }
    },
    draw(b, st) {
      if (!st.c) return; const h = Math.min(170, H * .24), a = band(h); things(st.thing, st.n, a.x, a.y, Math.min(st.n > 3 ? h * .4 : h * .66, a.w / 6), st.lit);
      drawChoice(st, (o, x, y, r) => { spr(ctx, "balloon_" + o.col, x, y + r * .1, r * 1.9); num(ctx, o.v, x, y - r * (st.max <= 5 ? .2 : .05), r * .95); if (st.max <= 5) dots(o.v, x, y + r * .48, r * .1, "#fff"); });
    },
  },
  multe: {
    name: "Unde sunt mai multe?", color: "#8b5cf6", bg: "#e8dfff",
    short: "Ține mâna pe grupul cu mai multe obiecte.",
    icon: `<circle cx="84" cy="60" r="46" fill="#fff"/><circle cx="222" cy="60" r="46" fill="#fff"/><image href="${IMG}soccer.png" x="66" y="43" width="36" height="34"/>${[[196, 24], [230, 28], [186, 60], [222, 64]].map(([x, y]) => `<image href="${IMG}soccer.png" x="${x}" y="${y}" width="34" height="32"/>`).join("")}`,
    update(b, st) {
      if (!st.c) {
        const p = M.micPair(M.micMax(kid())); st.few = M.micMax(kid()) > 3 && ctl.count > 1 && Math.random() < .4; const best = st.few ? Math.min(...p) : Math.max(...p); st.thing = any(THINGS);
        setOpts(st, p.map(v => ({ v, ok: v === best }))); const t = st.few ? "Unde sunt mai puține?" : "Unde sunt mai multe?"; setQ(t); tell(st, t);
      }
      nudge(st, b); const h = choose(st, b, .5); if (!h) return; const o = st.c.opts.find(x => x !== h);
      if (h.ok) { if (st.c.tries === 1) micAnswer(true); ctl.rep(h, `Bravo! ${h.v} ${h.v === 1 ? "e" : "sunt"} mai ${st.few ? "puține" : "multe"} decât ${o.v}`); st.wait(2600, () => { st.c = null; }); }
      else { micAnswer(false); speak(`Aici ${h.v === 1 ? "e doar 1" : `sunt ${h.v}`}. Dincolo ${o.v === 1 ? "e doar 1" : `sunt ${o.v}`}. ${st.told}`); st.wait(3800, () => { st.toldAt = ctl.now; }); }
    },
    draw(b, st) { drawChoice(st, (o, x, y, r) => { pad(ctx, x, y, r, "rgba(255,255,255,.94)", "#6d3fe0"); groupIn(st.thing, o.v, x, y, r); if (st.c.tries) num(ctx, o.v, x, y + r * 1.02, r * .5); }); },
  },
  culege: {
    name: "Dă-i lui Bobo mere", color: "#e0641a", bg: "#ffe3cf",
    short: "Culege exact câte mere cere Bobo, apoi stai cu mâinile jos.",
    icon: `<g transform="translate(20 4) scale(.7)">${boboSVG()}</g>${[0, 1].map(i => `<image href="${IMG}apple.png" x="${150 + i * 66}" y="26" width="58" height="64"/>`).join("")}`,
    update(b, st) {
      if (!st.n || st.next) {
        st.n = M.micPick(kid(), 1, M.micMax(kid()), st.n); st.next = false; st.got = 0; st.bad = false; st.idle = 0; st.trees = SPOTS[4].map(() => ({}));
        setQ(st.n === 1 ? "1 măr" : `${st.n} mere`); tell(st, st.n === 1 ? "Dă-mi un măr!" : `Dă-mi ${st.n} mere!`);
      }
      place(st, b, SPOTS[4], .36).forEach((p, i) => Object.assign(st.trees[i], p));
      const h = st.trees.find(o => !(o.gone > ctl.now) && touch(o, b)), on = st.trees.some(o => o.t > 0);
      if (h) {
        st.fly = { x: h.x, y: h.y, t: ctl.now }; h.gone = ctl.now + 900; h.armed = false; h.t = 0; st.got++; st.idle = 0; st.toldAt = ctl.now; SFX.pop();
        if (st.got > st.n) { if (!st.bad) micAnswer(false, st.n); st.bad = true; SFX.bad(); speak(`Acum sunt ${st.got}. Eu vreau ${st.n === 1 ? "doar 1" : st.n}. Pun unul la loc.`); st.wait(3400, () => { st.got = st.n; st.toldAt = ctl.now; }); }
        else speak(String(st.got));
        return;
      }
      if (st.got === st.n) { st.idle = on ? 0 : st.idle + ctl.dt; if (st.idle > 2.2) { if (!st.bad) micAnswer(true, st.n); ctl.rep(b.sh, st.n === 1 ? "Mulțumesc! Un măr!" : `Mulțumesc! ${st.n} mere!`); st.wait(2300, () => { st.next = true; }); } }
      else if (ctl.now - st.toldAt > 9000) { st.toldAt = ctl.now; speak(st.got ? `Am ${st.got}. Vreau ${st.n}. Mai culege!` : st.told); }
    },
    draw(b, st) {
      if (!st.n) return; const hh = Math.min(120, H * .18), a = band(hh), z = Math.min(hh * .62, a.w / 12), k = st.fly ? Math.min(1, (ctl.now - st.fly.t) / 450) : 1, slots = Math.max(st.n, st.got);
      for (let i = 0; i < slots; i++) {                                  // locuri goale: atâtea câte mere vrea Bobo
        const x = a.x + (i - (slots - 1) / 2) * z * 1.15;
        if (i < st.n) { ctx.save(); ctx.strokeStyle = "#b9c6dc"; ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(x, a.y, z * .52, 0, 7); ctx.stroke(); ctx.restore(); }
        if (i < st.got) { if (i === st.got - 1 && k < 1) { const s = toScreen(st.fly); spr(ctx, "apple", s.x + (x - s.x) * k, s.y + (a.y - s.y) * k * k, z); } else { ctx.save(); if (i >= st.n) ctx.globalAlpha = .5; spr(ctx, "apple", x, a.y, z); ctx.restore(); } }
      }
      for (const o of st.trees || []) { if (o.x == null || o.gone > ctl.now) continue; const s = toScreen(o), r = o.r * scale; spr(ctx, "apple", s.x, s.y, r * 2); ring(ctx, s.x, s.y, r * 1.1, (o.t || 0) / db.hold); }
      if (st.idle > .4 && !st.pause) ring(ctx, a.x + a.w / 2 - 30, a.y, 20, Math.min(1, st.idle / 2.2));
    },
  },
  sari: {
    name: "Sari și numără", color: "#20b26b", bg: "#d3f3e1",
    short: "Sari pe loc și numără cu Bobo până se aprind toate stelele.",
    icon: [0, 1, 2, 3].map(i => `<path transform="translate(${54 + i * 66} ${i % 2 ? 44 : 72}) scale(.6)" d="${SHAPE_D.stea}" fill="${i < 3 ? "#ffc21f" : "#fff"}" stroke="#1d2a44" stroke-width="5" stroke-linejoin="round"/>`).join(""),
    update(b, st) {
      if (!st.n) { const m = M.micMax(kid()); st.n = M.micPick(kid(), 2, m === 10 ? 7 : m, st.last); st.jumps = 0; setQ(`Sari de <b>${st.n}</b> ori!`); tell(st, `Sari de ${st.n} ori!`); }
      if (jumped(st, b)) {
        st.jumps++; st.jt = st.toldAt = ctl.now; SFX.jump();
        if (st.jumps < st.n) speak(String(st.jumps)); else { micAnswer(true); ctl.rep(b.sh, `${st.n}! Bravo!`); st.wait(2400, () => { st.last = st.n; st.n = 0; }); }
      } else if (ctl.now - st.toldAt > 9000) { st.toldAt = ctl.now; speak(st.jumps ? `Ai sărit de ${st.jumps} ${st.jumps === 1 ? "dată" : "ori"}. Mai sari!` : st.told); }
    },
    draw(b, st) {
      if (!st.n) return; const a = band(Math.min(120, H * .18)), d = Math.min(96, a.w / (st.n + .4));
      for (let i = 0; i < st.n; i++) { const lit = i < st.jumps, age = i === st.jumps - 1 ? ctl.now - st.jt : 1e9, x = a.x + (i - (st.n - 1) / 2) * d, r = d * .42 * (age < 300 ? 1 + Math.sin(age / 300 * Math.PI) * .4 : 1); ctx.save(); if (!lit) ctx.globalAlpha = .28; drawShape({ s: "stea", c: "galben" }, x, a.y, r); ctx.restore(); if (lit) num(ctx, i + 1, x, a.y, r * .8); }
    },
  },
  forme: {
    name: "Forme și culori", color: "#ff4fa3", bg: "#ffdcec",
    short: "Bobo spune o formă și o culoare. Găsește-o și ține mâna pe ea.",
    icon: [["cerc", "rosu"], ["stea", "galben"], ["patrat", "albastru"]].map(([a, c], i) => `<path transform="translate(${63 + i * 90} 60) scale(.72)" d="${SHAPE_D[a]}" fill="${COLORS[c][0]}" stroke="#1d2a44" stroke-width="5" stroke-linejoin="round"/>`).join(""),
    update(b, st) {
      if (!st.c) {
        const S = M.shuffle(Object.keys(SHAPES)), C = M.shuffle(Object.keys(COLORS)); let t = { s: S[0], c: C[0] }; if (st.t && t.s === st.t.s) t = { s: S[1], c: C[0] }; st.t = t; const other = S.find(x => x !== t.s);
        const list = [{ ...t, ok: true }, { s: other, c: C[1] }]; if (micOpts() === 3) list[1] = { s: other, c: t.c }, list.push({ s: t.s, c: C[1] });        // la 3 variante contează și forma, și culoarea
        setOpts(st, list); st.show = () => setQ(shapeSVG(t, 64)); if (canHear()) setQ(shapeName(t)); else st.show(); tell(st, `Găsește ${shapeName(t)}!`);
      }
      nudge(st, b); const h = choose(st, b); if (!h) return;
      if (h.ok) { if (st.c.tries === 1) micAnswer(true); ctl.rep(h, `Bravo! ${shapeName(st.t)}!`); st.wait(2000, () => { st.c = null; }); }
      else { if (st.c.tries === 1) micAnswer(false); st.show(); speak(`Acesta e ${shapeName(h)}. Găsește ${shapeName(st.t)}!`); st.wait(3400, () => { st.toldAt = ctl.now; }); }
    },
    draw(b, st) { drawChoice(st, (o, x, y, r) => drawShape(o, x, y, r)); },
  },
  urmeaza: {
    name: "Ce urmează?", color: "#0f9d8c", bg: "#cdf3ee",
    short: "Privește șirul de jos și alege forma care urmează.",
    icon: [["cerc", "rosu"], ["cerc", "albastru"], ["cerc", "rosu"]].map(([a, c], i) => `<path transform="translate(${44 + i * 70} 60) scale(.58)" d="${SHAPE_D[a]}" fill="${COLORS[c][0]}" stroke="#1d2a44" stroke-width="5"/>`).join("") + `<g class="n"><text x="258" y="77" font-size="50">?</text></g>`,
    update(b, st) {
      if (!st.c) {
        const S = M.shuffle(Object.keys(SHAPES)), C = M.shuffle(Object.keys(COLORS)), hard = M.micMax(kid()) > 3; st.kinds = [0, 1, 2].map(i => ({ s: S[i], c: C[i] }));
        st.seq = M.pattern(hard); st.lit = -1; const a = st.seq.at(-1), used = [...new Set(st.seq)], ids = micOpts() === 3 ? [0, 1, 2] : used.slice(0, 2);
        setOpts(st, ids.map(i => ({ ...st.kinds[i], ok: i === a }))); setQ("Ce urmează?"); tell(st, "Ce urmează?");
      }
      nudge(st, b); const h = choose(st, b); if (!h) return;
      if (h.ok) { if (st.c.tries === 1) micAnswer(true); st.solved = true; ctl.rep(h, `Bravo! Urmează ${shapeName(h)}!`); st.wait(2400, () => { st.c = null; st.solved = false; }); }
      else { if (st.c.tries === 1) micAnswer(false); const n = st.seq.length - 1; for (let i = 0; i < n; i++) later(st, 300 + i * 800, () => { st.lit = i; speak(COLORS[st.kinds[st.seq[i]].c][1]); }); later(st, 400 + n * 800, () => { st.lit = -1; speak("Ce urmează?"); }); st.wait(1400 + n * 800, () => { st.toldAt = ctl.now; }); }
    },
    draw(b, st) {
      if (!st.c) return; const a = band(Math.min(120, H * .18)), n = st.seq.length, d = Math.min(98, a.w / (n + .4));
      st.seq.forEach((k, i) => { const x = a.x + (i - (n - 1) / 2) * d; if (i < n - 1 || st.solved) drawShape(st.kinds[k], x, a.y, d * (i === st.lit ? .5 : .37)); else num(ctx, "?", x, a.y, d * .8); });
      drawChoice(st, (o, x, y, r) => drawShape(o, x, y, r));
    },
  },
  marime: {
    name: "Mare sau mic?", color: "#c98a00", bg: "#fff0c2",
    short: "Bobo întreabă care e cel mai mare sau cel mai mic. Ține mâna pe el.",
    icon: `<image href="${IMG}bell.png" x="40" y="58" width="36" height="39"/><image href="${IMG}bell.png" x="110" y="38" width="56" height="61"/><image href="${IMG}bell.png" x="196" y="12" width="82" height="89"/>`,
    update(b, st) {
      if (!st.c) {
        const [name, w, fem] = any([["apple", "măr"], ["bell", "clopoțel"], ["drum", "tobă", 1], ["soccer", "minge", 1], ["basketball", "minge", 1]]); st.thing = name; st.big = ctl.count < 2 || Math.random() < .5;
        const z = micOpts() === 3 ? [1, .72, .48] : [1, .5]; setOpts(st, z.map((k, i) => ({ k, ok: st.big ? !i : i === z.length - 1 })));
        const e = `${fem ? "cea" : "cel"} mai ${st.big ? "mare" : fem ? "mică" : "mic"}`; st.e = e; const t = `Care ${w} e ${e}?`; setQ(t); tell(st, t);
      }
      nudge(st, b); const h = choose(st, b, .46); if (!h) return;
      if (h.ok) { if (st.c.tries === 1) micAnswer(true); ctl.rep(h, `Bravo! E ${st.e}!`); st.wait(2000, () => { st.c = null; }); }
      else { if (st.c.tries === 1) micAnswer(false); speak(`Mai caută! ${st.told}`); st.wait(2600, () => { st.toldAt = ctl.now; }); }
    },
    draw(b, st) { drawChoice(st, (o, x, y, r) => spr(ctx, st.thing, x, y, r * 2 * o.k)); },
  },
  umbre: {
    name: "A cui e umbra?", color: "#5b4bb5", bg: "#e2defa",
    short: "Privește umbra de jos și găsește obiectul care se potrivește.",
    icon: `<g transform="translate(76 60)"><ellipse rx="46" ry="46" fill="#fff"/></g><image href="${IMG}bell.png" x="50" y="32" width="52" height="56" style="filter:brightness(0) opacity(.75)"/><image href="${IMG}bell.png" x="150" y="32" width="52" height="56"/><image href="${IMG}apple.png" x="222" y="32" width="52" height="57"/>`,
    update(b, st) {
      if (!st.c) { const L = M.shuffle(Object.keys(SHADOWS)); if (L[0] === st.t) L.reverse(); st.t = L[0]; st.solved = false; setOpts(st, L.slice(0, micOpts()).map(v => ({ v, ok: v === st.t }))); setQ("A cui e umbra?"); tell(st, "A cui e umbra?"); }
      nudge(st, b); const h = choose(st, b, .46); if (!h) return;
      if (h.ok) { if (st.c.tries === 1) micAnswer(true); st.solved = true; ctl.rep(h, `Bravo! E ${SHADOWS[st.t]}!`); st.wait(2200, () => { st.c = null; }); }
      else { if (st.c.tries === 1) micAnswer(false); speak(`Acesta e ${SHADOWS[h.v]}. ${st.told}`); st.wait(3000, () => { st.toldAt = ctl.now; }); }
    },
    draw(b, st) {
      if (!st.c) return; const h = Math.min(170, H * .24), a = band(h); fit(st.t, a.x, a.y, h * .84, !st.solved);
      drawChoice(st, (o, x, y, r) => { pad(ctx, x, y, r, "rgba(255,255,255,.94)", "#5b4bb5"); fit(o.v, x, y, r * 1.45); });
    },
  },
  ordine: {
    name: "Numerele în ordine", color: "#e23b3b", bg: "#ffdede",
    short: "Sparge baloanele pe rând, de la numărul cel mai mic la cel mai mare.",
    icon: `<image href="${IMG}balloon_red.png" x="34" y="34" width="56" height="71"/><image href="${IMG}balloon_yellow.png" x="125" y="22" width="56" height="71"/><image href="${IMG}balloon_green.png" x="216" y="10" width="56" height="71"/><g class="n" font-size="32"><text x="62" y="73">1</text><text x="153" y="61">2</text><text x="244" y="49">3</text></g>`,
    update(b, st) {
      if (!st.list) {
        const max = M.micMax(kid()), n = max === 3 ? 3 : 4, from = 1 + ((Math.random() * (max - n + 1)) | 0); st.from = from; st.want = from; st.end = from + n - 1; st.bad = false;
        st.list = Array.from({ length: n }, (_, i) => ({ v: from + i, col: BAL[(i + ctl.count) % 5] })); st.spots = M.shuffle(SPOTS[n]); setQ("Pe rând!"); tell(st, `Sparge baloanele pe rând. Începe cu ${from}!`);
      }
      nudge(st, b); place(st, b, st.spots, .4).forEach((p, i) => Object.assign(st.list[i], p));
      const h = st.list.find(o => !o.gone && touch(o, b)); if (!h) return;
      if (h.v !== st.want) { st.bad = st.help = true; h.armed = false; h.t = 0; SFX.bad(); speak(`Acesta e ${h.v}. Caută ${st.want}!`); st.told = `Caută ${st.want}!`; st.wait(2200, () => { st.toldAt = ctl.now; }); return; }
      h.gone = ctl.now; st.help = false; SFX.pop(); const p = toScreen(h); burst(p.x, p.y, 12); st.want++; st.toldAt = ctl.now; st.told = `Ce urmează după ${h.v}?`;
      if (h.v < st.end) speak(String(h.v)); else { micAnswer(!st.bad); ctl.rep(h, `${h.v}! Bravo!`); st.wait(2000, () => { st.list = null; }); }
    },
    draw(b, st) {
      if (!st.list) return; const n = st.list.length, a = band(Math.min(110, H * .16)), d = Math.min(100, a.w / (n + .5));
      for (let i = 0; i < n; i++) { const x = a.x + (i - (n - 1) / 2) * d, v = st.from + i, on = v < st.want; pad(ctx, x, a.y, d * .38, on ? "#147a48" : "#dfe6f0", "#fff"); if (on) num(ctx, v, x, a.y, d * .5, "#fff", null); }
      for (const o of st.list) { if (o.x == null) continue; const age = o.gone ? ctl.now - o.gone : 0; if (o.gone) continue; const s = toScreen(o), r = o.r * scale * (st.help && o.v === st.want ? 1 + .08 * Math.sin(ctl.now / 160) : 1); spr(ctx, "balloon_" + o.col, s.x, s.y + r * .1, r * 1.9); num(ctx, o.v, s.x, s.y - r * .05, r); ring(ctx, s.x, s.y, r * 1.12, (o.t || 0) / db.hold); }
    },
  },
};
const SHADOWS = { apple: "un măr", bell: "un clopoțel", drum: "o tobă", soccer: "o minge", balloon_red: "un balon", log: "un buștean" };
// obiectul încadrat într-un pătrat; dark = doar umbra lui
const dark = {};
function fit(n, x, y, size, shadow) {
  let im = SPR[n]; if (!im) return; const k = size / Math.max(im.width, im.height), w = im.width * k, h = im.height * k;
  if (shadow) { if (!dark[n]) { const c = dark[n] = document.createElement("canvas"); c.width = im.width; c.height = im.height; const g = c.getContext("2d"); g.drawImage(im, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#2b3550"; g.fillRect(0, 0, c.width, c.height); } im = dark[n]; }
  ctx.drawImage(im, x - w / 2, y - h / 2, w, h);
}
// obiectele dintr-un cerc, pe un inel, ca să se vadă fiecare
function groupIn(name, n, x, y, r) {
  const z = r * (n < 4 ? .55 : n < 7 ? .46 : .36); if (n === 1) return spr(ctx, name, x, y, z * 1.2);
  const mid = n > 5 ? 1 : 0, m = n - mid; if (mid) spr(ctx, name, x, y, z);
  for (let i = 0; i < m; i++) { const a = -Math.PI / 2 + i * 6.283 / m; spr(ctx, name, x + Math.cos(a) * r * (n < 4 ? .42 : .6), y + Math.sin(a) * r * (n < 4 ? .42 : .6), z); }
}
for (const g of Object.values(MICI)) { g.mic = true; g.target = () => len(5); }

// ============ Jocurile ============
const frog = (op, dir, info) => ({ op, ...info,
    update(b, st) {
      if (!st.f) {
        const lv = dir > 0 ? M.addStage(kid()) : M.subStage(kid());
        if (lv === "100") { const k = 2 + ((Math.random() * 3) | 0), a = 11 + ((Math.random() * (88 - k * 10)) | 0) + (dir < 0 ? k * 10 : 0); st.f = { op, a, b: k * 10 }; st.step = 10; }
        else if (dir < 0) { st.f = nextFact("-", f => f.a <= 20 && f.b >= 2 && f.b <= 5); st.step = 1; }
        else { const f = nextFact("+", f => Math.min(f.a, f.b) >= 2 && Math.min(f.a, f.b) <= 5, false); st.f = { op: "+", a: Math.max(f.a, f.b), b: Math.min(f.a, f.b) }; st.step = 1; }
        st.jumps = 0; st.need = st.f.b / st.step; st.still = 0; st.tried = false; showQ(st.f); speak(`${st.f.a} ${symbol(st.f)} ${st.f.b}. ${st.step === 10 ? "Fiecare săritură e zece. " : ""}Sari!`);
      }
      if (jumped(st, b)) { st.still = 0; st.jumps++; st.jt = ctl.now; SFX.jump(); const v = st.f.a + dir * st.jumps * st.step; if (v >= 0) speak(String(v)); }
      else if (!st.up && st.jumps && st.jt < ctl.now - 350) st.still += ctl.dt;
      ctl.hint(st.jumps ? "Sari mai departe sau stai nemișcat dacă ai ajuns." : st.step === 10 ? `Fiecare săritură înseamnă ${dir > 0 ? "" : "minus "}10.` : `Pornim de la ${st.f.a}. Sari și numără${dir > 0 ? "" : " înapoi"}!`);
      if (st.jumps > st.need + 2 || st.f.a + dir * st.jumps * st.step < 0) st.still = 99;
      if (st.still < 1.9) return;
      const at = st.f.a + dir * st.jumps * st.step;
      if (st.jumps === st.need) {
        if (!st.tried && st.step === 1) answer(st.f, true); else if (!st.tried) { round.n++; round.ok++; }
        showQ(st.f, at); ctl.hint(""); ctl.rep(b.sh, `Bravo! ${st.f.a} ${symbol(st.f)} ${st.f.b} fac ${at}`); st.wait(2300, () => { st.f = null; });
      } else {
        if (!st.tried) { st.tried = true; if (st.step === 1) answer(st.f, false); else round.n++; }
        SFX.bad(); const much = st.jumps > st.need, d = Math.abs(st.need - st.jumps), t = much ? "Ai sărit prea mult. O luăm de la capăt!" : `Mai ${d === 1 ? "e o săritură" : `sunt ${d} sărituri`}!`;
        ctl.hint(t); speak(t); st.wait(2000, () => { if (much) { st.jumps = 0; } st.still = 0; });
      }
    },
    draw(b, st) {
      if (!st.f) return;
      const n = 8, x0 = W * .16, dx = W * .68 / (n - 1), y = H - 118, k = st.jt ? Math.min(1, (ctl.now - st.jt) / 380) : 1, r = Math.min(34, dx * .36), px = i => dir > 0 ? x0 + i * dx : x0 + (n - 1 - i) * dx;      // la scădere merge spre stânga
      ctx.save(); ctx.fillStyle = "rgba(20,96,140,.72)"; ctx.beginPath(); ctx.roundRect(x0 - r * 1.8, y - r * 1.5, W * .68 + r * 3.6, r * 3, r * 1.4); ctx.fill(); ctx.restore();
      for (let i = 0; i < n; i++) { const seen = i <= st.jumps && (i < st.jumps || k >= 1); pad(ctx, px(i), y, r, seen ? "#147a48" : "#5fb58a", "rgba(255,255,255,.7)"); if (seen && st.f.a + dir * i * st.step >= 0) num(ctx, st.f.a + dir * i * st.step, px(i), y, r * 1.05, "#fff", null); }
      const j = Math.max(0, st.jumps - 1 + k) * (st.jumps ? 1 : 0), fx = px(Math.min(j, n - 1)), fy = y - r * 1.75 - Math.sin(k * Math.PI) * (st.jumps ? 60 : 0), q = r * .95;
      ctx.save(); ctx.translate(fx, fy); ctx.fillStyle = "#33c46f"; ctx.strokeStyle = "#0d5c36"; ctx.lineWidth = 3;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * q * .85, q * .55, q * .5, q * .3, s * .5, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(0, 0, q, q * .78, 0, 0, 7); ctx.fill(); ctx.stroke();
      for (const s of [-1, 1]) { ctx.fillStyle = "#33c46f"; ctx.beginPath(); ctx.arc(s * q * .45, -q * .72, q * .34, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s * q * .45, -q * .74, q * .22, 0, 7); ctx.fill(); ctx.fillStyle = "#1d2a44"; ctx.beginPath(); ctx.arc(s * q * .45, -q * .74, q * .11, 0, 7); ctx.fill(); }
      ctx.beginPath(); ctx.arc(0, -q * .05, q * .45, .3, Math.PI - .3); ctx.stroke(); ctx.restore();
      if (st.still > .5 && !st.pause) { ring(ctx, fx, fy, q * 1.6, Math.min(1, (st.still - .5) / 1.4)); }
    },
});
const GAMES = {
  baloane: {
    name: "Baloanele", op: "+", color: "#2f7cf6", bg: "#d5e8ff", target: () => len(10),
    short: "Ține mâna pe balonul cu răspunsul corect până se sparge.",
    icon: `<image href="${IMG}balloon_red.png" x="22" y="22" width="62" height="79"/><image href="${IMG}balloon_blue.png" x="118" y="8" width="70" height="89"/><image href="${IMG}balloon_green.png" x="222" y="22" width="62" height="79"/><g font-size="32" class="n"><text x="53" y="65">11</text><text x="153" y="57" font-size="36">12</text><text x="253" y="65">13</text></g>`,
    update(b, st) { if (!st.q) ask(st, nextFact("+")); ctl.hint(""); if (quiz(st, b)) st.wait(1300, () => { st.q = null; }); },
    draw(b, st) { drawOpts(st); },
  },
  perechi: {
    name: "Perechile", op: "+", color: "#8b5cf6", bg: "#e8dfff", target: () => len(8),
    short: "Atinge deodată, cu amândouă mâinile, două numere care fac împreună suma cerută.",
    icon: `<g class="n"><circle cx="60" cy="60" r="32" fill="#8b5cf6"/><circle cx="246" cy="60" r="32" fill="#8b5cf6"/><path d="M96 60h38M172 60h38" stroke="#8b5cf6" stroke-width="6" stroke-dasharray="3 11" stroke-linecap="round"/><text x="60" y="71" font-size="34">7</text><text x="246" y="71" font-size="34">3</text><text x="153" y="74" font-size="40">10</text></g>`,
    update(b, st) {
      if (!st.bd) {
        const lv = M.addStage(kid()); st.sum = lv === "10" ? 10 : lv === "20" ? any([10, 20, 20]) : any([20, 100, 100]);
        const n = db.opts === 2 ? 4 : 6; let bd, i = 0; do bd = M.pairBoard(st.sum, n); while (++i < 8 && session.recent.includes(M.keyOf("+", bd.a, bd.b)));
        session.recent = [...session.recent, M.keyOf("+", bd.a, bd.b)].slice(-4);
        st.bd = bd; st.ms = 0; st.tried = false; st.items = [...bd.left, ...bd.right].map(v => ({ v })); st.hold = 0;
        setQ(`<b>?</b> + <b>?</b> = ${st.sum}`); speak(`Care două numere fac ${st.sum}?`);
      }
      st.ms += ctl.dt * 1000;
      place(st, b, SPOTS["pairs" + st.items.length], .3).forEach((p, i) => Object.assign(st.items[i], p));
      const on = b.hands.map(h => h.v > .35 ? st.items.find(o => dist(h, o) < o.r * 1.15) : null);
      st.items.forEach(o => { const h = on.includes(o); if (!h) o.armed = true; o.on = h && o.armed; });
      const [x, y] = on.map(o => o && o.on ? o : null), one = x || y;
      setQ(x && y && x !== y ? `${x.v} + ${y.v} = <b>?</b>` : one ? `${one.v} + <b>?</b> = ${st.sum}` : `<b>?</b> + <b>?</b> = ${st.sum}`);
      if (!(x && y) || x === y) { st.hold = 0; ctl.hint(one ? `Ai ${one.v}. Cât mai trebuie până la ${st.sum}?` : "Folosește amândouă mâinile deodată."); return; }
      st.hold += ctl.dt; ctl.hint("Ține-le…");
      if (st.hold < db.hold) return;
      const f = { op: "+", a: x.v, b: y.v };
      if (x.v + y.v === st.sum) {
        if (!st.tried) answer(f, true, Math.max(1, st.ms - db.hold * 1000));
        showQ(f, st.sum); st.items.forEach(o => { o.hide = o !== x && o !== y; o.win = !o.hide; }); st.bursts = [x, y];
        ctl.hint(""); ctl.rep(x, `${x.v} plus ${y.v} fac ${st.sum}!`); const s = toScreen(y); burst(s.x, s.y); st.wait(1700, () => { st.bd = null; });
      } else {
        const s = x.v + y.v; SFX.bad(); showQ(f, s); ctl.hint(s > st.sum ? `E prea mult, căutăm ${st.sum}.` : `E prea puțin, căutăm ${st.sum}.`); speak(`${x.v} plus ${y.v} fac ${s}. ${s > st.sum ? "E prea mult." : "E prea puțin."}`);
        if (!st.tried) { st.tried = true; answer({ op: "+", a: st.bd.a, b: st.bd.b }, false); }
        st.wait(2200, () => { st.items.forEach(o => { o.armed = false; }); st.hold = 0; });
      }
    },
    draw(b, st) {
      if (!st.bd) return;
      for (const o of st.items) { if (o.x == null || o.hide) continue; const s = toScreen(o), r = o.r * scale * (o.on ? 1.12 : 1); pad(ctx, s.x, s.y, r, o.win ? "#147a48" : o.on ? "#e0641a" : "#6d3fe0"); num(ctx, o.v, s.x, s.y, r * (o.v > 99 ? .75 : 1), "#fff", null); if (o.on && !o.win) ring(ctx, s.x, s.y, r * 1.14, st.hold / db.hold); }
    },
  },
  broscuta: frog("+", 1, {
    name: "Săriturile broscuței", color: "#20b26b", bg: "#d3f3e1", target: () => len(5),
    short: "Broscuța pleacă de la primul număr. Sari pe loc de câte ori adunăm, apoi stai nemișcat.",
    icon: `<path d="M14 98h278" stroke="#20b26b" stroke-width="6" stroke-linecap="round"/><path d="M48 88q34-66 68 0q34-66 68 0q34-66 68 0" fill="none" stroke="#147a48" stroke-width="5" stroke-dasharray="2 11" stroke-linecap="round"/><g class="n" font-size="27"><circle cx="48" cy="98" r="21" fill="#147a48"/><circle cx="116" cy="98" r="21" fill="#147a48"/><circle cx="184" cy="98" r="21" fill="#147a48"/><circle cx="252" cy="98" r="21" fill="#e0641a"/><text x="48" y="107">8</text><text x="116" y="107">9</text><text x="184" y="107">10</text><text x="252" y="107">11</text></g>`,
  }),
  mancate: {
    name: "Merele mâncate", op: "-", color: "#e0641a", bg: "#ffe3cf", target: () => len(5),
    short: "Dă-i lui Bobo merele pe care le scădem, apoi spune câte au rămas.",
    icon: `${[0, 1, 2, 3, 4].map(i => `<image href="${IMG}apple.png" x="${14 + i * 40}" y="40" width="38" height="42"${i > 2 ? ' opacity=".28"' : ""}/>`).join("")}<g transform="translate(212 20) scale(.55)">${boboSVG()}</g>`,
    update(b, st) {
      if (!st.f) { st.f = nextFact("-", f => f.a <= 20 && f.b >= 2 && f.b <= 5); st.eaten = 0; st.q = null; st.bunch = null; st.side = 1; setQ(`${st.f.a} − ${st.f.b}`); speak(`Avem ${st.f.a} mere. Bobo mănâncă ${st.f.b}.`); }
      if (st.eaten < st.f.b) {
        if (!st.bunch) { st.bunch = { armed: false }; st.side *= -1; }
        const o = Object.assign(st.bunch, place(st, b, [[st.side * 1.05, -.8]], .4)[0]), on = b.hands.some(h => h.v > .35 && dist(h, o) < o.r * 1.1);
        ctl.hint(st.eaten ? `Încă ${st.f.b - st.eaten}!` : `Dă-i lui Bobo ${st.f.b} mere.`);
        if (!o.armed) { if (!on) o.armed = true; return; }
        o.t = on ? (o.t || 0) + ctl.dt : 0; if (o.t < Math.min(.5, db.hold)) return;
        st.eaten++; st.bunch = null; st.eatT = ctl.now; SFX.pop(); speak(String(st.eaten)); if (st.eaten === st.f.b) st.wait(1100, () => {});
        return;
      }
      if (!st.q) { ask(st, st.f, { quiet: true }); speak(`Câte mere au rămas? ${st.f.a} − ${st.f.b}`); }
      ctl.hint("Câte au rămas?"); if (quiz(st, b)) st.wait(1700, () => { st.f = null; st.q = null; });
    },
    draw(b, st) {
      if (!st.f) return; const n = st.f.a, h = Math.min(130, H * .19), a = band(h), c = Math.min(10, n), rows = Math.ceil(n / 10), z = Math.min(h * (rows > 1 ? .43 : .6), a.w / 11.5);
      for (let i = 0; i < n; i++) { const x = a.x + (i % 10 - (c - 1) / 2) * z * 1.1, y = a.y + (Math.floor(i / 10) - (rows - 1) / 2) * z * 1.08, gone = i >= n - st.eaten; ctx.save(); if (gone) ctx.globalAlpha = .2; spr(ctx, "apple", x, y, z); ctx.restore(); if (gone) { ctx.save(); ctx.strokeStyle = "#c93838"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x - z * .3, y - z * .3); ctx.lineTo(x + z * .3, y + z * .3); ctx.stroke(); ctx.restore(); } }
      const o = st.bunch; if (o && o.x != null && st.eaten < st.f.b) { const s = toScreen(o); spr(ctx, "apple", s.x, s.y, o.r * scale * 1.9); ring(ctx, s.x, s.y, o.r * scale * 1.08, (o.t || 0) / Math.min(.5, db.hold)); }
      drawOpts(st);
    },
  },
  inapoi: frog("-", -1, {
    name: "Broscuța dă înapoi", color: "#0f9d8c", bg: "#cdf3ee", target: () => len(5),
    short: "Broscuța pleacă de la primul număr. Sari pe loc de câte ori scădem și numără înapoi, apoi stai nemișcat.",
    icon: `<path d="M14 98h278" stroke="#20b26b" stroke-width="6" stroke-linecap="round"/><path d="M48 88q34-66 68 0q34-66 68 0q34-66 68 0" fill="none" stroke="#147a48" stroke-width="5" stroke-dasharray="2 11" stroke-linecap="round"/><g class="n" font-size="27"><circle cx="48" cy="98" r="21" fill="#e0641a"/><circle cx="116" cy="98" r="21" fill="#147a48"/><circle cx="184" cy="98" r="21" fill="#147a48"/><circle cx="252" cy="98" r="21" fill="#147a48"/><text x="48" y="107">5</text><text x="116" y="107">6</text><text x="184" y="107">7</text><text x="252" y="107">8</text></g>`,
  }),
  bulgari: {
    name: "Bulgări de zăpadă", op: "-", color: "#2f7cf6", bg: "#c3ddfb", target: () => len(10),
    short: "Lovește cu mâna bulgărele care are răspunsul corect.",
    icon: `<image href="${IMG}snowball.png" x="28" y="22" width="76" height="76"/><image href="${IMG}snowball.png" x="115" y="10" width="76" height="76"/><image href="${IMG}snowball.png" x="202" y="22" width="76" height="76"/><g class="n" font-size="34"><text x="66" y="72">7</text><text x="153" y="60">8</text><text x="240" y="72">9</text></g>`,
    update(b, st) { if (!st.q) ask(st, nextFact("-")); ctl.hint("Lovește repede, cu un gest hotărât!"); if (quiz(st, b, "cut")) st.wait(1100, () => { st.q = null; }); },
    draw(b, st) { drawOpts(st, "snow"); },
  },
  cosuri: {
    name: "Coșurile cu mere", op: "x", color: "#e0641a", bg: "#ffe3cf", target: () => len(5),
    short: "Pune câte un mănunchi de mere în fiecare coș, apoi spune câte mere sunt în total.",
    icon: [0, 1, 2].map(i => `<g transform="translate(${20 + i * 96} 0)">${[0, 1, 2, 3].map(j => `<image href="${IMG}apple.png" x="${10 + (j % 2) * 26}" y="${14 + (j >> 1) * 24}" width="28" height="31"/>`).join("")}<rect y="66" width="76" height="40" rx="10" fill="#c98f4a"/><path d="M2 80h72M2 93h72" stroke="#8a5a22" stroke-width="3"/></g>`).join(""),
    update(b, st) {
      if (!st.f) {
        const f = nextFact("x", f => f.a >= 2 && f.a <= 6, false); st.f = f; st.full = 0; st.q = null; st.bunch = null; st.side = 1;
        setQ(`${f.a} × ${f.b}`); speak(`${f.a} ori ${f.b}. Avem ${f.a} coșuri. Pune câte ${f.b} mere în fiecare.`);
      }
      if (st.full < st.f.a) {
        if (!st.bunch) { st.bunch = { armed: false }; st.side *= -1; }
        Object.assign(st.bunch, place(st, b, [[st.side * 1.05, -.8]], .4)[0]);
        ctl.hint(st.full ? `Coșul ${st.full + 1}: încă ${st.f.b} mere!` : `Atinge merele, câte ${st.f.b} în fiecare coș.`);
        const o = st.bunch, on = b.hands.some(h => h.v > .35 && dist(h, o) < o.r * 1.1);
        if (!o.armed) { if (!on) o.armed = true; return; }
        o.t = on ? (o.t || 0) + ctl.dt : 0; if (o.t < Math.min(.5, db.hold)) return;
        st.fly = { x: o.x, y: o.y, t: ctl.now, i: st.full }; st.full++; st.bunch = null; SFX.pop();
        setQ(Array(st.full).fill(st.f.b).join(" + ")); speak(`${st.full} ori ${st.f.b}`); if (st.full === st.f.a) st.wait(1300, () => {});
        return;
      }
      if (!st.q) ask(st, st.f);
      ctl.hint(`${Array(st.f.a).fill(st.f.b).join(" + ")}`);
      if (quiz(st, b)) st.wait(1700, () => { st.f = null; st.q = null; });
    },
    draw(b, st) {
      if (!st.f) return;
      const n = st.f.a, bw = Math.min(120, W * .72 / n), gap = bw * 1.12, y = H - 128, xs = i => W / 2 + (i - (n - 1) / 2) * gap, c = Math.min(5, st.f.b), a = Math.min(22, bw * .8 / c);
      const apples = (x, y0, sz, col) => { for (let i = 0; i < st.f.b; i++) spr(ctx, "apple", x + (i % col - (Math.min(col, st.f.b) - 1) / 2) * sz, y0 - Math.floor(i / col) * sz, sz * 1.1); };
      for (let i = 0; i < n; i++) {
        const x = xs(i), fl = st.fly && st.fly.i === i ? (ctl.now - st.fly.t) / 450 : 1;
        if (i < st.full && fl >= 1) apples(x, y - 6, a, c);
        ctx.save(); ctx.fillStyle = i < st.full ? "#c98f4a" : "rgba(201,143,74,.75)"; ctx.strokeStyle = "#8a5a22"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(x - bw / 2, y, bw, 44, 12); ctx.fill(); ctx.stroke(); ctx.restore();
        if (i < st.full) num(ctx, st.f.b, x, y + 21, 30);
        if (i < st.full && fl < 1) { const s = toScreen(st.fly); apples(s.x + (x - s.x) * fl, s.y + (y - s.y) * fl * fl, a + 6 * (1 - fl), c); }
      }
      if (st.bunch && st.bunch.x != null && st.full < n) { const o = st.bunch, s = toScreen(o), r = o.r * scale; pad(ctx, s.x, s.y, r, "rgba(255,255,255,.88)", "#e0641a"); const rows = Math.ceil(st.f.b / c), sz = r * 1.45 / Math.max(c, 3); apples(s.x, s.y + (rows - 1) * sz / 2, sz, c); }
      drawOpts(st);
    },
  },
  toba: {
    name: "Toba tablei", op: "x", color: "#ff5b5b", bg: "#ffdede", target: () => 20, beat: true,
    short: "Întâi bate toba care se aprinde și numără cu Bobo. Apoi alege singur toba cu numărul care urmează.",
    icon: `<image href="${IMG}drum.png" x="30" y="26" width="92" height="84"/><image href="${IMG}drum.png" x="184" y="26" width="92" height="84"/><g class="n" font-size="36"><text x="76" y="80">9</text><text x="230" y="80">12</text></g>`,
    update(b, st) {
      if (!st.n) {
        const t = M.mulTables(kid()).now, sc = n => { let s = 0; for (let i = 2; i <= 10; i++) s += kid().stats[M.keyOf("x", n, i)]?.box || 0; return s + Math.random(); };
        st.n = [...t].sort((a, b) => sc(a) - sc(b))[0]; st.i = 1; st.side = 0; speak(`Tabla lui ${st.n}. Bate toba și numără cu mine!`);
      }
      const learn = ctl.count < 10, i = st.i, v = i * st.n;
      if (!st.d) {
        st.side = learn ? 1 - st.side : (Math.random() * 2) | 0; st.d = [{}, {}]; st.ms = 0; st.tried = false;
        const bad = i === 1 ? v + 1 : any([v - 1, v + 1, v + st.n, v + 2].filter(x => x !== v && x !== (i - 1) * st.n));
        st.d[st.side].v = v; st.d[1 - st.side].v = learn ? null : bad;
      }
      setQ(learn ? `${i} × ${st.n} = <b>${v}</b>` : `${i} × ${st.n} = <b>?</b>`);
      const from = Math.max(1, i - 3); ctl.hint(Array.from({ length: i - from }, (_, k) => (from + k) * st.n).concat("…").join(", "));
      st.ms += ctl.dt * 1000;
      place(st, b, SPOTS.drums, .38).forEach((p, k) => Object.assign(st.d[k], p));
      const h = st.d.find(o => o.v != null && !o.bad && touch(o, b, "tap")); if (!h) return;
      const f = { op: "x", a: i, b: st.n }; h.hit = ctl.now; SFX.drum();
      if (h.v === v) {
        if (!learn && !st.tried) answer(f, true, st.ms);
        showQ(f, v); st.last = { ...h }; const p = beat.phase(); if (p < .2 || p > .8) ctl.say("În ritm!");
        ctl.rep(h, String(v)); st.i = i === 10 ? 1 : i + 1; st.wait(ctl.count === 10 ? 2600 : learn ? 260 : 650, () => { st.d = null; });
        if (ctl.count === 10) setTimeout(() => { if (phase === "go") speak("Acum singur! Alege toba care urmează."); }, 700);
      } else { h.bad = true; SFX.bad(); if (!st.tried) { st.tried = true; answer(f, false); } speak(`${i} ori ${st.n} fac ${v}`); ctl.hint(`${i} × ${st.n} = ${v}`); st.wait(1700, () => { st.d.forEach(o => { o.armed = false; }); }); }
    },
    draw(b, st) {
      if (!st.d) return;
      const p = beat.phase(), pulse = p < .3 ? 1 - p / .3 : 0;
      st.d.forEach((o, k) => {
        if (o.x == null) return; const s = toScreen(o), r = o.r * scale, age = o.hit ? ctl.now - o.hit : 1e9, off = o.v == null || o.bad, dy = age < 220 ? Math.sin(age / 220 * Math.PI) * r * .18 : 0;
        ctx.save(); ctx.globalAlpha = off ? .4 : 1; if (!off) { ctx.shadowColor = "#ffc93c"; ctx.shadowBlur = 16 + pulse * 34; }
        spr(ctx, "drum", s.x, s.y + dy, r * (2.1 + (off ? 0 : pulse * .08))); ctx.restore();
        if (o.v != null) num(ctx, o.v, s.x, s.y + dy + r * .1, r * .95);
      });
    },
  },
  ninja: {
    name: "Ninja înmulțirii", op: "x", color: "#ff5b5b", bg: "#ffe9b8",
    short: "Taie mărul cu răspunsul corect, cu o mișcare rapidă a mâinii.",
    target: () => ninjaReady() ? 0 : len(10),
    icon: `<image href="${IMG}apple.png" x="52" y="18" width="78" height="87"/><image href="${IMG}apple.png" x="178" y="18" width="78" height="87"/><g class="n" font-size="36"><text x="91" y="78">18</text><text x="217" y="78">24</text></g><path d="M160 110Q214 70 288 14" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/><path d="M160 110Q214 70 288 14" fill="none" stroke="#2f7cf6" stroke-width="4" stroke-linecap="round"/>`,
    update(b, st) {
      if (st.timed == null) { st.timed = target === 0; st.left = 60; }
      if (st.timed) {
        $("cntOf").textContent = `${Math.max(0, Math.ceil(st.left))} s`; $("counter").style.setProperty("--p", Math.max(0, st.left / 60));
        if (st.left <= 0) { const old = kid().best.ninja || 0; st.record = count > old; if (st.record) { kid().best.ninja = count; save(); } setPhase("done"); return; }
      }
      if (!st.q) ask(st, nextFact("x", st.timed ? f => M.known(kid().stats[M.keyOf("x", f.a, f.b)]) : null));
      ctl.hint(st.timed ? `Recordul tău: ${kid().best.ninja || 0}` : "Taie repede, ca un ninja!");
      if (quiz(st, b, "cut")) st.wait(st.timed ? 350 : 1100, () => { st.q = null; });
    },
    draw(b, st) {
      drawOpts(st, "apple");
      st.trail = (st.trail || []).filter(t => ctl.now - t.t < 160); st.trail.push({ t: ctl.now, h: b.hands.map(h => h.v > .35 ? toScreen(h) : null) });
      ctx.save(); ctx.lineCap = "round"; ctx.strokeStyle = "rgba(255,255,255,.9)";
      for (const i of [0, 1]) for (let k = 1; k < st.trail.length; k++) { const p = st.trail[k - 1].h[i], q = st.trail[k].h[i]; if (!p || !q) continue; ctx.lineWidth = 14 * k / st.trail.length; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
      ctx.restore();
    },
  },
};
Object.assign(GAMES, MICI);

// ============ Magie: 10 semne din degete, 10 magii ============
const uri = x => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(x);
const PIC = {}; const pic = (k, src) => { const im = PIC[k] = new Image(); im.src = uri(src()); };
for (const k of Object.keys(G.ART)) pic(k, () => G.ART[k]);
for (const k of Object.keys(G.SIGNS)) pic("sign_" + k, () => G.signSVG(k));
function put(k, x, y, size, o = {}) { const im = PIC[k]; if (!im.complete || !im.width) return; ctx.save(); ctx.globalAlpha *= o.a ?? 1; ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale((o.sx ?? 1) * (o.s ?? 1), o.s ?? 1); const q = size / Math.max(im.width, im.height); ctx.drawImage(im, -im.width * q / 2, -im.height * q / 2, im.width * q, im.height * q); ctx.restore(); }
// praful magic: fire aurii și steluțe; cele cu „home” zboară spre obiect
let dust = [];
const GOLD = ["#ffd23c", "#fff3b0", "#ffb52e", "#ff9ad5", "#a9e4ff", "#ffffff"], STAR = new Path2D(SHAPE_D.stea);
const sprinkle = (x, y, v, o = {}) => { if (dust.length < 700) { const a = rnd(0, 6.283); dust.push({ x, y, vx: Math.cos(a) * rnd(.2, 1) * v, vy: Math.sin(a) * rnd(.2, 1) * v, l: rnd(.5, 1.1), s: rnd(3, 7), c: any(GOLD), star: Math.random() < .35, r: rnd(0, 6), ...o }); } };
function drawDust(dt) {
  dust = dust.filter(d => (d.l -= dt) > 0);
  for (const d of dust) {
    if (d.home) { const dx = d.home.x - d.x, dy = d.home.y - d.y, q = Math.hypot(dx, dy) || 1; d.vx += (dx / q * 900 - dy / q * 420) * dt; d.vy += (dy / q * 900 + dx / q * 420) * dt; d.vx *= 1 - 1.6 * dt; d.vy *= 1 - 1.6 * dt; if (q < 40) d.l = Math.min(d.l, .12); } else d.vy += (d.g ?? 60) * dt;
    d.x += d.vx * dt; d.y += d.vy * dt; d.r += 3 * dt; const a = Math.min(1, d.l * 2.5);
    ctx.save(); ctx.translate(d.x, d.y); ctx.globalAlpha = a * .35; ctx.fillStyle = "#ffcf40"; ctx.beginPath(); ctx.arc(0, 0, d.s * 2, 0, 7); ctx.fill(); ctx.globalAlpha = a; ctx.fillStyle = d.c;
    if (d.star) { ctx.rotate(d.r); ctx.scale(d.s / 24, d.s / 24); ctx.strokeStyle = "rgba(140,84,0,.7)"; ctx.lineWidth = 7; ctx.stroke(STAR); ctx.fill(STAR); } else { ctx.beginPath(); ctx.arc(0, 0, d.s * .6, 0, 7); ctx.fill(); }
    ctx.restore();
  }
}
const stageAt = () => { const size = Math.min(H * .36, W * .62, 330); return { x: W / 2, y: H - 76 - size / 2, size }; };
const pop = t => { t = clamp(t, 0, 1); return 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2; };
const SHOW_SIGN = 20, HELP = 61;      // secunde: când apare poza semnului, când ajută Bobo
const TIPS = [4, 8, 12, 16, 20];
GAMES.magie = {
  name: "Micul magician", magic: true, color: "#8b5cf6", bg: "#2d2359", target: () => G.SPELLS.length,
  short: "Ascultă indiciul lui Bobo și fă semnul din degete. Dacă îl ții puțin, se întâmplă magia!",
  icon: `<image href="${uri(G.ART.joben)}" x="98" y="4" width="112" height="112"/><image href="${uri(G.signSVG("victorie"))}" x="26" y="18" width="70" height="84"/><image href="${uri(G.signSVG("palma"))}" x="210" y="18" width="78" height="84"/>${[[118, 24, .22], [156, 40, .34], [186, 20, .2], [140, 58, .16]].map(([x, y, k]) => `<path transform="translate(${x} ${y}) scale(${k})" d="${SHAPE_D.stea}" fill="#ffd23c"/>`).join("")}`,
  update(hands, st) {
    if (!st.queue) { const [one, two] = [false, true].map(t => M.shuffle(G.SPELLS.filter(s => G.needsTwo(s.sign) === t))); st.queue = [...one.splice(0, 3), ...M.shuffle([...one, ...two])]; }      // întâi trei semne ușoare, cu o mână
    if (!st.sp) { st.sp = st.queue.shift(); st.t = st.hold = 0; st.step = 0; st.changed = st.cast = 0; setQ(st.sp.name); ctl.hint(st.sp.clue); speak(`${st.sp.want} ${st.sp.clue}`); }
    const sp = st.sp; st.t += ctl.dt;
    if (st.step === 0 && st.t > SHOW_SIGN) { st.step = 1; speak(sp.how); }
    if (st.step === 1 && st.t > SHOW_SIGN + 15) { st.step = 2; speak(`Uită-te la poză. ${sp.how}`); }
    ctl.hint(st.step ? sp.how : sp.clue);
    const small = hands.length && Math.max(...hands.map(h => dist(h.p[0], h.p[9]))) < .055 * VW;
    if (st.t > 6 && ctl.now - (st.tip || 0) > 6000) { const t = small ? "Vino mai aproape!" : !hands.length ? "Arată-mi mâinile!" : G.needsTwo(sp.sign) && hands.length < 2 ? "Folosește amândouă mâinile!" : ""; if (t) { ctl.say(t, 2600); st.tip = ctl.now; } }
    if (st.t < 1.5) return;
    const help = st.t > HELP && hands.length, ok = G.matches(sp.sign, hands, clamp((st.t - SHOW_SIGN - 5) / 20, 0, 1)) || (help ? hands : null);
    if (ok) { st.hold += ctl.dt; st.at = { x: ok.reduce((a, h) => a + h.p[9].x, 0) / ok.length, y: ok.reduce((a, h) => a + h.p[9].y, 0) / ok.length }; } else st.hold = Math.max(0, st.hold - ctl.dt * 1.5);
    if (st.hold < db.hold) return;
    st.cast = ctl.now; st.hold = 0; ctl.hint("Abracadabra!"); speak(help ? "Te ajut eu! Abracadabra!" : "Abracadabra!"); [523, 587, 659, 784, 880, 1046, 1174, 1318, 1568].forEach((f, i) => setTimeout(() => tone([f], .22, "sine", 1, .13), i * 110));
    const alone = !st.step; micAnswer(!help);
    if (!help && !kid().magii.includes(sp.id)) { kid().magii.push(sp.id); save(); }
    st.wait(1500, () => {
      st.changed = ctl.now; setQ(sp.done); const o = stageAt();
      for (let i = 0; i < 130; i++) sprinkle(o.x, o.y, 620, { l: rnd(.8, 1.9), s: rnd(4, 12), star: i % 2 > 0, g: 160 });
      if (alone) session.stars++; ctl.rep(st.at, sp.done); if (alone) ctl.say("Ai ghicit fără poză! +1\u00a0★", 3000);
      st.wait(4200, () => { st.sp = null; });
    });
  },
  draw(hands, st) {
    const sp = st.sp; if (!sp) return; const o = stageAt(), now = ctl.now, c = st.changed ? (now - st.changed) / 1000 : 0, k = clamp(c / .8, 0, 1), z = o.size;
    if (sp.id === "noapte" && c) { ctx.save(); ctx.globalAlpha = .72 * k; ctx.fillStyle = "#111a4a"; ctx.fillRect(0, 0, W, H); ctx.fillStyle = "#fff"; for (let i = 0; i < 60; i++) { ctx.globalAlpha = k * (.5 + .5 * Math.sin(now / 300 + i * 1.7)); ctx.beginPath(); ctx.arc((i * 137.5) % W, (i * 89.3) % (H * .8), 1.5 + i % 3, 0, 7); ctx.fill(); } ctx.restore(); }
    // cercul de pe scenă
    ctx.save(); ctx.translate(o.x, o.y); const g = ctx.createRadialGradient(0, 0, z * .2, 0, 0, z * .68); g.addColorStop(0, "rgba(255,255,255,.96)"); g.addColorStop(.75, "rgba(236,226,255,.92)"); g.addColorStop(1, "rgba(180,150,255,0)"); ctx.globalAlpha = sp.id === "noapte" ? 1 - k : 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, z * .68, 0, 7); ctx.fill(); ctx.restore();
    const idle = st.cast ? 0 : Math.sin(now / 500) * z * .012, shake = st.cast && !c ? Math.sin(now / 22) * z * .02 : 0, x = o.x + shake, y = o.y + idle;
    if (sp.id === "iepure") {
      if (c) { ctx.save(); ctx.beginPath(); ctx.rect(x - z, y - z * 2, z * 2, z * 2 + z * .1); ctx.clip(); put("iepure", x, y + z * (.34 - .46 * pop(c / .9)) + Math.sin(now / 180) * z * .012, z); ctx.restore(); }
      put("joben", x, y, z);
      if (c) { ctx.save(); ctx.beginPath(); ctx.ellipse(x, y + z * .085, z * .24, z * .04, 0, 0, 7); ctx.rect(x - z, y - z * 2, z * 2, z * 2 + z * .085); ctx.clip(); put("iepure", x, y + z * (.34 - .46 * pop(c / .9)) + Math.sin(now / 180) * z * .012, z); ctx.restore(); }
    } else if (sp.id === "racheta") { const up = c * c * H * .55; put("racheta", x, y - up, z, { a: clamp(2.2 - c, 0, 1), s: clamp(1 - c * .22, .3, 1) }); if (c && c < 1.8) for (let i = 0; i < 4; i++) sprinkle(x + rnd(-20, 20), y - up + z * .45, 90, { g: 200 }); }
    else if (sp.id === "moneda") { if (c < .8) put("moneda", x, y, z, { sx: Math.cos(c * 22), s: 1 - k, a: 1 - k * .6 }); else if (c) { ctx.save(); ctx.globalAlpha = clamp((c - .8) * 2, 0, 1); num(ctx, "Puf!", x, y, z * .28, "#8b5cf6", "#fff"); ctx.restore(); } }
    else if (sp.kind === "culoare") { const j = c ? 1 + .14 * Math.sin(Math.min(c / .7, 1) * Math.PI) : 1; put(sp.from, x, y, z, { a: sp.id === "noapte" ? 1 - k : 1, s: j }); if (c) put(sp.to, x, y, z, { a: k, s: j }); }
    else if (sp.id === "casa") { put("deal", x, y, z); if (c) { ctx.save(); ctx.translate(x, y + z * .4); ctx.scale(pop(c / .7), pop(c / .7)); put("casa", 0, -z * .4, z); ctx.restore(); } }
    else { if (c < .35) put(sp.from, x, y, z, { s: 1 - c / .35, rot: c * 14 }); if (c > .3) put(sp.to, x, y - (sp.id === "omida" ? Math.sin(now / 350) * z * .06 : 0), z, { s: Math.max(.01, pop((c - .3) / .7)), rot: (1 - clamp((c - .3) / .7, 0, 1)) * -3, sx: sp.id === "omida" ? .8 + .2 * Math.sin(now / 110) : 1 }); }
    if (c && c < .5) { ctx.save(); ctx.globalAlpha = (1 - c * 2) * .85; ctx.fillStyle = "#fff8d6"; ctx.beginPath(); ctx.arc(o.x, o.y, z * (.3 + c * 1.3), 0, 7); ctx.fill(); ctx.restore(); }
    if (c && c < 3 && Math.random() < .6) sprinkle(o.x + rnd(-z, z) * .6, o.y + rnd(-z, z) * .5, 40, { g: -60 });
    // mâinile: vârfurile degetelor strălucesc
    for (const h of hands) {
      const S = dist(h.p[0], h.p[9]) * scale, q = h.p.map(toScreen);
      if (db.lines) { ctx.save(); ctx.strokeStyle = "rgba(255,255,255,.65)"; ctx.lineWidth = Math.max(3, S * .06); ctx.lineCap = "round"; for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], ...[5, 9, 13, 17].flatMap(m => [[0, m], [m, m + 1], [m + 1, m + 2], [m + 2, m + 3]])]) { ctx.beginPath(); ctx.moveTo(q[a].x, q[a].y); ctx.lineTo(q[b].x, q[b].y); ctx.stroke(); } ctx.restore(); }
      for (const t of TIPS) { ctx.fillStyle = "#ffd23c"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q[t].x, q[t].y, clamp(S * .08, 4, 11), 0, 7); ctx.fill(); ctx.stroke(); }
      const p = q[any(TIPS)]; if (Math.random() < (st.hold ? .9 : .3)) sprinkle(p.x, p.y, 60);
      if (st.cast && !c) for (let i = 0; i < 4; i++) { const v = q[any(TIPS)]; sprinkle(v.x, v.y, 220, { home: o, l: rnd(1, 1.7), s: rnd(3, 9) }); }
    }
    if (st.cast && !c && !hands.length && st.at) { const v = toScreen(st.at); for (let i = 0; i < 6; i++) sprinkle(v.x, v.y, 260, { home: o, l: 1.5 }); }
    if (st.hold > 0 && st.at) { const v = toScreen(st.at); ring(ctx, v.x, v.y, Math.max(46, H * .1), st.hold / db.hold); }
    // poza semnului, după ce a trecut timpul de ghicit
    if (st.step && !st.cast) { const big = W > 900, s = big ? 190 : 118, a = pop((st.t - SHOW_SIGN) * 2), sx = big ? 126 : 76, sy = big ? H * .42 : $("q").getBoundingClientRect().bottom + 76; ctx.save(); ctx.translate(sx, sy); ctx.scale(Math.max(a, .01), Math.max(a, .01)); ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.strokeStyle = "#8b5cf6"; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-s * .58, -s * .58, s * 1.16, s * 1.16, 24); ctx.fill(); ctx.stroke(); put("sign_" + sp.sign, 0, 0, s * .98); ctx.restore(); }
  },
};
const magic = () => !!GAMES[plan[0]]?.magic;

// ============ Modă: personajul copiază mișcările copilului și poartă hainele ============
// Pe imaginea din cameră nu se desenează haine: copilul se vede doar într-o oglindă mică.
const mk = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const fromScreen = p => ({ x: (W - p.x - ox) / scale, y: (p.y - oy) / scale });
const baseJ = (k = 1) => { const T = Math.min((H - 185) / 4.02, W / 3.5) * k, feet = H - 74 - Math.max(0, (H - 185 - T * 4.02) / 2); return D.standing(W / 2, feet - D.PROP.feet * T, T, performance.now() / 600); };
// articulațiile personajului, din corpul văzut de cameră (oglindite)
function dollJ(b, k = 1) {
  const J = baseJ(k); if (!b || !smooth) return J;
  const T = J.T, at = i => ({ x: smooth[i].x * VW, y: smooth[i].y * VH }), vis = i => (smooth[i].visibility ?? 1) > .4;
  const hang = (from, a, c, max) => { let x = -(c.x - a.x) / b.T, y = (c.y - a.y) / b.T; const l = Math.hypot(x, y) || 1, f = Math.min(1, max / l); return { x: from.x + x * f * T, y: from.y + y * f * T }; };
  // ca în oglindă: mâna stângă a copilului mișcă brațul din stânga ecranului
  for (const [me, S0, E, WR, H0, K, A] of [["l", 11, 13, 15, 23, 25, 27], ["r", 12, 14, 16, 24, 26, 28]]) {
    if (vis(E)) J[me + "e"] = hang(J[me + "s"], at(S0), at(E), D.PROP.arm); if (vis(WR) && vis(E)) J[me + "w"] = hang(J[me + "e"], at(E), at(WR), D.PROP.arm);
    if (vis(K) && smooth[K].y < 1) { J[me + "k"] = hang(J[me + "h"], at(H0), at(K), D.PROP.thigh); if (vis(A) && smooth[A].y < 1) J[me + "a"] = hang(J[me + "k"], at(K), at(A), D.PROP.shin); else J[me + "a"] = { x: J[me + "k"].x, y: J[me + "k"].y + D.PROP.shin * T }; }
  }
  J.yaw = clamp(-(b.nose.x - (at(7).x + at(8).x) / 2) / b.T * 5, -.9, .9) * (vis(7) && vis(8) ? 1 : 0);
  const e1 = at(7), e2 = at(8); if (vis(7) && vis(8)) J.tilt = clamp(-Math.atan2(e1.y - e2.y, Math.abs(e1.x - e2.x) || 1), -.5, .5);
  return J;
}
const palm = (e, w, T) => { const l = dist(e, w) || 1, k = Math.min(D.PROP.palm * T / l, .32); return { x: w.x + (w.x - e.x) * k, y: w.y + (w.y - e.y) * k }; };
// cât de mult vine mâna spre ecran (estimat din adâncimea dată de model), în lungimi de trunchi
const reach = (b, i) => { const s = smooth[i ? 12 : 11], w = smooth[i ? 16 : 15]; return ((s.z || 0) - (w.z || 0)) * VW / b.T; };
function dressBody(b, st) {
  const J = st.J = dollJ(b), hands = [[J.le, J.lw, "lw"], [J.re, J.rw, "rw"]].map(([e, w, k], i) => ({ ...palm(e, w, J.T), v: b[k].v, z: reach(b, i) }));
  st.push = hands.map((h, i) => { const o = st.zs?.[i] ?? h.z; return h.z - o > .5; });              // împins repede spre ecran
  st.zs = hands.map((h, i) => { const o = st.zs?.[i] ?? h.z; return o + (h.z - o) * Math.min(1, ctl.dt * 2.5); });
  return st.fb = { T: J.T, hands };
}
const RACK = [[-1.08, -.9], [1.08, -.9], [-1.38, -.17], [1.38, -.17], [-1.3, .58], [1.3, .58]];
const rackAt = J => { const x = (J.ls.x + J.rs.x) / 2, y0 = (J.ls.y + J.rs.y) / 2, y = Math.max(y0, 106 + J.T * 1.24); return RACK.map(([a, b]) => ({ x: x + a * J.T, y: y + b * J.T, r: J.T * .34 })); };
function drawRack(st) {
  for (const o of st.rack || []) {
    const on = o.t > 0, r = o.r * (on ? 1.12 : 1) * pop((ctl.now - o.born) / 350); if (r <= 0) continue;
    if (o.id) { pad(ctx, o.x, o.y, r, o.gone ? "#d5dae6" : kid2(st)[D.ITEMS[o.id].cat] === o.id ? "#fff1b8" : "#ffffff", kid2(st)[D.ITEMS[o.id].cat] === o.id ? "#ffb400" : "#e2589a"); ctx.save(); if (o.gone) ctx.globalAlpha = .3; const z = r * 1.42; const im = D.icon(o.id); if (im.complete && im.width) ctx.drawImage(im, o.x - z / 2, o.y - z / 2, z, z); ctx.restore(); }
    else {
      pad(ctx, o.x, o.y, r, o.act === "next" ? "#1d8a55" : "#7445e6"); ctx.save(); ctx.translate(o.x, o.y); ctx.strokeStyle = "#fff"; ctx.lineWidth = r * .17; ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath();
      if (o.act === "next") { ctx.moveTo(-r * .42, 0); ctx.lineTo(r * .42, 0); ctx.moveTo(r * .1, -r * .34); ctx.lineTo(r * .44, 0); ctx.lineTo(r * .1, r * .34); } else { ctx.arc(0, 0, r * .4, -.6, 4.4); ctx.moveTo(r * .06, -r * .62); ctx.lineTo(-r * .14, -r * .38); ctx.lineTo(r * .14, -r * .2); }
      ctx.stroke(); ctx.restore(); num(ctx, o.act === "next" ? "Mai departe" : "Altele", clamp(o.x, 40, W - 62), o.y + r + 15, 19);
    }
    ring(ctx, o.x, o.y, r + 7, (o.t || 0) / db.hold);
  }
}
const skinOf = () => kid().skin + (kid().who === "m" ? 4 : 0);      // în 3D, pielea spune și ce personaj e
const kid2 = st => st.look || kid().look;
let D3 = null;                                  // motorul 3D se încarcă doar când e nevoie de el
const load3D = async () => { D3 ||= await import("./moda3d.js?v=10"); await D3.load(); return D3; };
const me = (c, J, look, o = {}) => D3?.draw(c, J, look, { skin: skinOf(), w: W, h: H, ...o });
const drawMe = st => me(ctx, st.J || dollJ(body), kid2(st), { blink: ctl.now % 3400 < 130 });
// portret pentru album: doar personajul, nu imaginea din cameră
const portrait = (look, skin, j, w = 300, h = 400) => { const c = mk(w, h), x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, h), k = any([["#ffe3ec", "#f3b6c9"], ["#dff0ff", "#a9cdf0"], ["#fff2cf", "#f2cf8a"], ["#ebe3ff", "#c3b0f2"]]); g.addColorStop(0, k[0]); g.addColorStop(1, k[1]); x.fillStyle = g; x.fillRect(0, 0, w, h); D3.draw(x, liveJ(j, w / 2, h * .27, h * .225), look, { skin, w, h, d: 1 }); return c.toDataURL("image/jpeg", .85); };
const drawPalms = st => { for (const h of st.fb?.hands || []) if (h.v > .35) { const r = st.fb.T * (.11 + clamp(h.z, 0, 1.2) * .06); ctx.save(); ctx.globalAlpha = .9; ctx.strokeStyle = "#1d2a44"; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(h.x, h.y, r + 4, 0, 7); ctx.stroke(); ctx.strokeStyle = "#ffc93c"; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); } };
const hang2 = (J, items) => { D3?.ensure(items.map(i => i.id)).catch(() => {}); return rackAt(J).map((p, i) => items[i] && { ...p, ...items[i], born: ctl.now + i * 60, t: 0 }).filter(Boolean); };
const snapJ = J => { const c = { x: (J.ls.x + J.rs.x) / 2, y: (J.ls.y + J.rs.y) / 2 }, o = { tilt: +(J.tilt || 0).toFixed(2) }; for (const k in J) if (J[k]?.x != null) o[k] = [+((J[k].x - c.x) / J.T).toFixed(2), +((J[k].y - c.y) / J.T).toFixed(2)]; return o; };
const liveJ = (o, x, y, T) => { const J = { T, tilt: o.tilt }; for (const k in o) if (k !== "tilt") J[k] = { x: x + o[k][0] * T, y: y + o[k][1] * T }; return J; };
const shutter = st => { st.flash = ctl.now; tone([1900, 900], .05, "square", .7, .15); };
const drawFlash = st => { const a = 1 - (ctl.now - (st.flash || -1e4)) / 450; if (a > 0) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H); ctx.restore(); } };
// poza: numără 3, 2, 1, apoi păstrează hainele și poziția personajului, nu imaginea din cameră
function photo(st, keep, then) {
  if (!st.shot) { st.shot = ctl.now + 4200; st.rack = []; setQ("Fă o poză ca la modă!"); ctl.hint("Alege o poziție și ține-o."); speak("Gata! Fă o poziție ca la modă. Trei, doi, unu!"); }
  if (ctl.now < st.shot) return;
  st.shot = 0; shutter(st); if (keep) { kid().album = [{ look: { ...kid2(st) }, skin: skinOf(), j: snapJ(st.J), img: portrait(kid2(st), skinOf(), snapJ(st.J)) }, ...kid().album].slice(0, 12); save(); } then();
}
const drawCount = st => { if (st.shot) { const n = Math.ceil((st.shot - ctl.now) / 1000); if (n >= 1 && n <= 3) num(ctx, n, W / 2, H * .3, Math.min(W, H) * .26, "#ffc93c"); } };
const WOW = ["Super stil!", "Foarte cool!", "Ce frumos!", "Wow!"];
const ORDER = ["hair", "dress", "top", "bottom", "shoes", "hat", "glasses", "bag"];
const chest = st => fromScreen({ x: (st.J.ls.x + st.J.rs.x) / 2, y: st.J.ls.y });
// fundalurile; cabina de probă și podiumul sunt randate în Blender
const BG = {}; const bgPic = k => { if (!BG[k]) { BG[k] = new Image(); BG[k].src = `3d/i/bg_${k}.webp`; } return BG[k].complete && BG[k].width ? BG[k] : null; };
function room(kind) {
  const im = (kind === "dulap" || kind === "podium") && bgPic(kind);
  if (im) { const k = Math.max(W / im.width, H / im.height); ctx.drawImage(im, (W - im.width * k) / 2, H - im.height * k, im.width * k, im.height * k); return; }
  const f = H - 82 - (H > W ? H * .09 : 34), box = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  if (kind === "podium") {
    box("#241a4d", 0, 0, W, H); for (const [x, c] of [[.12, "#ff8cc3"], [.5, "#ffe99a"], [.88, "#8fd0ff"]]) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c); g.addColorStop(1, "rgba(255,255,255,0)"); ctx.save(); ctx.globalAlpha = .38; ctx.fillStyle = g; const d = Math.sin(performance.now() / 1100 + x * 9) * W * .08; ctx.beginPath(); ctx.moveTo(W * x - 14, 0); ctx.lineTo(W * x + 14, 0); ctx.lineTo(W / 2 + d + W * .2, H); ctx.lineTo(W / 2 + d - W * .2, H); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = "#efe6ff"; ctx.beginPath(); ctx.moveTo(W * .4, H * .5); ctx.lineTo(W * .6, H * .5); ctx.lineTo(W * .82, H); ctx.lineTo(W * .18, H); ctx.fill(); for (let i = 0; i < 7; i++) { const t = (i / 7) ** 1.4, y = H * (.52 + t * .46); for (const d of [-1, 1]) { ctx.fillStyle = (i + Math.floor(performance.now() / 300)) % 2 ? "#ffc93c" : "#ff8cc3"; ctx.beginPath(); ctx.arc(W / 2 + d * W * (.1 + t * .21), y, 4 + t * 7, 0, 7); ctx.fill(); } }
    return;
  }
  const O = { ploaie: ["#8fa6c4", "#6d9a6a"], iarna: ["#bcdcf5", "#ffffff"], plaja: ["#7fd4ff", "#f7dda0"], petrecere: ["#6a45c9", "#3f2a86"], sport: ["#a9e4ff", "#5cbf6b"], strada: ["#c9dcf2", "#8a93a8"] }[kind];
  if (!O) {
    box("#ffd9e7", 0, 0, W, f); for (let x = 0; x < W; x += 72) box("#ffcfe0", x, 0, 36, f); box("#c98f60", 0, f, W, H - f); box("#fff", 0, f - 12, W, 12);
    if (W > 760) for (const d of [0, 1]) { const w = Math.min(W * .17, 230), x = d ? W - w - 18 : 18, y = H * .16; box("#8a5636", x, y, w, f - y); box("#5b3622", x + 12, y + 12, w - 24, f - y - 24); box("#d9b48a", x + 12, y + 40, w - 24, 6); for (let i = 0; i < 5; i++) { ctx.fillStyle = COLS[(i + d * 2) % 6]; ctx.beginPath(); ctx.roundRect(x + 20 + i * (w - 40) / 5, y + 46, (w - 40) / 5 - 5, (f - y) * (.42 + (i % 3) * .06), 7); ctx.fill(); } }
    ctx.fillStyle = "#ffc93c"; ctx.beginPath(); ctx.ellipse(W / 2, f - H * .36, Math.min(W * .3, H * .32), H * .41, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#eaf6ff"; ctx.beginPath(); ctx.ellipse(W / 2, f - H * .36, Math.min(W * .3, H * .32) - 12, H * .41 - 12, 0, 0, 7); ctx.fill(); box("#c98f60", 0, f, W, H - f); return;
  }
  box(O[0], 0, 0, W, H); box(O[1], 0, f - H * .1, W, H); const n = performance.now();
  if (kind === "plaja") { box("#3aa7e0", 0, f - H * .24, W, H * .14); ctx.fillStyle = "#ffd23c"; ctx.beginPath(); ctx.arc(W * .13, H * .2, 46, 0, 7); ctx.fill(); }
  if (kind === "strada") for (let i = 0; i < 9; i++) { const h = H * (.3 + (i * 37 % 30) / 100), x = i * W / 9; box(["#7f8fb3", "#95a4c6", "#6f7fa5"][i % 3], x, f - H * .1 - h, W / 9 + 1, h); for (let y = 14; y < h - 20; y += 34) for (let k = 0; k < 3; k++) box((i + k + y) % 5 ? "#ffe9a8" : "#5a688c", x + W / 9 * (.16 + k * .27), f - H * .1 - h + y, W / 9 * .14, 16); }
  if (kind === "sport") { ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(W / 2, f + 10, W * .34, H * .08, 0, 0, 7); ctx.stroke(); }
  if (kind === "petrecere") for (let i = 0; i < 13; i++) { ctx.fillStyle = COLS[i % 6]; const x = i * W / 12, y = H * .02 + Math.sin(i / 12 * Math.PI * 3) ** 2 * 30; ctx.beginPath(); ctx.moveTo(x - 24, y); ctx.lineTo(x + 24, y); ctx.lineTo(x, y + 44); ctx.fill(); }
  if (kind === "ploaie") { ctx.strokeStyle = "rgba(235,245,255,.75)"; ctx.lineWidth = 3; for (let i = 0; i < 80; i++) { const x = (i * 137.5) % W, y = (i * 91 + n * .75) % (H + 40) - 20; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 20); ctx.stroke(); } }
  if (kind === "iarna") { ctx.fillStyle = "#fff"; for (let i = 0; i < 80; i++) { ctx.beginPath(); ctx.arc((i * 137.5 + Math.sin(n / 900 + i) * 20 + W) % W, (i * 91 + n * .07) % (H + 20) - 10, 3 + i % 4, 0, 7); ctx.fill(); } }
}
// oglinda mică, cu imaginea din cameră
function mirror() {
  const w = Math.min(W * .24, 210), h = w * VH / VW, x = W - w - 14, y = H - h - 14; ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.save(); ctx.clip(); ctx.fillStyle = "#1d2a44"; ctx.fillRect(x, y, w, h);
  if (!DEMO && video.readyState >= 2) { ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.drawImage(video, 0, 0, w, h); } ctx.restore(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 5; ctx.stroke(); ctx.restore();
}
const cover = n => `<image href="3d/i/c${n}.webp" width="306" height="120" preserveAspectRatio="xMidYMid slice"/>`;
// ---------- Întâi alegi personajul: fată sau băiat ----------
const CARDS = {};
async function dressCards() {
  await D3.ensure(["f", "m"].flatMap(w => Object.values(D.preview(kid(), w))));
  for (const w of ["f", "m"]) { const c = CARDS[w] = mk(420, 760), T = 172; D3.draw(c.getContext("2d"), D.standing(210, 722 - D.PROP.feet * T, T), D.preview(kid(), w), { skin: kid().skin + (w === "m" ? 4 : 0), w: 420, h: 760, d: 1 }); }
}
const whoAt = J => { const x = (J.ls.x + J.rs.x) / 2, y = (J.ls.y + J.rs.y) / 2, d = Math.min(J.T * 1.22, W * .25); return ["f", "m"].map((id, i) => ({ id, x: x + (i ? d : -d), y: y + J.T * .15, r: Math.min(J.T * .72, W * .2) })); };
const cardBox = o => { const h = Math.min(H - 250, o.r * 4.3), w = Math.min(h * .6, W * .46); return { w, h: w / .6, x: o.x - w / 2, y: (H - w / .6) / 2 + 16 }; };
function pickWho(o, st) {
  if (st.got) return; st.got = o.id; D.become(kid(), o.id); save(); SFX.good(); speak(D.WHO[o.id].say); ctl.say(any(WOW)); const c = cardBox(o); for (let i = 0; i < 60; i++) sprinkle(o.x, c.y + c.h * .4, 460);
  st.wait(1300, () => { session.who = true; st.who = null; });
}
function chooseWho(b, st) {
  const fb = dressBody(b, st), at = whoAt(st.J); if (!st.who) { st.who = at; setQ("Alege personajul!"); ctl.hint("Ține mâna pe fată sau pe băiat."); speak("Alege personajul! Vrei fata sau băiatul?"); }
  st.who.forEach((o, i) => Object.assign(o, at[i])); const o = st.who.find(o => touch(o, fb)); if (o) pickWho(o, st);
}
function drawWho(st) {
  const L = st.who || whoAt(baseJ()); for (const o of L) {
    const c = cardBox(o), on = st.got === o.id, z = on ? 1.05 : o.t > 0 ? 1.03 : 1, im = CARDS[o.id]; ctx.save(); ctx.translate(o.x, c.y + c.h / 2); ctx.scale(z, z); if (st.got && !on) ctx.globalAlpha = .35;
    ctx.fillStyle = "rgba(255,255,255,.94)"; ctx.strokeStyle = on || o.t > 0 ? "#ffb400" : o.id === "m" ? "#2f7cf6" : "#e2589a"; ctx.lineWidth = on ? 12 : 8; ctx.beginPath(); ctx.roundRect(-c.w / 2, -c.h / 2, c.w, c.h, 28); ctx.fill(); ctx.stroke();
    if (im) { const h = c.h * .86, w = h * im.width / im.height; ctx.save(); ctx.clip(); ctx.drawImage(im, -w / 2, -c.h / 2 + 2, w, h); ctx.restore(); } num(ctx, D.WHO[o.id].name, 0, c.h / 2 - c.h * .075, c.h * .085, "#1d2a44", null); ctx.restore();
    if (!st.got) ring(ctx, o.x, c.y + c.h * .4, Math.min(c.w * .42, 90), (o.t || 0) / db.hold);
  }
  if (st.J) drawPalms(st);
}
// merge și cu degetul sau cu mouse-ul
$("view").addEventListener("click", e => { if (stylish() && phase === "go" && !session.who && !st.pause) { const o = (st.who || []).find(o => { const c = cardBox(o); return e.clientX > c.x && e.clientX < c.x + c.w && e.clientY > c.y && e.clientY < c.y + c.h; }); if (o) pickWho(o, st); } });
const MODA = {
  garderoba: {
    name: "Garderoba", style: true, color: "#e2589a", bg: "#ffd9e7", target: () => ORDER.length + 1, short: "Alegi fata sau băiatul, apoi hainele și accesoriile: ține mâna pe ele sau împinge palma spre ecran. La final faci o poză.",
    icon: cover(1),
    bg2: () => "dulap",
    update(b, st) {
      const fb = dressBody(b, st); if (st.shot || st.at >= ORDER.length) return photo(st, true, () => { ctl.rep(chest(st), "Ce poză frumoasă!"); st.wait(2600, () => {}); });
      const show = say => { const c = D.CATS.find(x => x.id === ORDER[st.at]), boy = kid().who === "m", ask = boy && c.askM || c.ask, l = D.byCat(c.id, kid().who).slice(st.page * 4, st.page * 4 + 4); st.pages = Math.ceil(D.byCat(c.id, kid().who).length / 4); setQ(ask); ctl.hint(c.id === "dress" ? `Vrei ${boy ? "tricou și pantaloni" : "pantaloni sau fustă"}? Alege „Mai departe”.` : (c.id === "top" || c.id === "bottom") && !boy ? "Tricoul merge cu pantaloni sau cu fustă." : ""); if (say) speak(ask); st.rack = hang2(st.J, [...l.map(id => ({ id })), { act: "more" }, { act: "next" }]); };
      if (st.at == null) { st.at = st.page = 0; show(true); }
      const J = rackAt(st.J); st.rack.forEach((o, i) => Object.assign(o, J[i]));
      for (const o of st.rack) {
        const pushed = o.armed && o.id && fb.hands.some((h, i) => st.push[i] && h.v > .35 && dist(h, o) < o.r * 1.1), ok = touch(o, fb) || pushed; if (!ok) continue;
        o.t = 0; o.armed = false;
        if (o.id) { const c = D.ITEMS[o.id].cat; kid().look = D.wear(kid().look, o.id); save(); const on = kid().look[c] === o.id; SFX.pop(); if (on) { speak(`${D.ITEMS[o.id].name}! ${any(WOW)}`); ctl.say(any(WOW)); for (let i = 0; i < 40; i++) sprinkle(W / 2, st.J.ls.y + st.J.T * .6, 420); } else speak("L-am pus înapoi în dulap."); }
        else if (o.act === "more") { st.page = (st.page + 1) % st.pages; SFX.tick(); show(); }
        else { const skip = ORDER[st.at] === "dress" && kid().look.dress; st.at += skip ? 3 : 1; count += skip ? 3 : 1; $("cnt").textContent = count; $("counter").style.setProperty("--p", count / target); st.page = 0; SFX.good(); if (st.at < ORDER.length) show(true); }
        break;
      }
    },
    draw(b, st) { drawMe(st); drawRack(st); drawPalms(st); drawCount(st); drawFlash(st); },
  },
  stilist: {
    name: "Stilistul", style: true, color: "#f08a24", bg: "#bcdcf5", target: () => [3, 4, 6][db.len], short: "Plouă, ninge sau mergi la petrecere? Găsește cele 3 lucruri potrivite.",
    icon: cover(2),
    bg2: st => st.tag || "strada",
    update(b, st) {
      const fb = dressBody(b, st);
      if (st.found === 3) return photo(st, false, () => { round.n++; if (!st.miss) round.ok++; ctl.rep(chest(st), `${any(WOW)} Acum ești gata!`); st.wait(2400, () => { st.rq = null; }); });
      if (!st.rq) { st.bag2 = st.bag2?.length ? st.bag2 : M.shuffle(D.REQUESTS); st.rq = st.bag2.pop(); st.tag = st.rq.tag; st.look = { hair: kid().look.hair }; st.found = st.miss = 0; const o = D.options(st.rq.tag, kid().who); st.good = o.good; st.rack = hang2(st.J, o.all.map(id => ({ id }))); setQ(st.rq.title); speak(st.rq.say); }
      ctl.hint(`Găsește 3 lucruri potrivite: ${st.found} din 3`);
      const J = rackAt(st.J); st.rack.forEach((o, i) => Object.assign(o, J[i]));
      for (const o of st.rack) {
        if (o.gone || !touch(o, fb)) continue; const it = D.ITEMS[o.id]; o.gone = true; o.t = 0;
        if (st.good.includes(o.id)) { st.look = D.wear(st.look, o.id); st.found++; SFX.good(); speak(`${it.name}! Da!`); for (let i = 0; i < 40; i++) sprinkle(o.x, o.y, 420); }
        else { st.miss++; SFX.bad(); speak(`${it.name}? Nu se potrivește ${st.rq.no}. Mai caută!`); ctl.say("Mai caută!"); }
        break;
      }
    },
    draw(b, st) { drawMe(st); drawRack(st); drawPalms(st); drawCount(st); drawFlash(st); },
  },
  podium: {
    name: "Podiumul", style: true, color: "#7445e6", bg: "#241a4d", target: () => [6, 8, 12][db.len], short: "Prezintă hainele tale: vino spre ecran, mergi înapoi și fă pozele arătate.",
    icon: cover(3),
    bg2: () => "podium",
    poses: [
      { id: "near", say: "Vino spre mine!", ok: (b, k) => k > 1.2 }, { id: "far", say: "Mergi înapoi!", ok: (b, k) => k < .98 },
      { id: "up", say: "Mâinile sus!", arms: [[-.6, -.45, -.62, -1.05], [.6, -.45, .62, -1.05]], ok: b => b.hands.every(h => h.v > .35 && h.y < b.nose.y) },
      { id: "wide", say: "Brațele întinse, ca un avion!", arms: [[-.85, .02, -1.35, 0], [.85, .02, 1.35, 0]], ok: b => b.hands.every(h => h.v > .35 && Math.abs(h.x - b.sh.x) > .95 * b.T && Math.abs(h.y - b.sh.y) < .45 * b.T) },
      { id: "hips", say: "Mâinile în șold!", arms: [[-.85, .5, -.4, .9], [.85, .5, .4, .9]], ok: b => [[b.lw, b.lh, 13], [b.rw, b.rh, 14]].every(([w, h, e]) => dist(w, h) < .42 * b.T && Math.abs(smooth[e].x * VW - b.sh.x) > .5 * b.T) },
      { id: "one", say: "Salută publicul cu o mână sus!", arms: [[-.62, .5, -.7, 1], [.6, -.45, .72, -1.05]], ok: b => b.hands.filter(h => h.v > .35 && h.y < b.nose.y).length === 1 },
    ],
    update(b, st) {
      if (!st.ref) st.ref = b.T; st.k = b.T / st.ref; st.J = dollJ(b, .82 * clamp(st.k, .8, 1.25));
      if (!st.look) st.look = Object.keys(kid().look).length > 2 ? { ...kid().look } : { hair: kid().look.hair, top: "t2", bottom: "b1", shoes: "s1", glasses: "g1" };
      if (!st.p) { const L = this.poses, rest = L.slice(2).filter(p => p.id !== st.last); st.p = st.near ? L[1] : count % 3 === 0 ? L[0] : any(rest); st.last = st.p.id; st.near = st.p.id === "near"; st.t = st.hold = 0; setQ(st.p.say); speak(st.p.say); }
      st.t += ctl.dt; if (st.t < 1) return; const ok = st.p.ok(b, st.k); st.hold = ok ? st.hold + ctl.dt : Math.max(0, st.hold - ctl.dt); const help = st.t > 22;
      ctl.hint(st.t > 10 && st.p.id === "near" ? "Încă un pas spre ecran!" : st.t > 10 && st.p.id === "far" ? "Încă un pas înapoi!" : "");
      if (st.hold < .7 && !help) return;
      round.n++; if (!help) round.ok++; shutter(st); ctl.rep(chest(st), help ? "Mergem mai departe!" : any(WOW)); st.wait(1700, () => { st.p = null; });
    },
    draw(b, st) {
      drawMe(st);
      if (st.p && !st.pause) {      // poza de copiat
        const s = W > 760 ? 190 : 116, x = W > 760 ? 34 : 10, y = W > 760 ? H * .28 : $("q").getBoundingClientRect().bottom + 8; ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.beginPath(); ctx.roundRect(x, y, s, s * 1.15, 22); ctx.fill(); ctx.strokeStyle = "#ffc93c"; ctx.lineWidth = 6; ctx.stroke();
        // modelul de copiat, randat o singură dată
        const key = st.p.id + Object.values(st.look).join(); if (st.miniKey !== key) {
          const c = st.mini = mk(380, 437), x2 = c.getContext("2d"), one = (cx, T, a) => { const J = D.standing(cx, 190 - T * .75, T); if (a) [["l", a[0]], ["r", a[1]]].forEach(([k, v]) => { J[k + "e"] = { x: cx + v[0] * T, y: J.ls.y + v[1] * T }; J[k + "w"] = { x: cx + v[2] * T, y: J.ls.y + v[3] * T }; }); return me(x2, J, st.look, { w: 380, h: 437, d: 1 }); }, n = st.p.id === "near";
          const ok = st.p.arms ? one(190, 92, st.p.arms) : one(80, n ? 42 : 80) && one(280, n ? 80 : 42); if (ok) st.miniKey = key;
        }
        if (st.mini) ctx.drawImage(st.mini, x, y, s, s * 1.15);
        if (!st.p.arms) { ctx.save(); ctx.translate(x + s * .5, y + s * .12); ctx.strokeStyle = "#7445e6"; ctx.lineWidth = s * .05; ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(-s * .16, 0); ctx.lineTo(s * .16, 0); ctx.moveTo(s * .07, -s * .07); ctx.lineTo(s * .16, 0); ctx.lineTo(s * .07, s * .07); ctx.stroke(); ctx.restore(); }
        ring(ctx, W / 2, st.J.ls.y - st.J.T * .6, st.J.T * .75, st.hold / .7);
      }
      drawFlash(st);
    },
  },
};
Object.assign(GAMES, MODA);

// ============ Superputeri: un oraș 3D în care toate puterile merg oricând ============
let C3 = null;
const loadCity = async () => { await load3D(); C3 ||= await import("./oras3d.js?v=9"); await C3.load(D3); C3.world.boom = () => noise(.5, 500, .22, 90); C3.world.onThud = () => noise(.22, 220, .3, 60); return C3; };
// zgomot filtrat: vânt, unde, bubuituri
function noise(dur, f0, vol = .2, f1 = f0) {
  try {
    audio = audio || new AudioContext(); const n = audio.sampleRate * dur | 0, b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 1.5;
    const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(), t = audio.currentTime; s.buffer = b; f.type = "lowpass"; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.value = vol; s.connect(f).connect(g).connect(audio.destination); s.start();
  } catch {}
}
const heroLook = () => { const l = kid().look; return l.dress || l.top || l.bottom ? l : { hair: l.hair || "r1", top: "t1", bottom: "b1", shoes: "s2" }; };
// eroul se vede din spate: brațul stâng al copilului e brațul stâng al eroului, tot în stânga ecranului
function heroJ(b) {
  const J = dollJ(b), T = J.T, cx = (J.ls.x + J.rs.x) / 2, cy = (J.ls.y + J.rs.y) / 2, o = D.standing(0, 0, 1), q = p => ({ x: -(p.x - cx) / T, y: (p.y - cy) / T });
  for (const [a, z] of [["l", "r"], ["r", "l"]]) for (const k of ["e", "w"]) o[a + k] = q(J[z + k]);
  o.yaw = -(J.yaw || 0); o.tilt = -(J.tilt || 0); return o;
}
const FIGS = {};
// omulețul care arată gestul: a și b sunt cele două momente
function figure(c, p, x, y, s, now) {
  const P = E.POWERS[p], k = .5 - .5 * Math.cos(now / (P.fast ? 170 : 480)), u = s * .27, e = k * k * (3 - 2 * k), hop = P.fx === "jump" ? -Math.max(0, Math.sin(now / 420)) * u * .55 : 0, cy = y - s * .1 + hop; c.save(); c.lineCap = c.lineJoin = "round";
  const line = (pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([a, b], i) => c[i ? "lineTo" : "moveTo"](x + a * u, cy + b * u)); c.stroke(); };
  c.fillStyle = "#e23b34"; c.beginPath(); c.moveTo(x - .36 * u, cy); c.lineTo(x + .36 * u, cy); c.lineTo(x + .62 * u, cy + 1.45 * u); c.lineTo(x - .62 * u, cy + 1.45 * u); c.fill();
  line([[-.2, .95], [-.26, 1.9]], u * .3, "#1d4f9f"); line([[.2, .95], [.26, 1.9]], u * .3, "#1d4f9f"); line([[0, .1], [0, .85]], u * .62, "#ffc23a"); c.fillStyle = "#e0a177"; c.beginPath(); c.arc(x, cy - .52 * u, u * .33, 0, 7); c.fill(); c.fillStyle = "#4b2f1d"; c.beginPath(); c.arc(x, cy - .58 * u, u * .34, Math.PI, 0); c.fill();
  [-1, 1].forEach((d, i) => { const m = P.a[i].map((v, j) => v + (P.b[i][j] - v) * e), big = P.fx === "push" ? 1 + e * 1.1 : 1; line([[d * .36, .08], [m[0], m[1]], [m[2], m[3]]], u * .22, "#ffc23a"); c.fillStyle = "#e0a177"; c.strokeStyle = "#1d2a44"; c.lineWidth = u * .05; c.beginPath(); c.arc(x + m[2] * u, cy + m[3] * u, u * .17 * big, 0, 7); c.fill(); c.stroke(); });
  if (P.fx === "push") { c.globalAlpha = 1 - e; c.strokeStyle = "#2fb7f0"; c.lineWidth = u * .1; c.beginPath(); c.arc(x, cy + .1 * u, u * (.6 + e * .9), 0, 7); c.stroke(); }
  c.restore();
}
const picture = p => { if (!FIGS[p]) { const c = mk(260, 260), at = { fly: 480 * Math.PI, jump: 420 * Math.PI / 2, fireworks: 170 * Math.PI }[p] ?? 480 * Math.PI; figure(c.getContext("2d"), p, 130, 118, 250, at); FIGS[p] = c.toDataURL(); } return FIGS[p]; };
const NICE = { push: "Bum!", grow: "Uriaș!", shrink: "Mic de tot!", lift: "Plutesc!", jump: "Hop, sus!", fly: "Zburăm!", night: "Noapte!", day: "Zi!", ice: "Ninge!", thaw: "S-a topit!", fireworks: "Artificii!" };
// citește gesturile și pornește puterile; rulează la fiecare imagine de la cameră
function heroMoves(b, st) {
  const w = C3.world, A = C3.act; st.g ||= new E.Gestures(); const hand = (h, i) => ({ x: -(h.x - b.sh.x) / b.T, y: (h.y - b.sh.y) / b.T, z: reach(b, i), v: h.v }), o = st.g.step(hand(b.hands[0], 0), hand(b.hands[1], 1), ctl.dt, w.mode);
  st.G = o; const air = w.mode === "fly" || w.mode === "land";
  if (w.mode === "ground" && jumped(st, b)) { st.g.stopSize(); o.size = null; A.jump(); noise(.7, 300, .25, 2400); }
  if (o.wings && (w.mode === "ground" || w.mode === "land" || w.mode === "jump")) { A.fly(); noise(.9, 400, .22, 1800); }
  A.size(o.size); A.lift(o.up && !air && w.mode !== "jump");
  for (const e of o.ev) {
    if (e === "push") { A.push(); noise(.45, 1800, .32, 160); }
    if (e === "sky") { w.nightTo ? A.day() : A.night(); tone(w.nightTo ? [784, 587, 440, 330] : [330, 440, 587, 784], .2, "sine", .7, .14); }
    if (e === "cross") { A.ice(!w.iceTo); tone([1568, 1976, 2349, 2637], .16, "sine", .5, .1); }
    if (e === "clap1") SFX.tick(); if (e === "clap") { A.fireworks(); tone([300, 1400], .3, "sine", 1, .1); }
    if (e === "down" && w.mode === "fly") { A.land(); speak("Aterizăm!"); }
  }
}
// ce s-a întâmplat de la ultima verificare
const happened = () => { const e = new Set(C3.world.ev); C3.world.ev.clear(); return e; };
function drawHero(b, st, dt) {
  const w = C3.world, live = phase === "go" && !st.pause; if (!live && w.size != null) C3.act.size(null);
  C3.draw(ctx, D3, heroJ(b), heroLook(), { w: W, h: H, dt, skin: skinOf(), blink: ctl.now % 3400 < 130, g: st.G });
  if (phase !== "go") return; if (st.G?.k > .12 && live) ring(ctx, W / 2, H * .42, Math.min(W, H) * .09, Math.min(1, st.G.k));
  const sd = w.star && live ? C3.starSide() : 0; if (Math.abs(sd) > (W > H ? .55 : .3)) { const q = Math.sign(sd), z = Math.min(W, H) * .07; ctx.save(); ctx.translate(W / 2 + q * (W / 2 - z * 1.6), H * .5); ctx.scale(q, 1); ctx.fillStyle = "#ffc93c"; ctx.strokeStyle = "#1d2a44"; ctx.lineWidth = 6; ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(z, 0); ctx.lineTo(-z * .5, -z); ctx.lineTo(-z * .1, 0); ctx.lineTo(-z * .5, z); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore(); }
  const p = st.card; if (!p || st.pause) return;      // cartonașul cu gestul
  const s = W > 760 ? 200 : 124, x = W > 760 ? 26 : 10, y = W > 760 ? H * .24 : $("q").getBoundingClientRect().bottom + 8; ctx.save(); ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.strokeStyle = "#ffc93c"; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(x, y, s, s * 1.2, 22); ctx.fill(); ctx.stroke(); figure(ctx, p, x + s / 2, y + s * .5, s * .95, ctl.now); ctx.restore(); num(ctx, E.POWERS[p].name, x + s / 2, y + s * 1.08, s * .115, "#1d2a44", null);
}
const EROI = {
  misiuni: {
    name: "Școala de eroi", hero: true, color: "#e23b34", bg: "#2b6fb5", target: () => E.MISSIONS.length, short: "10 misiuni prin oraș: înveți fiecare putere și ajuți orașul. Celelalte puteri merg și ele oricând.",
    icon: cover(4),
    update(b, st) {
      const w = C3.world; if (!st.on) { st.on = true; st.list = [...E.MISSIONS]; C3.reset(); }
      if (!st.m) {
        if (w.mode === "fly") C3.act.land(); if (w.mode !== "ground") { st.G = null; return; }
        const m = st.m = st.list.shift(); m.prep?.(C3); happened(); w.stars = 0; w.wantStar = !!m.stars; st.t = st.up2 = 0; st.g = null; st.card = m.p; st.helped = false; setQ(m.title); ctl.hint(E.POWERS[m.p].how); speak(`${m.say} ${E.POWERS[m.p].how}`);
      }
      heroMoves(b, st); const m = st.m, ev = happened(), e = m.ev || m.p; st.t += ctl.dt; if (w.lift) st.up2 += ctl.dt;
      if (m.stars) ctl.hint(w.mode === "fly" ? `Stele: ${w.stars} din ${m.stars}. Apleacă brațele ca să virezi.` : E.POWERS.fly.how);
      if (st.t > 16 && !st.again) { st.again = true; speak(E.POWERS[m.p].how); }
      const done = m.stars ? w.stars >= m.stars : e === "lift" ? st.up2 > 1.8 : e === "shrink" ? ev.has("shrink") && w.focus?.k < .6 : e === "grow" ? ev.has("grow") && w.focus?.k > 1.9 : ev.has(e), help = !done && st.t > (m.stars ? 100 : 45);
      if (!done && !help) return;
      if (help && !m.stars) { const A = C3.act; ({ push: () => A.push(), shrink: () => { w.focus.to = w.focus.base = .4; }, grow: () => { w.focus.to = w.focus.base = 2.6; }, jump: () => A.jump(), lift: () => A.lift(true), night: () => m.ev ? A.day() : A.night(), fireworks: () => A.fireworks(), ice: () => A.ice(true) })[m.p]?.(); speak("Te ajut eu!"); }
      micAnswer(done); w.wantStar = false; ctl.rep({ x: VW / 2, y: VH * .35 }, help ? "Te-am ajutat eu! Mergem mai departe." : m.ok); setQ(m.ok); st.wait(m.p === "fireworks" ? 4200 : 3000, () => { C3.act.lift(false); happened(); st.m = null; st.again = false; });
    },
    draw: drawHero,
  },
  oras: {
    name: "Orașul tău", hero: true, color: "#2f7cf6", bg: "#2b6fb5", target: () => [12, 20, 30][db.len], short: "Joacă liberă: zbori, împingi, mărești, faci noapte sau iarnă, când vrei tu. Primești câte o stea pentru fiecare putere și stelele prinse în zbor.",
    icon: cover(5),
    update(b, st) {
      const w = C3.world; if (!st.on) { st.on = true; st.seen = new Set(); C3.reset(); w.wantStar = true; st.ct = 0; speak("Orașul e al tău! Folosește ce putere vrei."); }
      heroMoves(b, st); st.ct += ctl.dt; if (st.said && ctl.now > st.said) { st.said = 0; }
      const L = Object.keys(E.POWERS), left = L.filter(p => !st.seen.has(p)); if (st.ct > 9 || !st.card || st.seen.has(st.card)) { st.ct = 0; const i = left.indexOf(st.card); st.card = left.length ? left[(i + 1) % left.length] : null; }
      if (!st.said) { setQ(w.mode === "fly" ? "Prinde stelele!" : "Ce putere folosești?"); ctl.hint(w.mode === "fly" ? "Apleacă brațele ca să virezi, lasă-le jos ca să aterizezi." : st.card ? E.POWERS[st.card].how : "Le știi pe toate! Zboară după stele."); }
      const got = t => { round.n++; round.ok++; ctl.rep({ x: VW / 2, y: VH * .35 }, t); };
      for (const e of happened()) { if (e === "star") got("O stea!"); else if (NICE[e]) { setQ(NICE[e]); st.said = ctl.now + 1600; const k = e === "day" ? "night" : e === "thaw" ? "ice" : e; if (!st.seen.has(k)) { st.seen.add(k); got(NICE[e]); } } }
      if (count >= target) st.wait(2600, () => {});
    },
    draw: drawHero,
  },
};
Object.assign(GAMES, EROI);
const heroic = () => !!GAMES[plan[0]]?.hero;
const stylish = () => !!GAMES[plan[0]]?.style;
// Cronometrul apare abia când copilul știe destule înmulțiri
const ninjaReady = () => M.pool("x", kid()).filter(f => M.known(kid().stats[M.keyOf("x", f.a, f.b)])).length >= 8;
const GROUPS = {
  mici: { tab: "Pentru cei mici", age: "4–5 ani", series: [{ name: "Jocuri pentru cei mici", desc: "Numărat, comparat, forme și culori. Bobo spune totul cu voce, nu trebuie să știe să citească.", btn: "", ids: Object.keys(MICI), some: 3 }] },
  mari: { tab: "Pentru cei mari", age: "6–10 ani", series: [
    { name: "Adunări", btn: "blue", desc: "Sume mici, apoi tot mai mari. Calculele greșite revin mai des.", ids: ["baloane", "perechi", "broscuta"] },
    { name: "Scăderi", btn: "", desc: "Întâi iei din grămadă, apoi numeri înapoi, apoi răspunzi repede.", ids: ["mancate", "inapoi", "bulgari"] },
    { name: "Înmulțiri", btn: "coral", desc: "Întâi vezi ce înseamnă, apoi înveți tabla pe ritm, apoi răspunzi repede.", ids: ["cosuri", "toba", "ninja"] },
  ] },
  magie: { tab: "Magie", age: "toate vârstele", series: [] },
  eroi: { tab: "Superputeri", age: "toate vârstele", series: [{ name: "Orașul supereroilor", desc: "Un singur oraș 3D, în care toate puterile tale merg oricând. Eroul poartă hainele alese la Modă și o pelerină.", btn: "coral", ids: Object.keys(EROI) }] },
  moda: { tab: "Modă", age: "toate vârstele", series: [{ name: "Atelierul de modă", desc: "Personajul îți copiază mișcările și poartă hainele alese de tine.", btn: "coral", ids: Object.keys(MODA) }] },
};
const icon = id => `<svg viewBox="0 0 306 120" style="background:${GAMES[id].bg}" aria-hidden="true"><style>.n text{fill:#fff;stroke:#1d2a44;stroke-width:6;paint-order:stroke;font-family:"Baloo 2",sans-serif;font-weight:800;text-anchor:middle}</style>${GAMES[id].icon}</svg>`;

// ---------- Acasă ----------
function streak() {
  const days = new Set(kid().log.map(j => new Date(j.d).toLocaleDateString("sv"))), d = new Date(); let n = 0;
  if (!days.has(d.toLocaleDateString("sv"))) d.setDate(d.getDate() - 1);
  while (days.has(d.toLocaleDateString("sv"))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function renderHome() {
  $("boboHome").innerHTML = boboSVG();
  $("kids").innerHTML = db.kids.length > 1 ? db.kids.map((k, i) => `<button data-kid="${i}" aria-pressed="${i === db.cur}">${esc(k.name)}</button>`).join("") : "";
  const s = Object.values(kid().stats);
  $("stStars").textContent = kid().stars; $("stKnown").textContent = s.filter(M.known).length; $("stFast").textContent = s.filter(M.fast).length; $("stStreak").textContent = streak();
  const G2 = GROUPS[kid().group] || GROUPS.mici;
  $("tabs").innerHTML = Object.entries(GROUPS).map(([g, x]) => `<button data-group="${g}" aria-pressed="${x === G2}">${x.tab}<small>${x.age}</small></button>`).join("");
  $("seriesList").innerHTML = G2.series.map(s => `<section class="series"><div class="series-head"><div><h2>${s.name}</h2><p>${s.desc}</p></div><button class="big ${s.btn}" data-play="${s.some ? M.shuffle(s.ids).slice(0, s.some) : s.ids}">${s.some ? "Bobo alege 3 jocuri" : s.ids.length === 2 ? "Joacă pe amândouă" : `Joacă toate ${s.ids.length}`}</button></div>
    <div class="cards">${s.ids.map(id => `<div class="card">${icon(id)}<h3>${GAMES[id].name}</h3><p>${GAMES[id].short}</p><button data-play="${id}">Joacă</button></div>`).join("")}</div></section>`).join("");
  if (G2 === GROUPS.magie) $("seriesList").innerHTML = `<section class="series"><div class="magic">${icon("magie")}<div><h2>${GAMES.magie.name}</h2><p>Bobo îți dă un indiciu, tu faci semnul din degete, iar magia se întâmplă: ceva apare, dispare, își schimbă culoarea sau se transformă. Sunt 10 magii.</p><button class="big grape" data-play="magie">Începe magiile</button></div></div>
    <h2 style="margin-top:22px">Cartea ta de magii: ${kid().magii.length} din ${G.SPELLS.length}</h2><div class="book">${G.SPELLS.map(p => kid().magii.includes(p.id) ? `<div class="spell got">${G.signSVG(p.sign).replace("<svg ", `<svg aria-hidden="true" `)}<b>${p.name}</b></div>` : `<div class="spell"><i>?</i><b>${p.name}</b></div>`).join("")}</div></section>`;
  if (G2 === GROUPS.eroi) $("seriesList").insertAdjacentHTML("beforeend", `<section class="series"><h2>Puterile tale</h2><div class="powers">${Object.entries(E.POWERS).map(([p, x]) => `<div><img src="${picture(p)}" alt="" width="130" height="130"><b>${x.name}</b><span>${x.how}</span></div>`).join("")}</div></section>`);
  if (G2 === GROUPS.moda) {
    const al = kid().album;
    $("seriesList").insertAdjacentHTML("beforeend", `<section class="series"><h2>Personajul tău</h2><div class="skins who">${["f", "m"].map(w => `<button data-who="${w}" aria-pressed="${w === kid().who}">${D.WHO[w].name}</button>`).join("")}</div><div class="skins">${D.SKINS.map((c, i) => `<button data-skin="${i}" aria-pressed="${i === kid().skin}" aria-label="Culoarea pielii ${i + 1}" style="background:${c}"></button>`).join("")}</div>
      <h2 style="margin-top:22px">Albumul de modă</h2>${al.length ? "" : `<p class="sub">Aici apar pozele făcute la finalul Garderobei.</p>`}<div class="book album"></div></section>`);
    const box = $("seriesList").querySelector(".album");
    const fill = () => al.forEach((a, i) => { let im = box.children[i]; if (!im) { im = new Image(); im.alt = "Ținută: " + Object.values(a.look).map(id => D.ITEMS[id]?.name).filter(Boolean).join(", "); box.append(im); } if (a.img) im.src = a.img; });
    fill();
    if (al.some(a => !a.img)) load3D().then(async d => { for (const a of al) if (!a.img) { a.look = Object.fromEntries(Object.entries(a.look).filter(([, id]) => D.ITEMS[id])); await d.ensure(Object.values(a.look)); a.img = portrait(a.look, a.skin, a.j); } save(); fill(); }).catch(() => {});
  }
}
$("home").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.kid) { db.cur = +b.dataset.kid; save(); renderHome(); }
  if (b.dataset.who) { D.become(kid(), b.dataset.who); save(); renderHome(); }
  if (b.dataset.skin) { kid().skin = +b.dataset.skin; save(); renderHome(); }
  if (b.dataset.group) { kid().group = b.dataset.group; save(); renderHome(); $("tabs").querySelector("[aria-pressed=true]").focus(); }
  if (b.dataset.play) start(b.dataset.play.split(","), b);
});
function show(id) { ["home", "parents", "stage"].forEach(s => { $(s).hidden = s !== id; }); }
$("openParents").onclick = () => { renderParents(); show("parents"); };
$("closeParents").onclick = () => { renderHome(); show("home"); };

// ---------- Pentru părinți ----------
function seg(el, opts, isOn, set) {
  el.innerHTML = opts.map(([v, l], i) => `<button data-i="${i}" aria-pressed="${isOn(v)}">${esc(l)}</button>`).join("");
  el.onclick = e => { const b = e.target.closest("button"); if (!b) return; set(opts[b.dataset.i][0]); save(); renderParents(); };
}
function heat(op, n) {
  const cell = (a, b) => {
    if (op === "+" && a + b > 20) return "<td></td>";
    const s = kid().stats[M.keyOf(op, a, b)], c = !s || !s.n ? "" : M.fast(s) ? "s3" : M.known(s) ? "s2" : "s1", m = { s1: "!", s2: "✓", s3: "★" }[c] || "";
    return `<td class="${c}" title="${a} ${op === "x" ? "×" : "+"} ${b}">${op === "x" ? a * b : a + b}${m}</td>`;
  };
  const R = Array.from({ length: n }, (_, i) => i + 1);
  return `<table class="map"><tr><th>${op === "x" ? "×" : "+"}</th>${R.map(b => `<th>${b}</th>`).join("")}</tr>${R.map(a => `<tr><th>${a}</th>${R.map(b => cell(a, b)).join("")}</tr>`).join("")}</table>`;
}
function heatSub() {
  const R = Array.from({ length: 10 }, (_, i) => i + 1);
  return `<table class="map"><tr><th>−</th>${R.map(b => `<th>${b}</th>`).join("")}</tr>${Array.from({ length: 19 }, (_, i) => i + 2).map(a => `<tr><th>${a}</th>${R.map(b => {
    if (b >= a || a - b > 10 || a > 10 && b < 2) return "<td style='background:none'></td>";
    const s = kid().stats[M.keyOf("-", a, b)], c = !s || !s.n ? "" : M.fast(s) ? "s3" : M.known(s) ? "s2" : "s1"; return `<td class="${c}" title="${a} − ${b}">${a - b}${{ s1: "!", s2: "✓", s3: "★" }[c] || ""}</td>`;
  }).join("")}</tr>`).join("")}</table>`;
}
const sec = ms => ms ? (ms / 1000).toFixed(1).replace(".", ",") + " s" : "–";
function renderParents() {
  const k = kid(), yn = [[true, "Da"], [false, "Nu"]];
  seg($("segKid"), db.kids.map((x, i) => [i, x.name]), v => v === db.cur, v => { db.cur = v; });
  $("kidName").value = k.name; $("kidDel").hidden = db.kids.length < 2; $("who1").textContent = $("who2").textContent = k.name;
  seg($("segAdd"), [["auto", "Automat"], ["10", "Până la 10"], ["20", "Până la 20"], ["100", "Până la 100"]], v => v === k.addLevel, v => { k.addLevel = v; });
  seg($("segSub"), [["auto", "Automat"], ["10", "Până la 10"], ["20", "Până la 20"], ["100", "Până la 100"]], v => v === k.subLevel, v => { k.subLevel = v; });
  seg($("segMul"), [[0, "Automat"], ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => [n, "Tabla lui " + n])], v => v ? k.tables.includes(v) : !k.tables.length, v => { k.tables = !v ? [] : k.tables.includes(v) ? k.tables.filter(x => x !== v) : [...k.tables, v].sort((a, b) => a - b); });
  seg($("segMic"), [["auto", "Automat"], ["3", "1–3"], ["5", "1–5"], ["10", "1–10"]], v => v === k.micLevel, v => { k.micLevel = v; });
  $("mapMic").innerHTML = `<table class="map"><tr>${Array.from({ length: 10 }, (_, i) => { const s = k.mic[i + 1], c = !s ? "" : M.known(s) ? "s2" : "s1"; return `<td class="${c}">${i + 1}${{ s1: "!", s2: "✓" }[c] || ""}</td>`; }).join("")}</tr></table>`;
  $("levelNow").textContent = `Acum: adunări până la ${M.addStage(k)}, scăderi până la ${M.subStage(k)} și tabla lui ${M.mulTables(k).now.join(", ")}. Pe Automat, nivelul crește când 80% din calcule sunt știute.`;
  seg($("segOpts"), [[2, "2"], [3, "3"], [4, "4"]], v => v === db.opts, v => { db.opts = v; });
  seg($("segHold"), [[.7, "Scurt"], [1, "Normal"], [1.8, "Lung"]], v => v === db.hold, v => { db.hold = v; });
  seg($("segLen"), [[0, "Scurte"], [1, "Normale"], [2, "Lungi"]], v => v === db.len, v => { db.len = v; });
  seg($("segVoice"), yn, v => v === db.voice, v => { db.voice = v; }); seg($("segLines"), yn, v => v === db.lines, v => { db.lines = v; });
  const bad = Object.entries(k.stats).filter(([, s]) => s.n > s.ok && !M.known(s)).sort((a, b) => (b[1].n - b[1].ok) - (a[1].n - a[1].ok)).slice(0, 8).map(([x]) => nice(x));
  $("hard").innerHTML = bad.length ? `<b>Se încurcă la:</b> ${bad.join(", ")}` : `<span class="sub">Încă nu sunt calcule la care se încurcă.</span>`;
  $("mapAdd").innerHTML = heat("+", 10); $("mapMul").innerHTML = heat("x", 10); $("mapSub").innerHTML = heatSub();
  $("log").innerHTML = k.log.slice(-15).reverse().map(j => `<tr><td>${new Date(j.d).toLocaleDateString("ro-RO", { day: "numeric", month: "short" })}</td><td>${GAMES[j.g]?.name || ""}</td><td>${j.ok} din ${j.n}</td><td>${sec(j.ms)}</td></tr>`).join("") || `<tr><td colspan="4">Încă nicio rundă.</td></tr>`;
}
const nameIn = () => $("kidName").value.trim();
$("kidSave").onclick = () => { if (nameIn()) { kid().name = nameIn(); save(); renderParents(); } };
$("kidAdd").onclick = () => { let n = nameIn(); if (!n || db.kids.some(k => k.name === n)) n = `Copilul ${db.kids.length + 1}`; db.kids.push(newKid(n)); db.cur = db.kids.length - 1; save(); renderParents(); $("kidName").select(); };
$("kidDel").onclick = () => { if (confirm(`Ștergi progresul pentru ${kid().name}? Nu se poate recupera.`)) { db.kids.splice(db.cur, 1); db.cur = 0; save(); renderParents(); } };

// ---------- Camera ----------
const video = $("video");
let landmarker = null, handmarker = null, camPaused = false;
const CAM = { video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 720 } } };
function camMsg(e) {
  const n = e && e.name;
  if (n === "NotAllowedError" || n === "SecurityError") return "Camera e blocată pentru acest site. Apasă pe iconița din stânga adresei, la Permisiuni pune Camera pe Permite, apoi reîncarcă pagina.";
  if (n === "NotReadableError" || n === "AbortError") return "Camera e folosită de altă pagină sau aplicație. Închide celelalte taburi sau aplicații cu camera și apasă din nou.";
  if (n === "NotFoundError") return "Nu am găsit o cameră pe acest dispozitiv.";
  return "Nu am putut porni jocul. Verifică internetul și încearcă din nou. (" + ((e && e.message) || e) + ")";
}
async function openCam() {
  const slow = setTimeout(() => { $("err").textContent = "Aștept camera… Dacă browserul îți cere permisiunea, apasă Permite."; }, 6000);
  try { return await navigator.mediaDevices.getUserMedia(CAM).catch(e => { if (e.name === "OverconstrainedError") return navigator.mediaDevices.getUserMedia({ video: true }); throw e; }); }
  finally { clearTimeout(slow); }
}
function stopCam() { const s = video.srcObject; if (s) { s.getTracks().forEach(t => t.stop()); video.srcObject = null; } }
document.addEventListener("visibilitychange", async () => {
  if (document.hidden) { hush(); beat.stop(); if (video.srcObject) { stopCam(); camPaused = true; } }
  else { if (camPaused) { camPaused = false; try { video.srcObject = await openCam(); await video.play(); } catch (e) { console.warn(e); } } if (phase === "go" && game?.beat) beat.start(); }
});
addEventListener("pagehide", stopCam);
async function startCamera(btn, useHands) {
  if (DEMO) return true;
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) { $("err").textContent = "Camera merge doar dacă pagina e deschisă de pe o adresă https:// (nu ca fișier)."; return false; }
  const old = btn.textContent; btn.disabled = true; btn.textContent = "Pornesc camera…"; $("err").textContent = "";
  try {
    if (!video.srcObject) { video.srcObject = await openCam(); await video.play(); }
    if (useHands ? !handmarker : !landmarker) {
      btn.textContent = "Îl trezesc pe Bobo…";
      const { FilesetResolver, PoseLandmarker, HandLandmarker } = await import(MP + "/vision_bundle.mjs"), fs = await FilesetResolver.forVisionTasks(MP + "/wasm");
      const o = d => ({ baseOptions: { modelAssetPath: useHands ? HAND_MODEL : POSE_MODEL, delegate: d }, runningMode: "VIDEO", ...(useHands ? { numHands: 2, minHandDetectionConfidence: .4, minHandPresenceConfidence: .4, minTrackingConfidence: .4 } : { numPoses: 1 }) });
      if (useHands) handmarker = await HandLandmarker.createFromOptions(fs, o("GPU")).catch(() => HandLandmarker.createFromOptions(fs, o("CPU")));
      else landmarker = await PoseLandmarker.createFromOptions(fs, o("GPU")).catch(() => PoseLandmarker.createFromOptions(fs, o("CPU")));
    }
    $("err").textContent = ""; return true;
  } catch (e) { stopCam(); $("err").textContent = camMsg(e); $("err").scrollIntoView({ block: "center" }); return false; }
  finally { btn.disabled = false; btn.textContent = old; }
}

// ---------- Ecranul ----------
const cv = $("view"), ctx = cv.getContext("2d");
let W = 0, H = 0, VW = 960, VH = 720, scale = 1, ox = 0, oy = 0;
function resize() { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
addEventListener("resize", resize); resize();
const toScreen = p => ({ x: W - (ox + p.x * scale), y: oy + p.y * scale });

// ---------- Desfășurarea rundei ----------
let plan = [], idx = 0, phase = "idle", phaseAt = 0, game = null, st = {}, count = 0, target = 0, session = null, round = null;
let magicHands = [];
let body = null, smooth = null, prevHands = null, lastPose = 0, okSince = 0, seenAt = 0;
async function start(ids, btn) {
  if (GAMES[ids[0]].hero) {
    const old = btn.textContent; btn.disabled = true; btn.textContent = "Construiesc orașul…"; $("err").textContent = "";
    try { await loadCity(); await D3.ensure(Object.values(heroLook())); C3.reset(); } catch (e) { console.warn(e); $("err").textContent = "Nu am putut încărca orașul 3D. Verifică internetul sau încearcă alt browser."; $("err").scrollIntoView({ block: "center" }); return; }
    finally { btn.disabled = false; btn.textContent = old; }
  }
  if (GAMES[ids[0]].style) {
    const old = btn.textContent; btn.disabled = true; btn.textContent = "Pregătesc hainele…"; $("err").textContent = "";
    try { await load3D(); await D3.ensure(Object.values(kid().look)); await dressCards(); bgPic("dulap"); bgPic("podium"); } catch (e) { console.warn(e); $("err").textContent = "Nu am putut încărca hainele 3D. Verifică internetul sau încearcă alt browser."; $("err").scrollIntoView({ block: "center" }); return; }
    finally { btn.disabled = false; btn.textContent = old; }
  }
  if (!(await startCamera(btn, !!GAMES[ids[0]].magic))) return;
  plan = ids; idx = 0; body = smooth = prevHands = null; magicHands = []; bits = []; dust = []; $("q").classList.toggle("text", !!(GAMES[ids[0]].magic || GAMES[ids[0]].style || GAMES[ids[0]].hero));
  session = { stars: 0, asked: 0, retry: [], recent: [], learned: new Set(), ms: [] };
  show("stage"); $("coachSvg").innerHTML = boboSVG(); hud(false); setPhase("check");
}
function hud(on) { for (const id of ["q", "counter", "coach"]) $(id).hidden = !on; }
function msg(html) { $("msgBody").innerHTML = html; $("msg").hidden = !html; }
let sayT = 0;
const newState = () => ({ wait(ms, fn) { this.pause = ctl.now + ms; this.after = fn; } });
const ctl = {
  dt: 0, get st() { return st; }, get now() { return performance.now(); }, get count() { return count; },
  hint(t) { if ($("hint").textContent !== t) $("hint").textContent = t; },
  say(t, ms = 1800) { const el = $("say"); el.textContent = t; el.classList.add("on"); clearTimeout(sayT); sayT = setTimeout(() => el.classList.remove("on"), ms); },
  rep(at, voice) {
    count++; session.stars++; $("cnt").textContent = count;
    const el = $("counter"); if (target) el.style.setProperty("--p", count / target); el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump");
    if (!game.beat) SFX.good(); speak(voice); const s = toScreen(at); burst(s.x, s.y);
    const c = $("coach"); c.classList.remove("jump"); void c.offsetWidth; c.classList.add("jump");
    if (!game.beat) ctl.say(target && count === target - 1 ? "Încă una!" : any(["Bravo!", "Super!", "Excelent!", "Așa da!", "Wow!"]));
  },
};
function setPhase(p) {
  phase = p; phaseAt = performance.now(); beat.stop();
  $("dots").innerHTML = plan.map((_, i) => `<i class="${i < idx ? "done" : i === idx ? "now" : ""}"></i>`).join("");
  if (p === "check" && magic()) { okSince = 0; hud(false); msg(`<h2>Arată-mi mâinile!</h2><p>Stai cam la un metru de ecran și ridică amândouă mâinile, cu palmele spre mine.</p><div class="parts" id="parts"></div>`); speak("Salut, micule magician! Ridică amândouă mâinile, să-ți văd degetele."); }
  else if (p === "check") { okSince = 0; hud(false); msg(`<h2>Stai să te văd!</h2><p>Fă câțiva pași înapoi, până te vezi de la cap la șolduri și ai loc să întinzi brațele.</p><div class="parts" id="parts"></div>`); speak("Salut! Fă câțiva pași înapoi și întinde brațele."); }
  if (p === "intro") {
    game = GAMES[plan[idx]]; st = newState(); count = 0; target = game.target(); round = { n: 0, ok: 0, ms: [] };
    if (plan[idx] === "ninja") game.how = target ? game.short : "Taie cât mai multe mere corecte într-un minut.";
    $("cnt").textContent = 0; $("cntOf").textContent = target ? "din " + target : "60 s"; $("counter").style.setProperty("--p", target ? 0 : 1); $("counter").style.setProperty("--c", game.color);
    hud(false); msg(`<h2>${game.name}</h2><div style="width:min(306px,70vw);margin:10px auto">${icon(plan[idx]).replace("<svg ", `<svg width="100%" `).replace('style="', 'style="border-radius:18px;')}</div><p>${game.how || game.short}</p>`); speak(game.how || game.short);
  }
  if (p === "go") { hush(); msg(""); $("qText").innerHTML = ""; ctl.hint(""); hud(true); if (game.beat) beat.start(); }
  if (p === "done") {
    logRound(); hud(false);
    msg(`<h2 style="font-size:46px">Bravo!</h2><p>${st.timed ? (st.record ? `Record nou: <b>${count}</b> într-un minut!` : `<b>${count}</b> într-un minut. Recordul tău e ${kid().best.ninja}.`) : `Ai terminat „${game.name}”.`}</p>${round.n ? `<div class="pill">${round.ok} din ${round.n} din prima</div>` : ""}`);
    SFX.fanfare(); speak(st.record ? "Record nou!" : "Bravo!"); rain();
  }
}
function logRound() {
  const ms = round.ms.length ? round.ms.reduce((a, b) => a + b, 0) / round.ms.length : 0; session.ms.push(...round.ms);
  if (round.n) { kid().log = [...kid().log, { d: new Date().toISOString(), g: plan[idx], n: round.n, ok: round.ok, ms: Math.round(ms) }].slice(-200); }
  round = { n: 0, ok: 0, ms: [] }; 
}
function finish() {
  if (phase === "go") logRound();
  phase = "idle"; beat.stop(); hud(false); kid().stars += session.stars; save(); $("dots").innerHTML = "";
  const avg = session.ms.length ? session.ms.reduce((a, b) => a + b, 0) / session.ms.length : 0, L = [...session.learned].map(nice), hard = session.retry.map(r => `${r.f.a} ${symbol(r.f)} ${r.f.b}`);
  msg(`<h2>${session.stars ? magic() ? "Ești un magician adevărat!" : heroic() ? "Orașul are un erou nou!" : stylish() ? "Ce stil grozav!" : "Ai fost grozav!" : "Gata pentru acum!"}</h2><div class="bigstars">${session.stars} ★</div>
    ${avg ? `<div class="pill">Timp mediu pe răspuns: ${sec(avg)}</div>` : ""}${L.length ? `<div class="pill gold">Acum știi și: ${L.slice(0, 6).join(", ")}</div>` : ""}${hard.length ? `<div class="pill">Mai exersăm: ${hard.slice(0, 4).join(", ")}</div>` : ""}
    <p style="margin-top:16px"><button class="big" id="again">Încă o dată</button> <button id="homeBtn">Acasă</button></p>`);
  $("again").onclick = e => start(plan, e.currentTarget); $("homeBtn").onclick = goHome;
  if (session.stars) { rain(); SFX.fanfare(); speak("Ai fost grozav!"); } else hush();
}
function goHome() { phase = "idle"; hush(); beat.stop(); msg(""); stopCam(); renderHome(); show("home"); }
$("stop").onclick = () => phase === "idle" ? goHome() : finish();

// Magia folosește degetele, nu tot corpul
function handleMagic(res, now) {
  ctl.dt = clamp((now - (lastPose || now)) / 1000, 0, .2); lastPose = now;
  magicHands = res.map(h => ({ p: h.p.map(q => ({ x: q.x * VW, y: q.y * VH })), w: h.w }));
  if (phase === "check") {
    const n = magicHands.length, far = n && dist(magicHands[0].p[0], magicHands[0].p[9]) < .055 * VW, el = $("parts");
    const html = `<span class="${n ? "ok" : ""}">O mână</span><span class="${n > 1 ? "ok" : ""}">Două mâini</span>${far ? "<span>Vino mai aproape</span>" : ""}${now - phaseAt > 10000 ? `<p style="width:100%"><button id="anyway">Continuă oricum</button></p>` : ""}`;
    if (el && el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; const a = $("anyway"); if (a) a.onclick = () => setPhase("intro"); }
    if (n > 1 && !far) { okSince = okSince || now; if (now - okSince > 900) { tone([784, 1046]); setPhase("intro"); } } else okSince = 0;
  } else if (phase === "go" && !st.pause) game.update(magicHands, st);
}
const PARTS = [["Cap", [0]], ["Umeri", [11, 12]], ["Mâini", [15, 16]], ["Șolduri", [23, 24]]];
function handlePose(lm, now) {
  ctl.dt = clamp((now - (lastPose || now)) / 1000, 0, .2); lastPose = now;
  if (!lm) { if (now - seenAt > 500) { smooth = body = prevHands = null; if (phase === "go" && !(st.pause > now)) ctl.hint("Nu te văd. Vino în fața camerei!"); } return; }
  seenAt = now;
  if (!smooth) smooth = lm.map(p => ({ ...p })); else lm.forEach((p, i) => { const s = smooth[i]; s.x += (p.x - s.x) * .6; s.y += (p.y - s.y) * .6; s.z = (s.z || 0) + ((p.z || 0) - (s.z || 0)) * .6; s.visibility = p.visibility ?? 1; });
  body = makeBody(smooth); body.prev = prevHands; prevHands = body.hands;
  if (phase === "check") {
    const vis = i => (smooth[i].visibility ?? 1) > VIS && smooth[i].y < 1.02 && smooth[i].y > 0, el = $("parts"), close = body.sw > .34 * VW;
    const html = PARTS.map(([n, ids]) => `<span class="${ids.every(vis) ? "ok" : ""}">${n}</span>`).join("") + (close ? "<span>Mai în spate</span>" : "") + (now - phaseAt > 8000 ? `<p style="width:100%"><button id="anyway">Continuă oricum</button></p>` : "");
    if (el && el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; const a = $("anyway"); if (a) a.onclick = () => setPhase("intro"); }
    if (!close && PARTS.every(([, ids]) => ids.every(vis))) { okSince = okSince || now; if (now - okSince > 1000) { tone([784, 1046]); setPhase("intro"); } } else okSince = 0;
  } else if (phase === "go") {
    if (st.timed) st.left -= ctl.dt;                   // minutul curge și între mere
    if (st.pause) return;
    if (stylish() && !session.who) chooseWho(body, st); else game.update(body, st);
  }
}
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24]];
function drawSkel() {
  const lw = Math.max(5, body.T * scale * .06); ctx.lineCap = "round";
  if (db.lines) for (const [i, j] of BONES) {
    if ((smooth[i].visibility ?? 1) < VIS || (smooth[j].visibility ?? 1) < VIS) continue;
    const A = toScreen({ x: smooth[i].x * VW, y: smooth[i].y * VH }), B = toScreen({ x: smooth[j].x * VW, y: smooth[j].y * VH });
    ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = lw + 5; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); ctx.strokeStyle = game && phase === "go" ? game.color : "#ff8a3d"; ctx.lineWidth = lw; ctx.stroke();
  }
}
function drawHands() { for (const h of body.hands) { if (h.v < .35) continue; const s = toScreen(h), r = Math.max(12, body.T * scale * .11); ctx.fillStyle = "#ffc93c"; ctx.strokeStyle = "#1d2a44"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, 7); ctx.fill(); ctx.stroke(); } }
let lastVT = -1, lastLoop = 0, introN = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (now - (lastLoop || now)) / 1000); lastLoop = now;
  if ($("stage").hidden) return;
  if (!DEMO && video.readyState >= 2) { VW = video.videoWidth || VW; VH = video.videoHeight || VH; }
  scale = Math.min(W / VW, H / VH); ox = (W - VW * scale) / 2; oy = (H - VH * scale) / 2;
  if (magic()) {
    if (DEMO) handleMagic(window.__hands || [], now);
    else if (handmarker && video.readyState >= 2 && video.currentTime !== lastVT) { lastVT = video.currentTime; const r = handmarker.detectForVideo(video, now); handleMagic((r.landmarks || []).map((p, i) => ({ p, w: r.worldLandmarks?.[i] })), now); }
  } else if (DEMO) handlePose(window.__lm || null, now);
  else if (landmarker && video.readyState >= 2 && video.currentTime !== lastVT) { lastVT = video.currentTime; const r = landmarker.detectForVideo(video, now); handlePose(r.landmarks?.[0] || null, now); }
  if (phase === "go" && st.pause && now > st.pause) { const f = st.after; st.pause = 0; st.after = null; if (target && count >= target) setPhase("done"); else { ctl.hint(""); f && f(); } }
  const t = now - phaseAt, T0 = 5000;
  if (phase === "intro") { if (t > T0 + 3000) { introN = 0; tone([880], .2); setPhase("go"); } else if (t > T0) { const n = 3 - Math.floor((t - T0) / 1000); if (n !== introN) { introN = n; hush(); msg(`<div class="count3">${n}</div>`); SFX.tick(); } } }
  else if (phase === "done" && t > 3200) { idx++; if (idx < plan.length) setPhase("intro"); else { idx = plan.length - 1; finish(); } }
  ctx.fillStyle = "#7cc4ff"; ctx.fillRect(0, 0, W, H);
  if (!DEMO && video.readyState >= 2) { ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1); ctx.drawImage(video, ox, oy, VW * scale, VH * scale); ctx.restore(); }
  if (magic()) { if (phase === "go") game.draw(magicHands, st); else for (const h of magicHands) { const v = toScreen(h.p[any(TIPS)]); sprinkle(v.x, v.y, 60); } drawDust(dt); }
  else if (heroic() && phase !== "check") { drawHero(body, st, dt); mirror(); }
  else if (stylish() && phase !== "check") {
    room(game?.bg2(st)); mirror();
    if (!session.who) { if (phase === "go") drawWho(st); }
    else if (phase === "go") { if (!body || st.pause) st.J = dollJ(body, st.k ? .82 * clamp(st.k, .8, 1.25) : 1); game.draw(body, st); } else drawMe({});
    drawDust(dt);
  }
  else if (body && smooth) { drawSkel(); drawHands(); if (phase === "go") game.draw(body, st); }     // mâinile sub ținte, ca numerele să rămână vizibile
  drawBits(dt);
}
renderHome();
requestAnimationFrame(loop);
if (DEMO) window.__t = { get st() { return st; }, get phase() { return phase; }, get count() { return count; }, get body() { return body; }, get target() { return target; }, db, G, D, get D3() { return D3; }, get C3() { return C3; }, E, skip() { phaseAt -= 9000; }, M, get W() { return [VW, VH]; } };
