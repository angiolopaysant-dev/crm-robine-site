/* Ouverture hors connexion. Réseau d'abord, copie locale ensuite ; ne touche qu'à ses propres caches. */
const CACHE="dim-v2", FICHIERS=["./","index.html","style.css","moteur.js","materiaux.js","radiateurs.js","pac.js","notes.js","rendu.js","depot.js","references.js","tableau.js","app.js","manifest.webmanifest","icons/icon-192.png","icons/icon-512.png","../crypto.js"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FICHIERS)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("dim-")&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{ const r=e.request, u=new URL(r.url); if(r.method!=="GET"||u.origin!==location.origin) return; u.search="";
  e.respondWith(fetch(r,{cache:"no-cache"}).then(x=>{ if(x.ok){ const y=x.clone(); caches.open(CACHE).then(c=>c.put(u.href,y)); } return x; }).catch(async()=>{ const c=await caches.open(CACHE); return (await c.match(u.href))||(r.mode==="navigate"?c.match("index.html"):Response.error()); })); });
