const V='volley-3',F=['./','manifest.webmanifest','icon-180.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('volley-')&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
/* réseau d'abord pour avoir la dernière version, copie du téléphone si pas de réseau */
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin||new URL(e.request.url).pathname.includes('/stats-volley/'))return; /* Stats Volley a sa propre page : on ne la mélange pas au carnet */
  const key=e.request.mode==='navigate'?'./':e.request;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(key,c))}return r}).catch(()=>caches.match(key)))});
