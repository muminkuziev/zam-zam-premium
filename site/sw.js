/* Zam-Zam PWA service worker: app shell offline, network-first for pages,
   never caches API/database calls or admin. */
const V = "zz-v10";
const SHELL = ["./", "index.html", "assets/css/tokens.css", "assets/css/core.css", "assets/css/sections.css",
  "assets/js/config.js", "assets/js/i18n.js", "assets/js/hero.js", "assets/js/sections.js",
  "assets/img/favicon.svg", "assets/img/interior-1-sm.webp", "assets/svg/ornament-tl.svg", "offline.html"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.includes("/admin")) return;
  if (r.mode === "navigate") {
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match("offline.html"))));
    return;
  }
  // CSS/JS/HTML: network first so updates arrive immediately; images/fonts: cache first.
  const fresh = /\.(css|js|html|webmanifest)$/.test(u.pathname);
  const put = res => { if (res.ok && /\/assets\//.test(u.pathname)) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; };
  e.respondWith(fresh
    ? fetch(r).then(put).catch(() => caches.match(r))
    : caches.match(r).then(m => m || fetch(r).then(put)));
});
