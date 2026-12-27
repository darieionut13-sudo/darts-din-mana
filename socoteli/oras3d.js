// Orașul supereroilor: o singură scenă 3D (three.js) în care toate puterile merg oricând.
// Gesturile și misiunile sunt în eroi.js; aici sunt lumea, fizica obiectelor și imaginea.
import * as THREE from "./3d/three.module.min.js";
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, near = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt));
const rng = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], col = c => new THREE.Color(c);
const G = 48, N = 6, EDGE = G * (N - .6);                 // latura unui cvartal, câte cvartale în fiecare parte
const U = { uNight: { value: 0 }, uIce: { value: 0 }, uTime: { value: 0 }, uSkyH: { value: col("#cfe6f7") }, uSkyZ: { value: col("#4d9be0") } };
let S, R, scene, cam, sun, hemi, heroLight, geo = {}, propMat, houses = [], cells = {}, pools = [], sky, moonLight, sunset = col("#ff9a62"), cape, pivot, fx, snow, ring, beam, orb, glow, starMesh, birds, balloons, traffic = [];
export let world = null;

const NOISE = `
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * n2(p); p = p * 2.03 + 17.; a *= .5; } return s; }
uniform float uNight, uIce, uTime; uniform vec3 uSkyH, uSkyZ;`;
// material standard (lumini, umbre, ceață) cu suprafața descrisă de „surf”: d culoare, gR rugozitate, gM metal, gE lumină proprie
function surface(params, head, vert, surf, key) {
  const m = new THREE.MeshStandardMaterial(params);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW, vNw;\nuniform float uTime, uIce;\n" + head[0]).replace("#include <begin_vertex>", "#include <begin_vertex>\n" + vert[0])
      .replace("#include <project_vertex>", `#include <project_vertex>\nmat4 mW = modelMatrix;\n#ifdef USE_INSTANCING\nmW = modelMatrix * instanceMatrix;\n#endif\nvW = (mW * vec4(transformed, 1.)).xyz; vNw = normalize(mat3(mW) * objectNormal);\n` + vert[1]);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW, vNw;\nfloat gR, gM; vec3 gE;\n" + NOISE + head[1])
      .replace("#include <color_fragment>", `#include <color_fragment>\n{ vec3 d = diffuseColor.rgb; vec3 nW = normalize(vNw), vD = normalize(cameraPosition - vW); gR = .85; gM = 0.; gE = vec3(0.);\n${surf}\ndiffuseColor.rgb = d; }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = gR;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = gM;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += gE;");
  };
  m.customProgramCacheKey = () => key; return m;
}
const SNOWY = `{ float up = smoothstep(.35, .8, nW.y), k = smoothstep(0., .5, uIce * 1.35 - n2(vW.xz * .35) * .45) * up; d = mix(d, vec3(.9, .95, 1.), k * .94); d = mix(d, d * vec3(.82, .94, 1.12) + .03, uIce * .7); gR = mix(gR, .55, k); gM *= 1. - k; }`;

// ---------- Solul: străzi, treceri, trotuare, iarbă, pete de lumină sub felinare ----------
const GROUND = `
float aa = fwidth(vW.x) + fwidth(vW.z); vec2 c = mod(vW.xz + ${G / 2}., ${G}.) - ${G / 2}., a = abs(c); vec2 id = floor(vW.xz / ${G}.);
float road = min(a.x, a.y), other = max(a.x, a.y), far = max(abs(vW.x), abs(vW.z)) - ${G * N}.;
float n = fbm(vW.xz * .8), fine = n2(vW.xz * 14.);
vec3 asphalt = vec3(.075, .08, .09) * (.8 + .35 * n + .25 * fine * (1. - smoothstep(.02, .12, aa)));
vec2 along = a.x < a.y ? vec2(c.x, vW.z) : vec2(c.y, vW.x);
float cross0 = step(other, 6.);
float dash = smoothstep(aa, 0., abs(along.x) - .09) * step(.5, fract(along.y / 5.)) * (1. - step(other, 11.5));
float side = smoothstep(aa, 0., abs(abs(along.x) - 5.55) - .06) * (1. - step(other, 11.));
float zebra = step(7.4, other) * step(other, 10.6) * smoothstep(.5 - aa * .4, .5, abs(fract(along.x / 1.3) - .5) * 2.) * step(abs(along.x), 5.4);
float paint = max(max(dash, side), zebra) * (.72 + .28 * n); asphalt = mix(asphalt, vec3(.82), paint);
vec2 tile = fract(vW.xz / .8); float gap = 1. - smoothstep(0., .04 + aa, min(min(tile.x, 1. - tile.x), min(tile.y, 1. - tile.y)));
vec3 walk = vec3(.43, .42, .4) * (.82 + .16 * h1(floor(vW.xz / .8)) + .12 * n) * (1. - .35 * gap * (1. - smoothstep(.05, .3, aa)));
float park = step(.5, vPark(id)); vec3 grass = mix(vec3(.075, .19, .045), vec3(.17, .3, .075), n) * (.75 + .5 * fine);
vec2 q = vW.xz - (id + .5) * ${G}.; float path = smoothstep(.3, 0., abs(length(q) - 7.) - 1.1); path = max(path, smoothstep(.3, 0., min(abs(q.x + q.y), abs(q.x - q.y)) / 1.414 - 1.) * step(7., length(q)));
vec3 inside = mix(walk * .92, mix(grass, vec3(.55, .47, .35) * (.8 + .3 * n), path), park); float pond = park * (1. - smoothstep(5.2, 5.5, length(q) + .5 * n));
float curb = smoothstep(.14, 0., abs(road - 6.1));
d = road < 6. ? asphalt : road < 9. ? walk : inside; d = mix(d, vec3(.5, .49, .47), curb * step(5.95, road));
gR = road < 6. ? .82 : .93;
if (pond > .5) { d = mix(vec3(.02, .1, .13), vec3(.75, .88, .95), uIce); gR = mix(.06, .25, uIce); vec3 rf = reflect(-vD, normalize(vec3(n2(vW.xz * 2. + uTime) - .5, 9., n2(vW.xz * 2.3 - uTime) - .5))); gE = mix(uSkyH, uSkyZ, clamp(rf.y, 0., 1.)) * .45; }
if (far > 0.) { d = mix(vec3(.12, .24, .07), vec3(.26, .32, .12), fbm(vW.xz * .02)) * (.7 + .5 * n); gR = 1.; }
// felinarele stau la 7 m de axul străzii, din 24 în 24 de metri
vec2 L = vec2(a.x < a.y ? a.x : a.y, abs(mod(along.y, 24.) - 12.)); float lampD = length(vec2(L.x - 5.4, L.y));
gE += d * vec3(1., .72, .38) * 5. * uNight * exp(-lampD * lampD * .045) * step(far, 0.) * step(road, 12.);
float snowK = smoothstep(0., .45, uIce * 1.4 - n * .75 - (road < 6. ? .12 : 0.)) * (1. - pond); d = mix(d, vec3(.86, .92, 1.) * (.9 + .14 * n), snowK * .95); gR = mix(gR, .7, snowK);`;

// ---------- Clădirile: ferestrele sunt calculate în shader, cu o cameră adevărată în spatele geamului ----------
const FACADE = `
float st = vF.w, sd = floor(vF.z + .5); float fade = 1. - smoothstep(.15, .6, fwidth(vF.x) + fwidth(vF.y));
if (st < .5) { d *= .88 + .2 * fbm(vW.xz * .7 + vW.y); }
else {
  vec3 T = normalize(cross(vec3(0., 1., 0.), nW)); vec2 cell = floor(vF.xy), f = fract(vF.xy), px = max(fwidth(vF.xy), vec2(.001)); float hs = h1(cell + sd), hb = h1(vec2(sd, 3.1));
  float m = dot(vW, T);
  if (st < 1.5) { vec2 b = vec2(m / .62, vW.y / .2); b.x += .5 * step(1., mod(floor(b.y), 2.)); vec2 bf = fract(b); float e = fwidth(b.x) + fwidth(b.y), mort = (1. - smoothstep(0., .09, min(min(bf.x, 1. - bf.x) * 2.4, min(bf.y, 1. - bf.y)))); float k = 1. - smoothstep(.3, 1.2, e); d *= mix(.94, .78 + .34 * h1(floor(b)), k); d = mix(d, d * 1.5 + .06, mort * k * .55); }
  else d *= .86 + .22 * fbm(vec2(m * .5, vW.y * .35)) + .06 * step(.96, fract(vW.y / 1.7)) * -1.;
  vec4 w = st < 1.5 ? vec4(.24, .2, .76, .82) : st < 2.5 ? vec4(.035, .05, .965, .95) : st < 3.5 ? vec4(.29, .14, .71, .86) : st < 4.5 ? vec4(.0, .3, 1., .88) : vec4(.07, .06, .93, .8);
  vec2 lo = smoothstep(w.xy - px * .5, w.xy + px * .5, f), hi = 1. - smoothstep(w.zw - px * .5, w.zw + px * .5, f); float win = lo.x * lo.y * hi.x * hi.y;
  vec2 g = (f - w.xy) / (w.zw - w.xy); float fr = .055; vec2 gp = px / (w.zw - w.xy);
  float frame = 1. - smoothstep(fr, fr + gp.x, g.x) * smoothstep(fr, fr + gp.y, g.y) * (1. - smoothstep(1. - fr - gp.x, 1. - fr, g.x)) * (1. - smoothstep(1. - fr - gp.y, 1. - fr, g.y));
  if (st < 1.5 || st > 2.5 && st < 4.5) frame = max(frame, 1. - smoothstep(.02, .02 + gp.x, abs(g.x - .5))); if (st > 2.5 && st < 3.5) frame = max(frame, 1. - smoothstep(.02, .02 + gp.y, abs(g.y - .68)));
  // pervaz și umbra de sub buiandrug
  float sill = (st < 1.5 || st > 2.5 && st < 3.5) ? step(w.x - .04, f.x) * step(f.x, w.z + .04) * smoothstep(px.y, 0., abs(f.y - w.y + .03) - .025) : 0.; d = mix(d, vec3(.62, .6, .56), sill * fade);
  // camera din spate: raza de privire intersectată cu pereții ei
  vec3 rd = vec3(-dot(vD, T) / 3., -vD.y / 3.2, -dot(-vD, nW) * -1. / 4.5); rd.z = max(dot(vD, nW), .05) / 4.5; vec3 ro = vec3(f, 0.); vec3 inv = 1. / (abs(rd) + 1e-4), tt = vec3((rd.x > 0. ? 1. - ro.x : ro.x) * inv.x, (rd.y > 0. ? 1. - ro.y : ro.y) * inv.y, inv.z); float t = min(tt.x, min(tt.y, tt.z)); vec3 hit = ro + rd * t;
  vec3 wall = mix(vec3(.62, .5, .38), vec3(.45, .55, .6), h1(cell * 1.7 + sd)); wall = mix(wall, vec3(.65, .42, .4), step(.8, hs)); vec3 room = t == tt.y ? (rd.y > 0. ? vec3(.8) : vec3(.3, .2, .13)) : wall * (t == tt.z ? 1. : .75);
  if (t == tt.z) { vec2 pq = abs(hit.xy - vec2(.35 + .3 * hs, .58)); room = mix(room, vec3(h1(cell + 4.), h1(cell + 7.), .4) * .8, step(pq.x, .13) * step(pq.y, .11)); room = mix(room, vec3(.18, .12, .1), step(hit.y, .3) * step(abs(hit.x - .55), .28)); }
  room *= 1. - .45 * hit.z * step(.0, hit.z); float curt = step(.45, h1(cell + 9.3 + sd)) * step(.12 + .25 * hs, min(g.x, 1. - g.x)) ; curt = (st < 1.5 || st > 2.5 && st < 3.5) ? step(.4, h1(cell + 9.3 + sd)) * (1. - curt) * step(min(g.x, 1. - g.x), .24) : 0.; room = mix(room, vec3(.8, .76, .68) * (.75 + .25 * sin(g.x * 60.)), curt);
  float lit = step(hs, st > 4.5 ? .95 : st > 1.5 && st < 2.5 ? .42 : .55); vec3 warm = mix(vec3(1., .72, .4), vec3(.85, .92, 1.), step(.75, h1(cell + 2.2)));
  vec3 rf = reflect(-vD, nW); rf.xz += (n2(vW.xy * .35 + sd) - .5) * .06; float sk = clamp(rf.y * 1.5 + .12, 0., 1.); vec3 refl = mix(uSkyH, uSkyZ, sk) * (.7 + .5 * smoothstep(.45, .75, fbm(rf.xz / max(.2, abs(rf.y) + .25) * 1.6 + 3.)));
  float fres = mix(.1, 1., pow(1. - clamp(dot(vD, nW), 0., 1.), 4.)); if (st > 1.5 && st < 2.5) fres = mix(.38, 1., fres);
  vec3 glass = room * mix(.16, .012, uNight) + room * warm * lit * uNight * 1.7 + refl * fres * mix(1., .55, uNight);
  glass = mix(glass, vec3(.32, .37, .42) * mix(.75, .1, uNight) + warm * lit * uNight * .5, (1. - fade) * .55); float shade = 1. - .45 * smoothstep(.8, 1., g.y) ;
  vec3 fc = st > 1.5 && st < 2.5 ? vec3(.16, .18, .2) : hb > .5 ? vec3(.75, .74, .7) : vec3(.13, .13, .14); if (st > 4.5) fc = vec3(.1, .1, .12);
  frame *= mix(.35, 1., fade); gE = glass * shade * win * (1. - frame); d = mix(d, mix(vec3(.01), fc, frame), win); gR = mix(.9, .3, win);
  gE = mix(gE, vec3(.62, .75, .85) * mix(.5, .1, uNight), uIce * win * (1. - frame) * smoothstep(.55, 0., min(min(g.x, 1. - g.x), min(g.y, 1. - g.y)) * 3. - n2(vW.xy * 3. + vW.z * 2.) * .4));
}
` + SNOWY;

const PROP = `
vec3 b = vC.rgb * vC.rgb; float k = floor(vC.a * 255. + .5); gR = .75; vec3 tint = d;
if (k == 1.) { d = b * tint; gR = .24; gM = .12; float fr = pow(1. - max(dot(vD, nW), 0.), 4.); gE = mix(uSkyH, uSkyZ, clamp(reflect(-vD, nW).y, 0., 1.)) * (.05 + .5 * fr) * mix(1., .3, uNight); }
else if (k == 2.) { d = b * .6; gR = .06; float fr = .14 + .86 * pow(1. - max(dot(vD, nW), 0.), 4.); gE = mix(uSkyH, uSkyZ, clamp(reflect(-vD, nW).y * 1.4, 0., 1.)) * fr * mix(.95, .3, uNight); }
else if (k == 3.) { d = b; gE = b * mix(.12, 3.2, uNight); gR = .3; } else if (k == 6.) { d = b; gE = b * mix(.08, 1.6, uNight); gR = .3; }
else if (k == 4.) { d = b; gR = .3; gM = .8; }
else if (k == 5.) { float lf = n2(vW.xz * 7. + vW.y * 5.); d = b * tint * (.62 + .7 * lf); gR = .95; gE = d * .1 * (1. - uNight) * max(0., nW.y); }
else if (k == 7.) { d = b; gR = .38; }
else { d = b; }
` + SNOWY;

// ---------- Construcția orașului ----------
const isPark = (i, j) => (i === -1 && j === 0) || (i === 1 && j === -2) || rng(i * 73856093 ^ j * 19349663 ^ 5)() < .13;
const P = [], NR = [], CO = [], FA = [], IX = [];
function quad(a, b, c, d, n, k, f) { const o = P.length / 3; for (const v of [a, b, c, d]) P.push(...v); for (let i = 0; i < 4; i++) { NR.push(...n); const s = i < 2 ? k[3] ?? 1 : 1; CO.push(k[0] * s, k[1] * s, k[2] * s); FA.push(...f[i]); } IX.push(o, o + 1, o + 2, o, o + 2, o + 3); }
function box(x, y, z, w, h, d, c, st = 0, seed = 0, cw = 2.8, fh = 3.4, ao = .72) {
  const k = [...col(c).toArray(), ao], X0 = x - w / 2, X1 = x + w / 2, Z0 = z - d / 2, Z1 = z + d / 2, Y = y + h, m = Math.max(1, Math.round(h / fh)), f = (n, s) => [[0, 0, seed + s, st], [n, 0, seed + s, st], [n, m, seed + s, st], [0, m, seed + s, st]], nx = Math.max(1, Math.round(w / cw)), nz = Math.max(1, Math.round(d / cw)), top = [0, 1, 2, 3].map(() => [0, 0, 0, 0]);
  quad([X0, y, Z1], [X1, y, Z1], [X1, Y, Z1], [X0, Y, Z1], [0, 0, 1], k, f(nx, 0)); quad([X1, y, Z0], [X0, y, Z0], [X0, Y, Z0], [X1, Y, Z0], [0, 0, -1], k, f(nx, 31));
  quad([X1, y, Z1], [X1, y, Z0], [X1, Y, Z0], [X1, Y, Z1], [1, 0, 0], k, f(nz, 57)); quad([X0, y, Z0], [X0, y, Z1], [X0, Y, Z1], [X0, Y, Z0], [-1, 0, 0], k, f(nz, 83));
  quad([X0, Y, Z1], [X1, Y, Z1], [X1, Y, Z0], [X0, Y, Z0], [0, 1, 0], [k[0] * .8, k[1] * .8, k[2] * .8], top);
}
const BRICK = ["#a4553d", "#8d4a38", "#b8805a", "#c9a07a", "#7d5146", "#b56a4a"], STONE = ["#d9cdb6", "#cdbfa6", "#e3dccd", "#bfb5a6", "#d8c3a2"], PLAIN = ["#c4cad2", "#dfe3e6", "#9fb0be", "#e8d9c4", "#a8b8a8"], AWN = ["#c0392b", "#1f7a5c", "#2b5fa8", "#d98e1f", "#7d3c98"];
function building(x, z, w, d, fl, r, y0 = 0, kind) {
  const tall = fl > 12, s = kind || (tall ? (r() < .6 ? 2 : r() < .5 ? 4 : 3) : r() < .5 ? 1 : r() < .7 ? 3 : 4), c = s === 1 ? BRICK[r() * 6 | 0] : s === 3 ? STONE[r() * 5 | 0] : s === 2 ? ["#5b6c7c", "#7a8894", "#46586a"][r() * 3 | 0] : PLAIN[r() * 5 | 0], cw = s === 2 ? 1.9 : s === 4 ? 3.4 : 2.7, sd = r() * 900 | 0, trim = s === 1 ? "#d8cdbb" : s === 2 ? "#3a4652" : "#eee6d6";
  let h = fl * 3.4, y = y0;
  if (!y0) { box(x, 0, z, w + .24, .5, d + .24, "#6f6a64"); box(x, .5, z, w, 4, d, s === 2 ? "#2d353e" : trim, 5, sd, 4.4, 4); y = 4.5; box(x, 4.5, z, w + .5, .32, d + .5, trim); if (s === 1 || s === 3) { const a = AWN[r() * 5 | 0]; for (const g of [-1, 1]) if (r() < .75) box(x + g * w * .25, 3.5, z, w * .4, .12, d + 2.2, a), box(x, 3.5, z + g * d * .25, w + 2.2, .12, d * .4, a); } }
  const steps = tall && r() < .6 ? 3 : 1; let W1 = w, D1 = d;
  for (let i = 0; i < steps; i++) { const hh = Math.round(fl / steps * [1, 1.1, .9][i]) * 3.4; box(x, y, z, W1, hh, D1, c, s, sd + i * 7, cw, 3.4, i ? .85 : .78); if (s === 3 || s === 1) { for (let k = 3; k < hh / 3.4; k += 3) box(x, y + k * 3.4 - .1, z, W1 + .22, .2, D1 + .22, trim); } if (s === 1 && !tall) for (let k = 1; k < hh / 3.4; k++) { const nx = Math.round(W1 / cw); for (const q of [1, nx - 2]) if (q > 0 && q < nx) for (const g of [-1, 1]) { const bx = x - W1 / 2 + (q + .5) * W1 / nx, bz = z + g * (D1 / 2 + .55); box(bx, y + k * 3.4 - .06, bz, 2.3, .16, 1.1, "#c9c2b4"); box(bx, y + k * 3.4 + .1, bz + g * .5, 2.3, .85, .06, "#3a3f47"); box(bx - 1.1, y + k * 3.4 + .1, bz, .06, .85, 1, "#3a3f47"); box(bx + 1.1, y + k * 3.4 + .1, bz, .06, .85, 1, "#3a3f47"); } } y += hh; houses.push({ x0: x - W1 / 2, x1: x + W1 / 2, z0: z - D1 / 2, z1: z + D1 / 2, h: y + 1 }); box(x, y, z, W1 + .7, .45, D1 + .7, trim); if (i < steps - 1) { W1 *= .78; D1 *= .78; } }
  for (const [a, b, e, f] of [[0, D1 / 2, W1, .3], [0, -D1 / 2, W1, .3], [W1 / 2, 0, .3, D1], [-W1 / 2, 0, .3, D1]]) box(x + a, y + .45, z + b, e, .7, f, trim);
  y += .45; const n = 1 + (r() * 3 | 0); for (let i = 0; i < n; i++) { const a = 1.4 + r() * 2.2; box(x + (r() - .5) * (W1 - 5), y, z + (r() - .5) * (D1 - 5), a, 1 + r() * 1.6, a * .8, r() < .5 ? "#8d949c" : "#a8a29a"); }
  if (tall) { box(x, y, z, 4.5, 3.4, 4.5, "#5e6770"); box(x, y + 3.4, z, .25, 11, .25, "#c9ced6"); masts.push([x, y + 14.4, z]); }
  return y;
}
const masts = [];
class Pool {      // multe exemplare: aproape modelul întreg, departe unul simplu
  constructor(name, lo, max, reach, list, shadow = true) { this.list = list; this.reach = reach; this.hi = new THREE.InstancedMesh(geo[name], propMat, max); this.lo = new THREE.InstancedMesh(lo, propMat, Math.max(1, list.length)); this.max = max; for (const m of [this.hi, this.lo]) { m.frustumCulled = false; m.receiveShadow = true; m.setColorAt(0, col("#fff")); scene.add(m); } this.hi.castShadow = shadow; this.o = new THREE.Object3D(); pools.push(this); }
  update(c, dir) {
    const o = this.o; let a = 0, b = 0; for (const q of this.list) { const dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz, (q.y || 0) - c.y); if (d > 330 || dx * dir.x + dz * dir.z < -24) continue; const hi = d < this.reach && a < this.max, m = hi ? this.hi : this.lo, i = hi ? a++ : b++; o.position.set(q.x, q.y || 0, q.z); o.rotation.y = q.r || 0; o.scale.setScalar(q.s ?? 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, q.c); }
    for (const [m, n] of [[this.hi, a], [this.lo, b]]) { m.count = n; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }
}
// geometrie simplă, pentru departe: cutii și conuri în același format ca piesele din Blender
function simple(parts) {
  const p = [], n = [], c = [], ix = []; for (const [g, hex, k, x, y, z] of parts) { const q = g.index ? g.toNonIndexed() : g, o = p.length / 3, a = q.attributes, C = col(hex); for (let i = 0; i < a.position.count; i++) { p.push(a.position.getX(i) + x, a.position.getY(i) + y, a.position.getZ(i) + z); n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); c.push(Math.sqrt(C.r) * 255, Math.sqrt(C.g) * 255, Math.sqrt(C.b) * 255, k); ix.push(o + i); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setAttribute("cl", new THREE.BufferAttribute(new Uint8Array(c), 4, true)); g.setIndex(ix); return g;
}
const Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
async function props() {
  const r = await fetch(new URL("3d/oras.bin?v=1", import.meta.url)); if (!r.ok) throw new Error("oras.bin"); const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), at = 4 + n;
  for (const k in h) { const p = h[k], g = geo[k] = new THREE.BufferGeometry(), q = new Int16Array(b, at + p.p, p.n * 4), v = new Float32Array(p.n * 3); for (let i = 0; i < p.n; i++) for (let j = 0; j < 3; j++) v[i * 3 + j] = q[i * 4 + j] / 32767 * p.s + p.c[j]; g.setAttribute("position", new THREE.BufferAttribute(v, 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(b, at + p.nr, p.n * 4), 4, true)); g.setAttribute("cl", new THREE.BufferAttribute(new Uint8Array(b, at + p.cl, p.n * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, at + p.ix, p.k), 1)); g.box = p; }
}
const CARS = ["#d8362f", "#2f6fd6", "#f4f5f7", "#22262e", "#f2b01e", "#2e9e6b", "#8a93a3", "#e2589a", "#6fb7e8"];
const KIND = { car: [2.1, .98, 1.4], taxi: [2.1, .98, 1.5], bus: [3.6, 1.5, 2.9], crate: [.72, .62, 1.2], ball: [.6, .6, 1.2], duck: [1.1, .95, 1.9], cone: [.34, .3, .85] };   // rază, înălțimea centrului, înălțime
function city() {
  const r = rng(77), trees = [], pines = [], lamps = [], benches = [], parked = [], id = {};
  for (let i = -N; i < N; i++) for (let j = -N; j < N; j++) {
    const cx = (i + .5) * G, cz = (j + .5) * G, dc = Math.hypot(i + .5, j + .5 - 1), first = Math.abs(cx) < G && Math.abs(cz) < G; id[i + "," + j] = 1;
    for (const [a, b, q] of [[-1, 0, 0], [1, 0, 1], [0, -1, 2], [0, 1, 3]]) for (const t of [-12, 12]) { const x = cx + a * 17 + (b ? t : 0), z = cz + b * 17 + (a ? t : 0); lamps.push({ x, z, r: a ? -a * Math.PI / 2 * -1 : b > 0 ? 0 : Math.PI, c: col("#fff") }); }
    for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) for (const t of [-5, 4]) if (r() < .55) { const k = { x: cx + a * 16.4 + (b ? t : 0), z: cz + b * 16.4 + (a ? t : 0), r: r() * 6, s: .85 + r() * .35, c: col().setHSL(.24 + r() * .07, .5 + r() * .15, .2 + r() * .09) }; trees.push(k); }
    for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) for (const t of [-9, 0, 9]) if (r() < .3) parked.push({ x: cx + a * 19.4 + (b ? t : 0), z: cz + b * 19.4 + (a ? t : 0), r: (a ? 0 : Math.PI / 2) + (r() < .5 ? Math.PI : 0), c: col(CARS[r() * 9 | 0]) });
    if (isPark(i, j)) { for (let k = 0; k < 13; k++) { const a = r() * 6.28, R = 10 + r() * 5; if (Math.abs(Math.abs(Math.cos(a)) - Math.abs(Math.sin(a))) < .22) continue; (r() < .3 ? pines : trees).push({ x: cx + Math.cos(a) * R, z: cz + Math.sin(a) * R, r: r() * 6, s: .9 + r() * .7, c: col().setHSL(.25 + r() * .08, .5, .19 + r() * .09) }); } for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; benches.push({ x: cx + Math.cos(a) * 9, z: cz + Math.sin(a) * 9, r: -a - Math.PI / 2, c: col("#fff") }); } continue; }
    const v = r(); if (dc < 3.2 && !first && v < .62) { building(cx, cz, 28, 28, 2 + (r() * 3 | 0), r, 0, r() < .5 ? 4 : 3); building(cx, cz, 17 + r() * 4, 17 + r() * 4, 13 + (r() * 9 | 0), r, 11); }
    else if (v < .5) { building(cx - 7.7, cz, 14, 29, 3 + (r() * (first ? 3 : 7) | 0), r); building(cx + 7.7, cz, 14, 29, 3 + (r() * (first ? 3 : 7) | 0), r); }
    else for (const a of [-7.7, 7.7]) for (const b of [-7.7, 7.7]) building(cx + a, cz + b, 13.6, 13.6, 2 + (r() * (first ? 4 : dc < 3.5 ? 10 : 6) | 0), r);
  }
  for (let k = 0; k < 260; k++) { const a = r() * 6.28, R = G * N * (1.08 + r() * .5) * (1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))); pines.push({ x: Math.cos(a) * R, z: Math.sin(a) * R, r: r() * 6, s: 1.3 + r() * 1.6, c: col().setHSL(.28 + r() * .06, .42, .15 + r() * .07) }); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(NR, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(CO, 3)); g.setAttribute("aF", new THREE.Float32BufferAttribute(FA, 4)); g.setIndex(IX);
  const m = new THREE.Mesh(g, surface({ vertexColors: true, envMapIntensity: .8 }, ["attribute vec4 aF; varying vec4 vF;", "varying vec4 vF;"], ["vF = aF;", ""], FACADE, "facade")); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); P.length = NR.length = CO.length = FA.length = IX.length = 0;
  for (const h of houses) for (let a = Math.floor(h.x0 / 8); a <= Math.floor(h.x1 / 8); a++) for (let b = Math.floor(h.z0 / 8); b <= Math.floor(h.z1 / 8); b++) (cells[a + "," + b] ||= []).push(h);
  const parks = []; for (let i = -N; i < N; i++) for (let j = -N; j < N; j++) if (isPark(i, j)) parks.push(`(p.x==${i}.&&p.y==${j}.)`);
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), surface({}, ["", `float vPark(vec2 p){ return (${parks.join("||")}) ? 1. : 0.; }`], ["", ""], GROUND, "ground")); gm.receiveShadow = true; scene.add(gm);
  // dealuri la orizont
  const hg = new THREE.CylinderGeometry(560, 620, 1, 90, 1, true), hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { const a = Math.atan2(hp.getZ(i), hp.getX(i)); hp.setY(i, hp.getY(i) > 0 ? 42 + 26 * Math.sin(a * 5) + 17 * Math.sin(a * 11 + 1) + 9 * Math.sin(a * 23) : -5); } hg.computeVertexNormals(); scene.add(new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ color: "#58755a", roughness: 1, side: THREE.DoubleSide })));
  const wh = [], tr = (a, h, x, y, z) => [new THREE.ConeGeometry(a, h, 6), "#ffffff", 5, x, y, z], trunk = [new THREE.CylinderGeometry(.14, .18, 2.2, 5), "#4b3826", 0, 0, 1.1, 0];
  const loTree = simple([trunk, [new THREE.IcosahedronGeometry(1.75, 1), "#d9d9d9", 5, 0, 3.5, 0]]), loPine = simple([trunk, tr(1.7, 3.4, 0, 3, 0), tr(1.1, 2.8, 0, 5.1, 0)]), loCar = simple([[Bx(1.75, .62, 4.2), "#ffffff", 1, 0, .66, 0], [Bx(1.45, .5, 2.2), "#1d2a38", 2, 0, 1.18, -.1], [Bx(1.4, .06, 1.6), "#ffffff", 1, 0, 1.45, -.1], [Bx(1.5, .14, .06), "#fff6d8", 3, 0, .72, 2.12], [Bx(1.6, .14, .06), "#e8202a", 6, 0, .75, -2.12]]), loLamp = simple([[Bx(.12, 5.6, .12), "#39414d", 4, 0, 2.8, 0], [Bx(.3, .1, 1.5), "#ffe7b0", 3, 0, 5.6, .8]]);
  new Pool("tree", loTree, 34, 55, trees.filter((_, i) => i % 2)); new Pool("tree2", loTree, 34, 55, trees.filter((_, i) => !(i % 2))); new Pool("pine", loPine, 60, 90, pines); new Pool("lamp", loLamp, 40, 60, lamps); new Pool("bench", simple([[Bx(1.8, .1, .5), "#a56c3a", 0, 0, .45, 0]]), 10, 40, benches);
  for (let i = 0; i < 40; i++) traffic.push({ ax: i % 2, k: (r() * (2 * N - 1) | 0) - N + 1, d: r() < .5 ? 1 : -1, p: (r() * 2 - 1) * G * N, v: 7 + r() * 5, c: col(CARS[r() * 9 | 0]), s: 1, x: 0, z: 0 });
  new Pool("car", loCar, 14, 60, [...parked, ...traffic]);
}
// cerul: culori, nori, soare, lună, stele
function makeSky() {
  sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...U, uSun: { value: V() }, uMoon: { value: V() }, uGlow: { value: 0 } }, vertexShader: "varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position.z = gl_Position.w * .99999; }",
    fragmentShader: `varying vec3 vD; uniform vec3 uSun, uMoon; uniform float uGlow; ${NOISE}
    void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0., 1.); vec3 c = mix(uSkyH, uSkyZ, pow(h, .55)); float s = max(dot(d, uSun), 0.);
      c += vec3(1., .45, .2) * uGlow * pow(1. - h, 3.) * (.35 + .65 * s); c += vec3(1., .8, .5) * (pow(s, 350.) * 6. + pow(s, 12.) * .22) * (1. - uNight);
      vec2 p = d.xz / (d.y + .16); float cl = smoothstep(.5, .82, fbm(p * 1.15 + uTime * .006)) * smoothstep(.02, .22, d.y); float sh = fbm(p * 1.15 + uSun.xz * .12 + uTime * .006); vec3 cc = mix(vec3(1.05), vec3(.72, .78, .87), smoothstep(.5, .95, sh)); cc = mix(cc, vec3(.09, .11, .2), uNight); cc += vec3(.9, .35, .12) * uGlow * .5; c = mix(c, cc, cl * mix(.88, .55, uNight));
      vec2 q = vec2(atan(d.z, d.x) * 42., d.y * 60.); vec2 i = floor(q); vec2 f = fract(q) - .5; float r = h1(i); f += (vec2(h1(i + 3.), h1(i + 8.)) - .5) * .6; c += uNight * step(.86, r) * smoothstep(.12, 0., length(f)) * (.6 + .4 * sin(uTime * 2. + r * 90.)) * (1. - cl) * step(.03, d.y) * 1.3;
      float m = dot(d, uMoon), md = smoothstep(.9982, .9985, m); vec3 mt = vec3(1., .97, .88) * (.72 + .4 * n2(d.xy * 90.)); c = mix(c, mt, md * smoothstep(.2, .7, uNight)); c += vec3(.4, .5, .8) * pow(max(m, 0.), 90.) * .5 * uNight;
      gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
}
// particule: praf, scântei, artificii
class Fx {
  constructor(n) {
    this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n); this.a = Array.from({ length: n }, () => null); const g = this.g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(this.p, 3)); g.setAttribute("aC", new THREE.BufferAttribute(this.c, 4)); g.setAttribute("aS", new THREE.BufferAttribute(this.s, 1)); this.u = { uK: { value: 600 } };
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: "attribute vec4 aC; attribute float aS; varying vec4 vC; uniform float uK; void main(){ vC = aC; vec4 m = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * m; gl_PointSize = clamp(aS * uK / -m.z, 0., 120.); }",
      fragmentShader: "varying vec4 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .0, d) * abs(vC.a); if (a < .004) discard; if (vC.a < 0.) gl_FragColor = vec4((vC.rgb * a + smoothstep(.35, 0., d) * a * .8), a * .25); else gl_FragColor = vec4(vC.rgb * a, a); }" })); this.m.frustumCulled = false; scene.add(this.m);
  }
  add(o) { this.a[this.i] = { t: 0, l: 1, g: 0, dr: 0, s: .3, gr: 0, ...o }; this.i = (this.i + 1) % this.n; }
  step(dt) { this.u.uK.value = R.domElement.height * .9; for (let i = 0; i < this.n; i++) { const q = this.a[i]; if (!q) { this.s[i] = 0; continue; } q.t += dt; if (q.t > q.l) { this.a[i] = null; this.s[i] = 0; continue; } const k = 1 - q.t / q.l, f = Math.exp(-q.dr * dt); q.v.multiplyScalar(f); q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); this.p.set([q.p.x, q.p.y, q.p.z], i * 3); this.c.set([q.c.r, q.c.g, q.c.b, (q.add ? -1 : 1) * (q.al ?? 1) * Math.min(1, k * 2)], i * 4); this.s[i] = q.s + q.gr * q.t; } for (const k in this.g.attributes) this.g.attributes[k].needsUpdate = true; }
}
const dust = (p, n, sp, c = "#d9cdb8") => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28); fx.add({ p: V(p.x + Math.cos(a) * .4, p.y + .15, p.z + Math.sin(a) * .4), v: V(Math.cos(a) * sp * rnd(.4, 1), rnd(.3, 1.6), Math.sin(a) * sp * rnd(.4, 1)), c: col(U.uIce.value > .5 ? "#ffffff" : c), l: rnd(.7, 1.4), dr: 2.4, s: .5, gr: 1.4, al: .42 }); } };
const spark = (p, n, c, sp = 3, s = .16) => { for (let i = 0; i < n; i++) fx.add({ p: p.clone(), v: V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(sp * rnd(.3, 1)), c: col(c), l: rnd(.4, .9), dr: 2, s, add: true }); };
const roof = (x, z) => { let h = 0; for (const b of cells[Math.floor(x / 8) + "," + Math.floor(z / 8)] || []) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) h = Math.max(h, b.h); return h; };

