// Personajul 3D: corp cu schelet, haine cu texturi reale, randate cu three.js. Piesele stau în 3d/ (vezi 3d/README.md).
import * as THREE from "./3d/three.module.min.js";
import { PROP } from "./moda.js?v=7";
const DIR = new URL("3d/", import.meta.url).href, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let R = null, scene, cam, root, bones = {}, order = [], skel, info, bodyParts = [], sun, rest = {}, palm0;
const items = {}, wait = {}, tex = {}, pending = new Set(), loader = new THREE.ImageLoader();
export const ready = () => !!info;

function texture(name, normal, rep) {
  const k = name + (normal ? "|n" : "") + "|" + rep; if (tex[k]) return tex[k];
  const file = name.startsWith("mh:") ? name.slice(3) : normal ? name + "_n" : name, t = new THREE.Texture();
  const p = loader.loadAsync(`${DIR}t/${file}.webp`).then(im => { t.image = im; t.needsUpdate = true; pending.delete(p); }); p.catch(() => { delete tex[k]; pending.delete(p); }); pending.add(p);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4; if (!normal) t.colorSpace = THREE.SRGBColorSpace; return tex[k] = t;
}
function material(m, clip) {
  const o = { color: m.c, roughness: m.r, metalness: m.m, side: m.skin ? THREE.FrontSide : THREE.DoubleSide };
  const M = m.coat ? new THREE.MeshPhysicalMaterial({ ...o, clearcoat: .7, clearcoatRoughness: .15 }) : new THREE.MeshStandardMaterial(o);
  if (m.t && !m.skin) M.map = texture(m.t, false, m.rep);
  if (m.n) { M.normalMap = texture(m.n, true, m.rep); M.normalScale.set(.8, .8); }
  if (m.a) M.alphaTest = .32;
  if (/eyebrow|eyelash/.test(m.t)) { M.alphaTest = .02; M.transparent = true; M.depthWrite = false; M.color.set("#c9a58c"); M.opacity = .85; }
  if (m.o) { M.transparent = true; M.opacity = m.o; }
  // tăieturi după înălțimea din poziția de repaus: părul sub pălărie, pantalonii în cizme, bluza în fustă
  M.onBeforeCompile = s => {
    s.uniforms.uLo = clip.lo; s.uniforms.uHi = clip.hi;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vRest;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position.y;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vRest; uniform float uLo; uniform float uHi;").replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (vRest < uLo || vRest > uHi) discard;");
  };
  M.customProgramCacheKey = () => "clip"; return M;
}
async function read(id) {
  const r = await fetch(`${DIR}${id}.bin?v=2`); if (!r.ok) throw new Error("3d/" + id); const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), at = 4 + n;
  h.hidden = new Uint16Array(b, at + h.hide[0], h.hide[1]); h.clipU = { lo: { value: -9 }, hi: { value: 9 } };
  h.geo = h.parts.map(p => {
    const g = new THREE.BufferGeometry(), q = new Int16Array(b, at + p.p, p.n * 4), v = new Float32Array(p.n * 3), u = new Uint16Array(b, at + p.uv, p.n * 2), uv = new Float32Array(p.n * 2);
    for (let i = 0; i < p.n; i++) { for (let k = 0; k < 3; k++) v[i * 3 + k] = q[i * 4 + k] / 32767 * p.s + p.c[k]; uv[i * 2] = u[i * 2] / 65535 * p.us[0] + p.u0[0]; uv[i * 2 + 1] = u[i * 2 + 1] / 65535 * p.us[1] + p.u0[1]; }
    g.setAttribute("position", new THREE.BufferAttribute(v, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(b, at + p.nr, p.n * 4), 4, true)); g.setAttribute("skinIndex", new THREE.BufferAttribute(new Uint8Array(b, at + p.si, p.n * 4), 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(new Uint8Array(b, at + p.sw, p.n * 4), 4, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, at + p.ix, p.k), 1));
    if (p.mk) { const d = new Float32Array(p.n * 3), i = new Uint32Array(b, at + p.mi, p.mk), m = new Float32Array(b, at + p.mv, p.mk * 3); i.forEach((x, j) => d.set(m.subarray(j * 3, j * 3 + 3), x * 3)); g.morphAttributes.position = [new THREE.BufferAttribute(d, 3)]; g.morphTargetsRelative = true; }
    if (p.og != null) p.orig = new Uint16Array(b, at + p.og, p.n);
    return g;
  });
  return h;
}
function build(h) {
  h.group = new THREE.Group();
  h.meshes = h.parts.map((p, i) => {
    const M = material(p.mat, h.clipU), m = h.hang ? new THREE.Mesh(h.geo[i], M) : new THREE.SkinnedMesh(h.geo[i], M); m.frustumCulled = false; m.castShadow = !p.mat.o && !p.mat.a; m.receiveShadow = true; h.group.add(m);
    if (!h.hang) m.bind(skel, new THREE.Matrix4()); return m;
  });
  h.group.visible = false; root.add(h.group); return h;
}
// încarcă piesele cerute; cele deja încărcate nu se mai descarcă
export const ensure = ids => Promise.all(ids.filter(Boolean).map(id => items[id] ? 0 : wait[id] ||= read(id).then(async h => { build(h); await Promise.all(pending); items[id] = h; }).catch(e => { delete wait[id]; throw e; })));
const BASE = ["t0", "b0"];
let booting = null;
export const load = () => booting ||= (async () => {
  R = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true });
  R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.0; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 20); cam.position.z = 8; root = new THREE.Group(); scene.add(root);
  // lumină de studio: un mic decor luminos devine lumina ambientală
  const env = new THREE.Scene(), wall = (c, i, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  env.background = new THREE.Color(.42, .43, .47); wall("#fff6ea", 7, 5, 3, -4, 4, 5); wall("#eaf2ff", 4, 3, 5, 6, 1, 2); wall("#ffffff", 5, 6, 2, 0, 6, -1); wall("#6b5a52", .6, 9, 9, 0, -5, 0); wall("#ffffff", 3, 1.2, 5, -5, 1, -4);
  const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(env, .03).texture; scene.environmentIntensity = .72;
  sun = new THREE.DirectionalLight("#fff3e2", 2.1); sun.position.set(-1.6, 2.8, 3.4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.3, right: 1.3, top: 1.4, bottom: -1.2, near: .5, far: 9 }); sun.shadow.normalBias = .012; sun.shadow.bias = -.0006; root.add(sun, sun.target);
  const h = await read("body"); order = h.bones; for (const n of order) { const b = bones[n] = new THREE.Bone(), p = h.par[n], j = h.jo[n]; rest[n] = V3(...j); b.position.copy(rest[n]); if (p) { b.position.sub(rest[p]); bones[p].add(b); } else root.add(b); }
  root.updateMatrixWorld(true); skel = new THREE.Skeleton(order.map(n => bones[n])); palm0 = V3(...h.palm).sub(rest.haL); const m = await read("bodym"); for (const [k, x] of [["body", h], ["bodym", m]]) { build(x); items[k] = x; x.index0 = x.geo[0].index.array.slice(); } bodyParts = h.meshes;      // fata și băiatul au același schelet, deci aceleași haine
  for (let i = 0; i < 8; i++) texture("mh:skin" + i, false, 1); await ensure(BASE); await Promise.all(pending); info = h;
})().catch(e => { booting = null; throw e; });

