// Service worker: aplicația se deschide și fără internet după prima folosire.
const V = "bobo-v1";
const SHELL = ["./", "manifest.webmanifest",   "img/apple-touch-icon.png",  "img/apple.png",  "img/balloon_blue.png",  "img/balloon_green.png",  "img/balloon_orange.png",  "img/balloon_purple.png",  "img/balloon_red.png",  "img/balloon_yellow.png",  "img/basketball.png",  "img/bell.png",  "img/board.png",  "img/board_l.png",  "img/board_r.png",  "img/coin.png",  "img/drum.png",  "img/gem.png",  "img/gong.png",  "img/gong_frame.png",  "img/icon-192.png",  "img/icon-512.png",  "img/icon-maskable-512.png",  "img/log.png",  "img/snowball.png",  "img/soccer.png",  "img/target.png",  "img/tennis.png",  "img/volleyball.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  // pagina: întâi de pe internet (ca să vină mereu versiunea nouă), altfel din memorie
  if (req.mode === "navigate" || (url.origin === location.origin && url.pathname.endsWith("/index.html"))) {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(V).then(k => k.put("./", c)); return r; }).catch(() => caches.match("./")));
    return;
  }
  // biblioteci, modelul de recunoaștere și imagini: din memorie, altfel de pe internet
  if (url.origin === location.origin || /cdn\.jsdelivr\.net|storage\.googleapis\.com|fonts\.(googleapis|gstatic)\.com/.test(url.host)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok || r.type === "opaque") { const c = r.clone(); caches.open(V).then(k => k.put(req, c)); } return r; })));
  }
});