// ---------- Obiectele care pot fi împinse, ridicate, mărite ----------
const SLOTS = [[-4.6, 9], [4.6, 9.5], [-2, 13], [2.4, 14.5], [-5, 17], [5, 18.5], [0, 20], [-2.7, 25], [2.9, 27]];
const START = ["crate", "ball", "taxi", "duck", "car", "crate", "cone", "bus", "car"];
class Thing {
  constructor(kind, slot) { this.kind = kind; this.slot = slot; this.base = 1; this.k = this.to = 1; this.p = V(); this.v = V(); this.w = V(); this.q = new THREE.Quaternion(); this.yaw = 0; this.up = 0; this.far = 0; const m = this.m = new THREE.InstancedMesh(geo[kind], propMat, 1); m.setMatrixAt(0, new THREE.Matrix4()); m.setColorAt(0, col(kind === "taxi" ? "#ffc21c" : kind === "bus" ? "#e23b34" : kind === "car" ? pick(CARS) : "#fff")); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
  get r() { return KIND[this.kind][0] * this.k; } get hc() { return KIND[this.kind][1] * this.k; }
  drop(h, high = 14) { const [a, b] = this.slot, c = Math.cos(h), s = Math.sin(h), hm = world.hero; this.p.set(hm.x - a * c + b * s, high + rnd(0, 6), hm.z + a * s + b * c); this.v.set(0, 0, 0); this.w.set(0, 0, 0); this.yaw = h + ({ bus: Math.PI / 2 * 0 + Math.PI, duck: Math.PI + rnd(-.4, .4) }[this.kind] ?? rnd(-.5, .5) + Math.PI * .8); this.q.setFromAxisAngle(V(0, 1, 0), this.yaw); this.far = 0; this.k = .01; this.to = this.base; }
  step(dt, w) {
    this.k = near(this.k, this.to, 5, dt); const lift = w.lift && this.p.distanceTo(w.pos) < 60 ? 1 : 0; this.up = near(this.up, lift, 3, dt); const hc = this.hc, fl = hc + 0;
    if (lift) { const aim = hc + 2.6 + Math.sin(U.uTime.value * 1.7 + this.slot[0]) * .5 + (this.slot[1] % 4) * .55; this.v.y += ((aim - this.p.y) * 5 - this.v.y * 3.2) * dt; this.v.x *= 1 - dt; this.v.z *= 1 - dt; this.w.lerp(V(Math.sin(this.slot[0] * 3) * .5, .7, Math.cos(this.slot[1]) * .4), dt); }
    else this.v.y -= 20 * dt;
    this.p.addScaledVector(this.v, dt);
    const rh = roof(this.p.x, this.p.z); if (rh > this.p.y - hc) { this.p.x -= this.v.x * dt * 1.5; this.p.z -= this.v.z * dt * 1.5; const inx = roof(this.p.x + this.v.x * dt * 2, this.p.z) > this.p.y - hc; if (inx) this.v.x *= -.45; else this.v.z *= -.45; if (Math.hypot(this.v.x, this.v.z) < .5) { const a = Math.round(this.p.x / G) * G, b = Math.round(this.p.z / G) * G; if (Math.abs(this.p.x - a) < Math.abs(this.p.z - b)) this.p.x += Math.sign(a - this.p.x) * dt * 6; else this.p.z += Math.sign(b - this.p.z) * dt * 6; } }
    let ground = false; if (this.p.y < fl) { this.p.y = fl; ground = true; if (this.v.y < -5) { dust(V(this.p.x, 0, this.p.z), 6, 2 + this.r, "#c9c2b6"); w.thud = Math.max(w.thud, -this.v.y * this.r * .05); } this.v.y = this.v.y < -3 ? -this.v.y * (this.kind === "ball" ? .72 : this.kind === "duck" ? .5 : .28) : 0; }
    const sp = Math.hypot(this.v.x, this.v.z); if (ground) { const f = Math.exp(-(this.kind === "ball" ? .7 : 1.9) * (U.uIce.value > .5 ? .35 : 1) * dt); this.v.x *= f; this.v.z *= f; if (this.kind === "ball") this.w.set(this.v.z / this.r, 0, -this.v.x / this.r); else this.w.multiplyScalar(Math.exp(-3 * dt)); }
    const a = this.w.length(); if (a > .01) this.q.premultiply(new THREE.Quaternion().setFromAxisAngle(this.w.clone().divideScalar(a), a * dt));
    if (!lift && this.kind !== "ball" && this.p.y - fl < 1.2 && sp < 6) { const f = V(0, 0, 1).applyQuaternion(this.q), y = Math.atan2(f.x, f.z); this.q.slerp(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), y), 1 - Math.exp(-5 * dt)); }
    const d = Math.hypot(this.p.x - w.pos.x, this.p.z - w.pos.z), fw = V(Math.sin(w.h), 0, Math.cos(w.h)), ahead = (this.p.x - w.pos.x) * fw.x + (this.p.z - w.pos.z) * fw.z; if (w.mode === "ground" && !w.lift && (d > 38 || ahead < 2 && d > 7) && sp < 5) { this.far += dt; if (this.far > 2.2) { this.base = 1; this.drop(w.h); } } else this.far = 0;
    this.m.scale.setScalar(this.k); this.m.quaternion.copy(this.q); this.m.position.copy(this.p).add(V(0, -hc, 0).applyQuaternion(this.q));
  }
}
function capeMesh() { const g = new THREE.PlaneGeometry(1, 1, 10, 14); const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: "#d1202f", roughness: .5, sheen: 1, sheenColor: col("#ff8a7a"), sheenRoughness: .4, side: THREE.DoubleSide })); m.castShadow = true; m.frustumCulled = false; m.name = "pelerina"; return m; }
function moveCape(t, wind, w) {
  const p = cape.geometry.attributes.position, L = S.bones.uaL, R0 = S.bones.uaR, a = V(L.x * .62, S.rest.uaL.y + .05, L.z - .085), b = V(R0.x * .62, S.rest.uaR.y + .05, R0.z - .085); let i = 0;
  for (let r = 0; r < 15; r++) for (let c = 0; c < 11; c++, i++) { const v = r / 14, u = c / 10, s = u * 2 - 1, open = 1 + v * (.55 + wind * .35), x = mix(b.x, a.x, .5) + (a.x - b.x) / 2 * s * open, len = .98 * v, fold = Math.sin(s * 7.5 + Math.sin(t * 1.1) * .5) * .035 * v * (1 - wind * .4), fl = Math.sin(t * (4 + wind * 7) - v * 5 + s * 1.3) * (.02 + .075 * wind) * v, back = .06 * Math.sin(v * 3) + v * (.13 + .22 * wind * (1 - w)); p.setXYZ(i, x, mix(b.y, a.y, .5) - len * Math.cos(.15 + wind * .2) + Math.abs(s) * .02, a.z - .035 * (1 - s * s) - back - fold - fl); }
  p.needsUpdate = true; cape.geometry.computeVertexNormals();
}
const starGeo = () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .52 : 1.15; s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: true, bevelSize: .12, bevelThickness: .14, bevelSegments: 3 }).center(); };

