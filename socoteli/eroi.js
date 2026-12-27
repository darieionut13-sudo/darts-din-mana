// Supereroi: gesturile (din pozițiile mâinilor, fără DOM) și misiunile. Lumea 3D este în oras3d.js.
// Mâinile: x spre dreapta ecranului, y în jos, z spre ecran, în lungimi de trunchi, față de mijlocul umerilor.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class Gestures {
  constructor() { this.h = {}; this.once = {}; this.z = [null, null]; this.front = [0, 0]; this.log = []; this.claps = []; this.t = 0; this.sizing = false; this.lost = 0; this.pushed = -9; this.wings = false; this.sized = -9; }
  held(k, on, dt, need, fall = 2.5) { const v = this.h[k] = clamp((this.h[k] || 0) + (on ? dt : -dt * fall), 0, need + .25); return v >= need; }
  stopSize() { this.sizing = false; this.sized = this.t; this.h = {}; }
  // un gest ținut pornește o singură dată, până când e lăsat
  fire(k, on, dt, need) { const y = this.held(k, on, dt, need); if (!y) { if (!this.h[k]) this.once[k] = false; return false; } if (this.once[k]) return false; return this.once[k] = true; }
  // mode: ground, fly, land, jump
  step(L, R, dt, mode = "ground") {
    this.t += dt; const t = this.t, o = { ev: [], wings: false, bank: 0, up: false, size: null, k: 0 }, ok = L.v > .35 && R.v > .35, d = Math.hypot(L.x - R.x, L.y - R.y), air = mode === "fly" || mode === "land";
    if (!ok) { this.lost += dt; if (this.lost > .5) { this.sizing = false; this.wings = false; this.h = {}; this.once = {}; this.log = []; } o.wings = this.wings; if (this.sizing) o.size = this.last; return o; }
    this.lost = 0; const both = f => f(L) && f(R);
    this.log.push([t, d]); while (this.log.length && t - this.log[0][0] > .5) this.log.shift();
    // mărește / micșorează: palmele se apropie în față, apoi distanța dintre ele dă mărimea
    const cross = L.x > .1 && R.x < -.1 && both(h => h.y > -.15 && h.y < .9);
    if (this.sizing) {
      if (this.held("out", both(h => h.y > .76) || L.y < -.55 || R.y < -.55 || Math.abs(L.x) > 1.2 || Math.abs(R.x) > 1.2 || cross, dt, .25)) { this.sizing = false; this.sized = t; this.h = {}; }
      else { this.last = clamp((d - .28) / 1.15, 0, 1); o.size = this.last; return o; }
    }
    if (this.held("in", !cross && !air && mode !== "jump" && d < .46 && both(h => h.y > -.1 && h.y < .68), dt, .5)) { this.sizing = true; this.h = {}; o.size = this.last = clamp((d - .28) / 1.15, 0, 1); this.claps = []; return o; }
    // aripi: brațele întinse în lateral
    const wide = air ? .72 : .95, w = L.x < -wide && R.x > wide && Math.abs((L.y + R.y) / 2) < .55 && Math.abs(L.y - R.y) < 1.5;
    const was = this.wings; this.wings = this.held("wings", w, dt, air ? .12 : .5); o.wings = this.wings; if (this.wings) o.bank = clamp(R.y - L.y, -1.2, 1.2); if (this.wings && !was) o.ev.push("wings");
    o.up = this.held("up", both(h => h.y < -.5), dt, .3); if (this.fire("down", both(h => h.y > .72), dt, .8)) o.ev.push("down");
    const hi = h => h.y < -.6, one = hi(L) !== hi(R) && (hi(L) ? R : L).y > .2;
    if (this.fire("sky", one, dt, .75)) o.ev.push("sky"); if (this.fire("cross", cross, dt, .6)) o.ev.push("cross");
    o.k = Math.max((this.h.sky || 0) / .75 * !this.once.sky, (this.h.cross || 0) / .6 * !this.once.cross, !air ? (this.h.wings || 0) / .5 * !this.wings : 0);
    // bătaia din palme: de două ori la rând
    if (d < .36 && !cross && this.log.some(q => q[1] > .72) && both(h => h.y > -.6 && h.y < .8) && !(t - (this.claps.at(-1) ?? -9) < .22)) { this.claps = this.claps.filter(q => t - q < 1.8); this.claps.push(t); this.log = []; if (this.claps.length > 1) { this.claps = []; o.ev.push("clap"); } else o.ev.push("clap1"); }
    // împinge: palma din fața corpului vine repede spre ecran
    [L, R].forEach((h, i) => {
      const inF = Math.abs(h.x) < .95 && h.y > -.55 && h.y < .7, vy = Math.abs(h.y - (this["y" + i] ?? h.y)) / Math.max(dt, .001); this["y" + i] = h.y; this.front[i] = inF ? this.front[i] + dt : 0;
      if (this.z[i] == null || this.front[i] < .18) { this.z[i] = h.z; return; }
      const rise = h.z - this.z[i]; this.z[i] += rise * Math.min(1, dt * 2.2);
      if (rise > .4 && h.z > .4 && vy < 3 && t - this.pushed > 1.1 && t - this.sized > .6 && !one && !o.up) { this.pushed = t; this.z = [L.z, R.z]; o.ev.push("push"); }
    });
    return o;
  }
}
// Pictogramele: brațele [cot, încheietură] stânga și dreapta, în două momente
const DN = [-.56, .5, -.62, 1], P = (a, b = a.map((v, i) => i % 2 ? v : -v)) => [a, b];
export const POWERS = {
  push: { name: "Împinge", how: "Ține palmele la piept, apoi împinge-le repede spre ecran.", a: P([-.62, .42, -.3, .12]), b: P([-.5, .2, -.42, .05]), fx: "push" },
  shrink: { name: "Micșorează", how: "Apropie palmele în fața ta.", a: P([-.7, .4, -.75, .2]), b: P([-.55, .5, -.12, .32]), fx: "in" },
  grow: { name: "Mărește", how: "Lipește palmele în fața ta, apoi depărtează-le încet.", a: P([-.55, .5, -.12, .32]), b: P([-.7, .4, -.78, .2]), fx: "out" },
  lift: { name: "Ridică în aer", how: "Ridică amândouă mâinile sus și ține-le acolo.", a: P([-.62, .4, -.7, .6]), b: P([-.58, -.4, -.5, -.95]) },
  fly: { name: "Zboară", how: "Întinde brațele în lateral, ca aripile. Apleacă-le ca să virezi. Lasă brațele jos ca să aterizezi.", a: [[-.92, .16, -1.42, .3], [.92, -.16, 1.42, -.3]], b: [[-.92, -.16, -1.42, -.3], [.92, .16, 1.42, .3]] },
  jump: { name: "Salt uriaș", how: "Sari pe loc, cât poți de sus.", a: P(DN), b: P([-.75, .35, -1, .05]), fx: "jump" },
  night: { name: "Noapte sau zi", how: "Ridică o singură mână sus, spre cer, și ține-o puțin.", a: P(DN, [.56, .5, .62, 1]), b: P(DN, [.55, -.4, .5, -1]) },
  fireworks: { name: "Artificii", how: "Bate de două ori din palme.", a: P([-.7, .4, -.6, .15]), b: P([-.58, .5, -.07, .25]), fast: true },
  ice: { name: "Iarnă", how: "Încrucișează brațele pe piept și ține-le puțin.", a: P(DN), b: P([-.55, .5, .28, .22]) },
};
// ev: ce trebuie să se întâmple; prep: ce punem în scenă; do: ajutorul lui Bobo
export const MISSIONS = [
  { p: "push", title: "Eliberează strada!", say: "Strada e blocată. Împinge totul din drum!", ok: "Drum liber!" },
  { p: "shrink", title: "Micșorează rața uriașă!", say: "O rață uriașă stă în mijlocul străzii. Micșoreaz-o!", prep: c => c.stagePiece("duck", 3), ok: "Acum e o rățușcă!" },
  { p: "jump", title: "Sari peste blocuri!", say: "Fă un salt uriaș, să vezi orașul de sus!", ok: "Ce salt!" },
  { p: "lift", title: "Fă mașinile să plutească!", say: "Ridică toate obiectele în aer!", ok: "Plutesc!" },
  { p: "fly", title: "Zboară și prinde 3 stele!", say: "Întinde brațele și zboară deasupra orașului. Prinde trei stele!", stars: 3, ok: "Zbori ca un erou!" },
  { p: "grow", title: "Mărește mingea!", say: "Mingea e cât un nasture. Fă-o uriașă!", prep: c => c.stagePiece("ball", .4), ok: "Ce minge uriașă!" },
  { p: "night", title: "Fă noapte!", say: "Orașul vrea să doarmă. Fă din zi noapte!", prep: c => { c.world.nightTo = 0; }, ok: "Noapte bună, orașule!" },
  { p: "fireworks", title: "Aprinde artificiile!", say: "E sărbătoare! Bate de două ori din palme pentru artificii!", ok: "Ce frumos!" },
  { p: "night", ev: "day", title: "Fă zi!", say: "Adu soarele înapoi!", prep: c => { c.world.nightTo = 1; }, ok: "Bună dimineața!" },
  { p: "ice", title: "Adu iarna!", say: "E foarte cald. Încrucișează brațele și adu zăpada!", prep: c => { c.world.iceTo = 0; }, ok: "Ninge!" },
];
