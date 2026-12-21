/* Service worker de l'application Chantiers : l'application s'ouvre même sans réseau.
   Les données (Supabase) ne passent jamais par ce cache. Les documents de chantier sont gardés
   par l'application elle-même dans le cache « docs-chantiers », qu'il ne faut pas effacer ici. */
const SHELL = "chantiers-v6";
const FILES = ["./", "index.html", "style.css", "app.js", "technique.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("chantiers-") && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const u = new URL(req.url); if (u.origin !== location.origin) return;
  if (u.pathname.includes("/doc/")) {   // documents de chantier : uniquement depuis le téléphone (rangés par l'application)
    e.respondWith(caches.open("docs-chantiers").then(c => c.match(req, { ignoreSearch: true })).then(r => r || new Response("Ce document n’est pas sur ce téléphone : ouvre la fiche du chantier avec du réseau.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } })));
    return;
  }
  e.respondWith((async () => { // réseau d'abord, mais sans attendre plus de 3,5 s sur un chantier mal couvert
    const c = await caches.open(SHELL);
    const reseau = fetch(req, { cache: "no-cache" }).then(r => { if (r.ok) c.put(req, r.clone()); return r; });
    const local = await c.match(req, { ignoreSearch: true }) || (req.mode === "navigate" ? await c.match("index.html") : null);
    if (!local) return reseau.catch(() => Response.error());
    return Promise.race([reseau.catch(() => local), new Promise(ok => setTimeout(() => ok(local), 3500))]);
  })());
});