let booting = null;
export const load = D3 => booting ||= (async () => {
  S = D3.stage(); R = S.R; await props(); scene = new THREE.Scene(); scene.environment = S.env; scene.fog = new THREE.Fog("#cfe6f7", 130, 520); cam = new THREE.PerspectiveCamera(55, 1, .15, 1000);
  propMat = surface({ envMapIntensity: .9 }, ["attribute vec4 cl; varying vec4 vC;", "varying vec4 vC;"], ["vC = cl;\n#ifdef USE_INSTANCING\nif (cl.a * 255. > 4.5 && cl.a * 255. < 5.5) { vec3 o = instanceMatrix[3].xyz; transformed.xz += sin(uTime * 1.3 + o.x + position.y) * .035 * position.y * .5; }\n#endif", ""], PROP, "prop");
  sun = new THREE.DirectionalLight("#fff", 3); sun.castShadow = true; const big = Math.min(innerWidth, innerHeight) > 600; sun.shadow.mapSize.setScalar(big ? 2048 : 1024); sun.shadow.bias = -.0004; sun.shadow.normalBias = .05; scene.add(sun, sun.target); hemi = new THREE.HemisphereLight("#cfe4ff", "#7d7468", 1); scene.add(hemi); heroLight = new THREE.PointLight("#ffe2b8", 0, 9, 1.6); scene.add(heroLight);
  makeSky(); city(); pivot = new THREE.Group(); scene.add(pivot); cape = capeMesh(); fx = new Fx(1600);
  const add = (g, c, o = {}) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, ...o })); m.visible = false; scene.add(m); return m; };
  ring = add(new THREE.TorusGeometry(1, .06, 8, 48), "#7fe3ff"); glow = add(new THREE.RingGeometry(.86, 1, 48).rotateX(-Math.PI / 2), "#ffd84a"); orb = add(new THREE.SphereGeometry(1, 20, 14), "#9be8ff"); beam = add(new THREE.CylinderGeometry(.12, .03, 1, 10, 1, true).translate(0, .5, 0).rotateX(Math.PI / 2), "#7fe3ff", { opacity: .55 });
  starMesh = new THREE.Mesh(starGeo(), new THREE.MeshStandardMaterial({ color: "#ffc61a", metalness: .5, roughness: .22, emissive: "#ff9d00", emissiveIntensity: .55 })); starMesh.visible = false; scene.add(starMesh);
  birds = new THREE.InstancedMesh(geo.bird, propMat, 9); balloons = new THREE.InstancedMesh(geo.balloon, propMat, 4); for (const m of [birds, balloons]) { m.frustumCulled = false; for (let i = 0; i < m.count; i++) m.setColorAt(i, col("#fff")); scene.add(m); }
  const sg = new THREE.BufferGeometry(), sp = new Float32Array(1400 * 3).map(() => Math.random()); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  snow = new THREE.Points(sg, new THREE.ShaderMaterial({ uniforms: { ...U, uC: { value: V() }, uK: { value: 600 } }, transparent: true, depthWrite: false, vertexShader: "uniform float uTime, uK; uniform vec3 uC; varying float a; void main(){ vec3 b = vec3(44., 30., 44.); vec3 p = position * b; p.y -= uTime * (2. + position.x); p.x += sin(uTime + position.z * 40.) * 1.2; p = mod(p - uC, b) + uC - b * .5; vec4 m = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; a = smoothstep(26., 10., -m.z); gl_PointSize = .15 * uK / max(-m.z, .5); }", fragmentShader: "uniform float uIce, uNight; varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(mix(1., .75, uNight)), smoothstep(1., .3, d) * a * uIce * .9); }" })); snow.frustumCulled = false; scene.add(snow);
  world = { things: [], night: 0, nightTo: 0, ice: 0, iceTo: 0, thud: 0, ev: new Set(), pos: V(), vel: V(), h: 0, mode: "ground", hero: { x: 0, z: 0 }, camP: V(0, 4, -9), camL: V(), pitch: 0, roll: 0, lift: false, shake: 0, hands: [V(), V()], stars: 0 };
  world.things = SLOTS.map((s, i) => new Thing(START[i], s)); reset();
})().catch(e => { booting = null; throw e; });