const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), WQ = {}, WP = {};
function aim(n, dir) { const p = info.par[n], child = { ua: "la", la: "ha", th: "sh", sh: "fo" }[n.slice(0, 2)] + n.slice(2), r = rest[child].clone().sub(rest[n]).normalize(); WQ[n] = new THREE.Quaternion().setFromUnitVectors(r, dir.normalize()); bones[n].quaternion.copy(q1.copy(WQ[p]).invert().multiply(WQ[n])); }
function posOf(n) { const p = info.par[n]; return WP[n] = rest[n].clone().sub(rest[p]).applyQuaternion(WQ[p]).add(WP[p]); }
const E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
const setQ = (n, q) => { WQ[n] = info.par[n] ? WQ[info.par[n]].clone().multiply(q) : q; bones[n].quaternion.copy(q); };
// J: articulațiile în pixeli, ca în moda.js; întoarce palmele, tot în pixeli
function pose(J, turn = 0) {
  const T = J.T, u = PROP.m / T, mid = { x: (J.ls.x + J.rs.x) / 2, y: (J.ls.y + J.rs.y) / 2 }, w = p => V3((p.x - mid.x) * u, rest.uaL.y - (p.y - mid.y) * u, 0), t = performance.now() / 1000;
  WP.hips = rest.hips.clone(); setQ("hips", E(0, turn, 0)); posOf("spine"); setQ("spine", E(0, 0, 0)); posOf("chest"); setQ("chest", E(Math.sin(t * 1.7) * .008, 0, 0)); posOf("neck"); setQ("neck", E((J.nod || 0) * .5, (J.yaw || 0) * .4, -(J.tilt || 0) * .4)); posOf("head"); setQ("head", E((J.nod || 0) * .5, (J.yaw || 0) * .6, -(J.tilt || 0) * .6));
  for (const [s, k, g] of [["R", "l", -1], ["L", "r", 1]]) {          // stânga ecranului = brațul drept al personajului
    posOf("cla" + s); const el = w(J[k + "e"]), wr = w(J[k + "w"]), up = clamp((el.y - rest["ua" + s].y) / .24, -1, 1);
    setQ("cla" + s, E(0, 0, g * (up > -.6 ? (up + .6) * .24 : 0))); posOf("ua" + s);
    const reach = (from, to, L, z) => { const d = to.clone().sub(from); d.z = 0; const l = d.length(); if (l > L) d.multiplyScalar(L / l); d.z = Math.max(z, Math.min(.92 * L, Math.sqrt(Math.max(0, L * L - Math.min(l, L) ** 2)))); return d; };
    const a = reach(WP["ua" + s], el, .241, .02); if (turn) a.applyAxisAngle(V3(0, 1, 0), turn); aim("ua" + s, a); posOf("la" + s);
    const b = reach(WP["la" + s], wr, .241, .05); if (turn) b.applyAxisAngle(V3(0, 1, 0), turn); aim("la" + s, b); posOf("ha" + s); WQ["ha" + s] = WQ["la" + s].clone(); bones["ha" + s].quaternion.identity();
    posOf("th" + s); const kn = w(J[k + "k"]), an = w(J[k + "a"]), hp = w(J[k + "h"]), dir = (p, q, z) => { const d = q.clone().sub(p); d.z = z; if (turn) d.applyAxisAngle(V3(0, 1, 0), turn); return d; };
    aim("th" + s, dir(hp, kn, .012)); posOf("sh" + s); aim("sh" + s, dir(kn, an, -.02)); posOf("fo" + s);
    setQ("fo" + s, q2.copy(WQ["sh" + s]).invert().multiply(E(0, turn + g * .16, 0)).clone());
  }
}
let last = "";
function dress(look, skin) {
  const ids = Object.values(look).filter(Boolean), worn = c => items[look[c]]; if (!look.dress) { if (!worn("top")) ids.push("t0"); if (!worn("bottom")) ids.push("b0"); } else if (!worn("dress")) ids.push(...BASE);
  const on = ids.filter(i => items[i]), key = on.join() + skin; ensure(ids).catch(() => {}); if (key === last) return; last = key;
  const me = items[skin > 3 ? "bodym" : "body"]; bodyParts = me.meshes;      // pielea 0–3: fata, 4–7: băiatul
  for (const k in items) items[k].group.visible = items[k] === me || on.includes(k);
  const hc = worn("hat")?.clip, sc = worn("shoes")?.clip, tk = worn("bottom")?.tuck;
  for (const i of on) { const c = items[i].clipU; c.lo.value = /^[bd]/.test(i) && sc != null ? sc / 10 : i[0] === "t" && tk ? tk / 10 : -9; c.hi.value = i[0] === "r" && hc ? hc / 10 : 9; }
  // pielea acoperită de haine nu se desenează deloc
  const hide = new Uint8Array(20000); for (const i of on) for (const v of items[i].hidden) hide[v] = 1;
  const a = me.index0, o = me.parts[0].orig, out = new Uint16Array(a.length); let n = 0; for (let i = 0; i < a.length; i += 3) if (!(hide[o[a[i]]] || hide[o[a[i + 1]]] || hide[o[a[i + 2]]])) { out[n++] = a[i]; out[n++] = a[i + 1]; out[n++] = a[i + 2]; }
  const g = me.geo[0]; g.index.array.set(out); g.index.needsUpdate = true; g.setDrawRange(0, n); bodyParts[0].material.map = texture("mh:skin" + skin, false, 1); bodyParts[0].material.needsUpdate = true;
}
let size = "", lastT = 0, slow = 0, eco = 0;
const resize = (w, h, d) => { const s = [w, h, d].join(); if (s !== size) { size = s; R.setPixelRatio(d); R.setSize(w, h, false); } };
// pentru orașul supereroilor (oras3d.js): același personaj, așezat în altă scenă. J e în lungimi de trunchi.
export const stage = () => ({ THREE, R, root, resize, env: scene.environment, foot: rest.uaL.y - PROP.feet * PROP.m, bones: WP, rest });
export function actor(J, look, skin, blink) {
  sun.visible = false; dress(look, skin); pose(J); for (const m of bodyParts) if (m.morphTargetInfluences) m.morphTargetInfluences[0] = blink ? 1 : 0;
  if (items[look.bag]?.hang) items[look.bag].group.visible = false;      // mâinile eroului rămân libere
  return ["L", "R"].map(s => V3().copy(palm0).multiply(V3(s === "L" ? 1 : -1, 1, 1)).applyQuaternion(WQ["ha" + s]).add(WP["ha" + s]));
}
// desenează personajul peste un canvas 2D (w × h, în pixeli CSS)
export function draw(ctx, J, look, { skin = 0, blink = false, w = innerWidth, h = innerHeight, turn = 0, d = Math.min(devicePixelRatio || 1, 1.5) } = {}) {
  if (!info) return false;
  // pe un telefon mai lent scade singur calitatea: întâi rezoluția, apoi umbrele
  const now = performance.now(), dt = now - lastT; lastT = now; if (dt > 4 && dt < 400) { slow = slow * .95 + dt * .05; if (slow > 42 && eco < 2) { eco++; slow = 0; if (eco === 2) sun.castShadow = false; } }
  if (eco) d = Math.min(d, 1);
  if (root.parent !== scene) { scene.add(root); root.rotation.set(0, 0, 0); sun.visible = true; root.getObjectByName("pelerina")?.removeFromParent(); }      // înapoi din orașul supereroilor
  resize(w, h, d);
  const k = J.T / PROP.m; cam.left = 0; cam.right = w / k; cam.top = 0; cam.bottom = -h / k; cam.updateProjectionMatrix();
  if (items[look.bag]?.hang) items[look.bag].group.visible = true;
  root.position.set((J.ls.x + J.rs.x) / 2 / k, -(J.ls.y + J.rs.y) / 2 / k - rest.uaL.y, 0);
  dress(look, skin); pose(J, turn); for (const m of bodyParts) if (m.morphTargetInfluences) m.morphTargetInfluences[0] = blink ? 1 : 0;
  const bag = items[look.bag]; if (bag?.hang) { const s2 = "L"; bag.group.position.copy(palm0.clone().applyQuaternion(WQ["ha" + s2]).add(WP["ha" + s2])); bag.group.rotation.set(0, bag.hang === 3 ? turn + .35 : turn, bag.hang === 2 ? .06 : 0); }
  root.updateMatrixWorld(true); R.render(scene, cam);
  // umbră moale pe podea
  const x = (J.ls.x + J.rs.x) / 2, y = Math.max(J.la.y, J.ra.y) + J.T * .12; ctx.save(); ctx.translate(x, y); ctx.scale(1, .16); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, J.T * 1.15); g.addColorStop(0, "rgba(20,16,40,.5)"); g.addColorStop(1, "rgba(20,16,40,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, J.T * 1.15, 0, 7); ctx.fill(); ctx.restore();
  ctx.drawImage(R.domElement, 0, 0, w, h); return true;
}