export function reset() { const w = world; Object.assign(w, { night: 0, nightTo: 0, ice: 0, iceTo: 0, h: 0, mode: "ground", lift: false, size: null, target: null, pitch: 0, roll: 0, shake: 0, star: null, wantStar: false, vy: 0, first: true, focus: null }); w.pos.set(0, 0, 0); w.vel.set(0, 0, 0); w.hero.x = w.hero.z = 0; w.ev.clear(); w.things.forEach(t => { t.base = 1; t.drop(0, 0); t.k = 1; t.p.y = t.hc; }); }
// ---------- Puterile ----------
const fwd = () => V(Math.sin(world.h), 0, Math.cos(world.h));
export const act = {
  push(power = 1) { const w = world, f = fwd(); w.ringT = 0; w.shake = .5; let n = 0; const o = w.hands[0].clone().add(w.hands[1]).multiplyScalar(.5); spark(o, 40, "#9be8ff", 9, .22); if (w.mode !== "ground") { w.boost = 1; w.ev.add("push"); return 0; } for (const t of w.things) { const d = t.p.clone().sub(w.pos); d.y = 0; const l = d.length(); d.normalize(); if (l < 42 && d.dot(f) > .1) { const k = power * (26 - l * .32) / Math.max(.75, Math.sqrt(t.k)); t.v.addScaledVector(d.lerp(f, .55).normalize(), k); t.v.y += rnd(6, 11) * power; t.w.set(rnd(-1, 1) * 5, rnd(-3, 3), rnd(-1, 1) * 5); n++; } } w.ev.add("push"); return n; },
  day() { world.nightTo = 0; world.ev.add("day"); }, night() { world.nightTo = 1; world.ev.add("night"); },
  ice(on) { world.iceTo = on ? 1 : 0; world.ev.add(on ? "ice" : "thaw"); const p = world.pos; for (let i = 0; i < 70; i++) { const a = i / 70 * 6.28; fx.add({ p: V(p.x, p.y + 1, p.z), v: V(Math.cos(a) * 16, rnd(0, 3), Math.sin(a) * 16), c: col(on ? "#d8f3ff" : "#ffc36b"), l: 1.4, dr: 1, s: .5, gr: .7, al: .7 }); } },
  jump() { const w = world; if (w.mode !== "ground") return; w.mode = "jump"; w.vy = 40; dust(w.pos, 26, 7); w.shake = .4; w.ev.add("jump"); },
  fly() { const w = world; if (w.mode === "fly") return; if (w.mode === "ground") dust(w.pos, 18, 5); w.mode = "fly"; w.lift = false; w.size = null; w.goal = null; w.ev.add("fly"); },
  land() { const w = world; if (w.mode !== "fly") return; w.mode = "land"; const f = fwd(), c = k => Math.round(k / G) * G, x = w.pos.x + f.x * 26, z = w.pos.z + f.z * 26, L = G * (N - 1); w.goal = { x: clamp(c(x), -L, L), z: clamp(c(z), -L, L) }; },
  fireworks() { const w = world, f = fwd(), n = 6; for (let i = 0; i < n; i++) setTimeout(() => { const s = V(-f.z, 0, f.x), p = w.pos.clone().addScaledVector(f, rnd(55, 85)).addScaledVector(s, rnd(-30, 30)); p.y = w.pos.y + rnd(15, 32); const c = pick(["#ff4d6a", "#ffd23c", "#5fd0ff", "#7dff8a", "#d68cff", "#ff9a3c"]), c2 = pick(["#ffffff", "#ffe9a0", c]), v = rnd(13, 20); for (let k = 0; k < 130; k++) { const d = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(v * (k % 5 ? 1 : .5)); fx.add({ p: p.clone(), v: d, c: col(k % 5 ? c : c2), l: rnd(1.3, 2.2), dr: 1.5, g: 4, s: 1.15, add: true }); } w.boom?.(); w.flash = 1; w.flashC = c; }, i * 420); w.ev.add("fireworks"); },
  // d: 0 palmele lipite, 1 palmele depărtate
  size(d) { const w = world, f = fwd(); if (d == null) { w.size = null; w.target = null; return; } if (!w.target) { let b = 1e9; for (const t of w.things) { const q = t.p.clone().sub(w.pos), a = q.dot(f), s = Math.abs(q.x * f.z - q.z * f.x); if (a < 3 || a > 34) continue; const c = (w.focus === t ? -100 : 0) + a * .6 + s * 1.6; if (c < b) { b = c; w.target = t; } } } w.size = d; const t = w.target; if (t) { t.to = t.base = Math.exp(mix(Math.log(.28), Math.log(t.kind === "bus" ? 2.2 : 3.2), clamp(d, 0, 1))); if (t.k > 1.9) w.ev.add("grow"); if (t.k < .5) w.ev.add("shrink"); } },
  lift(on) { const w = world; if (w.mode !== "ground") on = false; if (on && !w.lift) w.ev.add("lift"); w.lift = on; },
};
// pregătește scena pentru o misiune: obiectul „kind” ajunge în față, cu mărimea dată
export function stagePiece(kind, scale) { const w = world, t = w.things.find(q => q.kind === kind); if (!t) return null; t.base = scale; const s = t.slot, o = w.things.find(q => q.slot === SLOTS[2]); if (o !== t) { o.slot = s; t.slot = SLOTS[2]; o.drop(w.h); } t.drop(w.h); t.to = scale; w.focus = t; return t; }

// ---------- O imagine ----------
let slow = 0, eco = 0, frame = 0;
export function draw(ctx, D3, J, look, o) {
  const w = world, dt = o.dt, T = U.uTime.value += dt, W = o.w, H = o.h; slow = slow * .96 + dt * .04; if (slow > .042 && eco < 3 && frame > 40) { eco++; slow = 0; if (eco === 2) { sun.shadow.mapSize.setScalar(512); sun.shadow.map?.dispose(); sun.shadow.map = null; } if (eco === 3) sun.castShadow = false; } frame++;
  S.resize(W, H, eco ? Math.max(.6, 1 - (eco - 1) * .2) : Math.min(devicePixelRatio || 1, 1.5));
  // zi / noapte, iarnă
  const step = dt / 2.6; w.night += clamp(w.nightTo - w.night, -step, step); w.ice += clamp(w.iceTo - w.ice, -step, step); const n = w.night, e = n * n * (3 - 2 * n), gl = Math.exp(-((n - .45) ** 2) * 28); U.uNight.value = e; U.uIce.value = w.ice; w.flash = near(w.flash || 0, 0, 5, dt);
  U.uSkyH.value.set("#cbe3f4").lerp(col("#dfe9f0"), w.ice * .6).lerp(col("#141c3a"), e).lerp(sunset, gl * .6); U.uSkyZ.value.set("#3f8fdc").lerp(col("#9fbdd6"), w.ice * .6).lerp(col("#050818"), e).lerp(col("#6a5a9a"), gl * .4); scene.fog.color.copy(U.uSkyH.value); const hi = w.pos.y; scene.fog.near = 130 + hi; scene.fog.far = 520 + hi * 2;
  const sa = mix(.86, -.35, e), su = sky.material.uniforms.uSun.value.set(.82 * Math.cos(sa), Math.sin(sa), -.35 * Math.cos(sa)).normalize(), ma = mix(-.4, .33, e), mo = sky.material.uniforms.uMoon.value.set(-.1 * Math.cos(ma), Math.sin(ma), .95 * Math.cos(ma)).normalize(); sky.material.uniforms.uGlow.value = gl;
  const isDay = n < .5, li = Math.abs(n - .5) * 2, dir = isDay ? su : mo; sun.color.set(isDay ? "#fff0d8" : "#8fb0ff").lerp(sunset, isDay ? gl * .7 : 0); sun.intensity = (isDay ? 3.1 : 1.15) * Math.min(1, li * 1.6); hemi.intensity = mix(1.05, .62, e) + w.flash * 1.6; hemi.color.set("#cfe4ff").lerp(col("#5a72c0"), e); if (w.flash > .02) hemi.color.lerp(col(w.flashC), w.flash * .7); hemi.groundColor.set("#8a7f70").lerp(col("#2a2740"), e); scene.environmentIntensity = mix(.5, .16, e);
  // eroul
  const g = o.g || {}, f = fwd(); w.shake = near(w.shake, 0, 4, dt); if (w.thud > .3) { w.shake = Math.max(w.shake, Math.min(.35, w.thud * .3)); w.thud = 0; w.onThud?.(); }
  let tp = 0, tr = 0; if (w.boost) w.boost = Math.max(0, w.boost - dt * .5);
  if (w.mode === "jump") { w.vy -= 21 * dt; w.pos.y += w.vy * dt; if (w.pos.y <= 0) { w.pos.y = 0; w.mode = "ground"; dust(w.pos, 40, 9); w.shake = .9; w.onThud?.(); for (const t of w.things) if (t.p.distanceTo(w.pos) < 30) { t.v.y += rnd(5, 8); t.w.set(rnd(-2, 2), rnd(-1, 1), rnd(-2, 2)); } } }
  if (w.mode === "fly" || w.mode === "land") {
    let turn = clamp(-(g.bank || 0) * 1.5, -1.1, 1.1), speed = (g.wings ? 19 : 11) + (w.boost || 0) * 22, vy = 0; const far = Math.max(Math.abs(w.pos.x), Math.abs(w.pos.z));
    if (w.mode === "land") { const dx = w.goal.x - w.pos.x, dz = w.goal.z - w.pos.z, d = Math.hypot(dx, dz), want = d > 6 ? Math.atan2(dx, dz) : Math.round(w.h / (Math.PI / 2)) * Math.PI / 2, dh = Math.atan2(Math.sin(want - w.h), Math.cos(want - w.h)); turn = clamp(dh * 2.4, -1.8, 1.8); speed = d > 3 ? Math.min(20, d * .9) * Math.max(.15, Math.cos(dh)) : 0; w.pos.x = near(w.pos.x, w.goal.x, d < 6 ? 2.4 : 0, dt); w.pos.z = near(w.pos.z, w.goal.z, d < 6 ? 2.4 : 0, dt); vy = d < 5 ? -Math.min(16, 3 + w.pos.y * .9) : 0; if (w.pos.y <= .05 && d < 5) { w.pos.y = 0; w.mode = "ground"; w.vel.set(0, 0, 0); w.h = Math.round(w.h / (Math.PI / 2)) * Math.PI / 2; w.pos.x = w.goal.x; w.pos.z = w.goal.z; w.hero.x = w.pos.x; w.hero.z = w.pos.z; dust(w.pos, 20, 5); w.things.forEach(t => { if (t.p.distanceTo(w.pos) > 34 || t.p.clone().sub(w.pos).dot(fwd()) < 3) { t.base = 1; t.drop(w.h); } }); w.ev.add("land"); } }
    else { if (far > EDGE) { const dh = Math.atan2(-w.pos.x, -w.pos.z) - w.h; turn += clamp(Math.atan2(Math.sin(dh), Math.cos(dh)) * 2, -1, 1) * clamp((far - EDGE) / 20, 0, 1.6); } let need = 0; for (const q of [0, 8, 18, 30, 44]) need = Math.max(need, roof(w.pos.x + f.x * q, w.pos.z + f.z * q)); const aim = Math.max(need + 7, g.up ? w.pos.y + 14 : w.starY ?? 30); vy = clamp((Math.min(aim, 120) - w.pos.y) * 1.1, -9, 17); }
    if (w.mode !== "ground") { w.h += turn * dt; const nf = fwd(); w.vel.lerp(V(nf.x * speed, vy, nf.z * speed), 1 - Math.exp(-2.6 * dt)); w.pos.addScaledVector(w.vel, dt); if (w.pos.y < 0) w.pos.y = 0; tp = clamp(Math.hypot(w.vel.x, w.vel.z) / 19, 0, 1) * 1.12 * (w.mode === "land" && Math.hypot(w.goal.x - w.pos.x, w.goal.z - w.pos.z) < 8 ? .15 : 1); tr = -turn * .55; }
    if (Math.random() < .35) fx.add({ p: w.pos.clone().addScaledVector(f, rnd(10, 26)).add(V(rnd(-9, 9), rnd(-6, 7), rnd(-9, 9))), v: w.vel.clone().multiplyScalar(-.3), c: col("#ffffff"), l: .7, s: .12, al: .5 });
  }
  w.pitch = near(w.pitch, tp, 3.2, dt); w.roll = near(w.roll, tr, 3, dt); J.nod = -w.pitch * .8;
  const palms = D3.actor(J, look, o.skin, o.blink), root = S.root; if (root.parent !== pivot) { pivot.add(root); root.add(cape); } cape.visible = true; root.position.set(0, -S.foot - .95 + .035, 0); root.rotation.set(0, 0, 0); pivot.position.set(w.pos.x, w.pos.y + .95, w.pos.z); pivot.rotation.set(w.pitch, w.h, w.roll, "YZX"); pivot.updateMatrixWorld(true);
  heroLight.intensity = 26 * e; heroLight.position.copy(w.pos).addScaledVector(f, -2.4).add(V(-f.z * 1.2, 3.2, f.x * 1.2));
  const wind = clamp(w.vel.length() / 19 + Math.abs(w.vy && w.mode === "jump" ? w.vy / 40 : 0), 0, 1); moveCape(T, w.mode === "ground" ? .12 : wind, w.pitch); palms.forEach((p, i) => w.hands[i].copy(p).applyMatrix4(root.matrixWorld));
  for (const t of w.things) t.step(dt, w);
  for (let i = 0; i < w.things.length; i++) for (let j = i + 1; j < w.things.length; j++) { const a = w.things[i], b = w.things[j], d = b.p.clone().sub(a.p); d.y *= .6; const l = d.length() || 1, m = (a.r + b.r) * .92 - l; if (m > 0) { d.y = 0; d.divideScalar(l); const k = a.r / (a.r + b.r); a.p.addScaledVector(d, -m * (1 - k) * .5); b.p.addScaledVector(d, m * k * .5); const rv = b.v.clone().sub(a.v).dot(d); if (rv < 0) { a.v.addScaledVector(d, rv * (1 - k)); b.v.addScaledVector(d, -rv * k); } } }
  if (w.mode === "ground") for (const t of w.things) { const d = t.p.clone().sub(w.pos); d.y = 0; const l = d.length() || 1, m = t.r + 1.3 - l; if (m > 0) t.p.addScaledVector(d.divideScalar(l), m); }
  // steaua de prins în zbor
  if (w.wantStar && (w.mode === "fly")) { if (!w.star || w.star.clone().sub(w.pos).dot(f) < -4) { const a = w.h + rnd(-.38, .38), d = 58; w.star = V(w.pos.x + Math.sin(a) * d, 0, w.pos.z + Math.cos(a) * d); let need = 0; for (let x = -10; x <= 10; x += 5) for (let z = -10; z <= 10; z += 5) need = Math.max(need, roof(w.star.x + x, w.star.z + z)); w.star.y = Math.max(need + 9, rnd(24, 40)); } w.starY = w.star.y - .8; const d = w.star.distanceTo(w.pos.clone().setY(w.pos.y + 1)); if (d < 24) w.star.lerp(w.pos.clone().add(V(0, 1.2, 0)), 1 - Math.exp(-(d < 10 ? 5 : .9) * dt)); if (d < 4) { spark(w.star, 60, "#ffd23c", 9, .4); w.star = null; w.stars++; w.ev.add("star"); } } else { w.star = null; w.starY = null; }
  starMesh.visible = !!w.star; if (w.star) { starMesh.position.copy(w.star); starMesh.rotation.y = T * 2.2; starMesh.scale.setScalar(1.5 + Math.sin(T * 4) * .08); if (Math.random() < .5) spark(w.star.clone().add(V(rnd(-2, 2), rnd(-2, 2), rnd(-2, 2))), 1, "#ffe27a", .6, .3); }
  // efecte: undă, sferă de energie, rază, cercul de sub obiectul ales
  if (w.ringT != null) { w.ringT += dt; const k = w.ringT / .8; ring.visible = k < 1; ring.position.copy(w.pos).addScaledVector(f, 1 + k * 26).add(V(0, 1.4 + k * 1.5, 0)); ring.rotation.y = w.h; ring.scale.setScalar(.6 + k * 7.5); ring.material.opacity = (1 - k) * .9; if (k >= 1) w.ringT = null; }
  const t = w.size != null && w.target; orb.visible = beam.visible = glow.visible = !!t; if (t) { const m = w.hands[0].clone().add(w.hands[1]).multiplyScalar(.5).addScaledVector(f, .12), d = w.hands[0].distanceTo(w.hands[1]); orb.position.copy(m); orb.scale.setScalar(clamp(d * .3, .07, .3) * (1 + Math.sin(T * 14) * .06)); orb.material.opacity = .75; beam.position.copy(m); beam.lookAt(t.p); const l = t.p.distanceTo(m); beam.scale.set(1.4, 1.4, l); beam.material.opacity = .32 + Math.sin(T * 20) * .08; glow.position.set(t.p.x, .06, t.p.z); glow.scale.setScalar(t.r * 1.35 + .3); glow.material.opacity = .85; if (Math.random() < .6) spark(t.p.clone().add(V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(t.r)), 1, "#9be8ff", 1.5, .2); }
  if (w.lift) for (const q of w.things) if (Math.random() < .25) fx.add({ p: V(q.p.x + rnd(-1, 1) * q.r, .2, q.p.z + rnd(-1, 1) * q.r), v: V(0, rnd(2, 5), 0), c: col("#b48cff"), l: .9, s: .22, add: true });
  // trafic, păsări, baloane
  const hx = Math.round(w.pos.x / G), hz = Math.round(w.pos.z / G), low = w.pos.y < 25; for (const c of traffic) { const v = c.v * (1 - w.ice * .85); c.p += c.v * c.d * dt * (1 - w.ice * .8); if (Math.abs(c.p) > G * N) c.p = -G * N * c.d; const l = c.k * G, off = 2.9 * c.d; if (c.ax) { c.x = l - off; c.z = c.p; c.r = c.d > 0 ? 0 : Math.PI; } else { c.x = c.p; c.z = l + off; c.r = c.d > 0 ? Math.PI / 2 : -Math.PI / 2; } c.s = near(c.s, low && (c.ax ? c.k === hx : c.k === hz) ? 0 : 1, 2, dt); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(); for (let i = 0; i < 9; i++) { const a = T * .22 + i * .17 + (i % 3) * .1, r = 38 + (i % 4) * 5; Q.setFromEuler(new THREE.Euler(0, -a, 0)); M.compose(V(w.pos.x * .98 + Math.cos(a) * r, Math.max(26, w.pos.y + 6) + (i % 3) * 3, w.pos.z + 30 + Math.sin(a) * r), Q, V(1.5, 1.5 + Math.sin(T * 9 + i) * 5, 1.5)); birds.setMatrixAt(i, M); } birds.instanceMatrix.needsUpdate = true; birds.visible = e < .5;
  [[70, 58, 120], [-95, 74, 150], [150, 66, -60], [-40, 88, 230]].forEach(([x, y, z], i) => { M.makeTranslation(x + Math.sin(T * .05 + i) * 14, y + Math.sin(T * .3 + i * 2) * 2, z + Math.cos(T * .04 + i) * 14); balloons.setMatrixAt(i, M); }); balloons.instanceMatrix.needsUpdate = true;
  // camera: în spatele eroului, ușor deasupra
  const air = clamp(w.pos.y / 12, 0, 1), tallScreen = H > W, back = mix(tallScreen ? 6.6 : 5.4, 6, air), up = mix(2.75, 2.3, air), cp = w.pos.clone().addScaledVector(f, -back).add(V(0, up, 0)); const rc = roof(cp.x, cp.z); if (rc > cp.y - 1) cp.y = rc + 1.5; const look2 = w.pos.clone().addScaledVector(f, mix(7, 9, air)).add(V(0, mix(tallScreen ? 1.2 : 1.15, w.mode === "jump" ? -3 : 1.1, air), 0));
  const kc = w.first ? 1 : 1 - Math.exp(-(w.mode === "ground" ? 4 : 5.5) * dt); (w.camO ||= V()).lerp(cp.sub(w.pos), kc); w.camP.copy(w.pos).add(w.camO); if (w.mode === "jump") w.camP.y = Math.max(2, w.camP.y); w.camL.lerp(look2, w.first ? 1 : 1 - Math.exp(-6 * dt)); w.first = false; cam.position.copy(w.camP).add(V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(w.shake * .16)); cam.lookAt(w.camL); cam.fov = (tallScreen ? 68 : 52) + wind * 9 * air; cam.aspect = W / H; cam.updateProjectionMatrix();
  const ext = 30 + w.pos.y * 1.1, sc = sun.shadow.camera; if (Math.abs(sc.right - ext) > 3) { Object.assign(sc, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 420 }); sc.updateProjectionMatrix(); } const cx = w.pos.x + f.x * ext * .6, cz = w.pos.z + f.z * ext * .6, sn = ext / 200; sun.target.position.set(Math.round(cx / sn) * sn, 0, Math.round(cz / sn) * sn); sun.position.copy(sun.target.position).addScaledVector(dir, 200); if (dir.y < .12) sun.position.y = 30;
  if (frame % 6 === 1) for (const p of pools) p.update(cam.position, f); else pools[pools.length - 1].update(cam.position, f);
  fx.step(dt); snow.visible = w.ice > .02; snow.material.uniforms.uC.value.copy(cam.position).addScaledVector(f, 12); snow.material.uniforms.uK.value = R.domElement.height; sky.position.copy(cam.position);
  R.render(scene, cam); ctx.drawImage(R.domElement, 0, 0, W, H);
}
// unde e steaua față de privire: unghi pozitiv = la dreapta
export const starSide = () => { const w = world; if (!w.star) return null; const a = Math.atan2(w.star.x - w.pos.x, w.star.z - w.pos.z) - w.h; return -Math.atan2(Math.sin(a), Math.cos(a)); };
