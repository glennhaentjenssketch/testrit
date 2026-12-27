// Bewaart de app zelf, en de stukken kaart die je bekeken hebt. Haalt niets vooraf op.
const APP='testrit-3',MAP='kaart-1',MAX=9000,KEEP=14*864e5;
const FILES=['./','index.html','app.css','app.js','geo.js','manifest.webmanifest','icon-192.png','icon-512.png','lib/maplibre-gl.js','lib/maplibre-gl.css','lib/zilla-slab-latin-700-normal.woff2','lib/work-sans-latin-400-normal.woff2','lib/work-sans-latin-600-normal.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(APP).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==APP&&x!==MAP).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const net=(q,c,ms)=>new Promise((ok,no)=>{const t=setTimeout(no,ms);fetch(q).then(r=>{clearTimeout(t);if(r.ok)c.put(q,r.clone());ok(r)},x=>{clearTimeout(t);no(x)})});
const trim=async c=>{const k=await c.keys();for(const q of k.slice(0,Math.max(0,k.length-MAX)))await c.delete(q)};let n=0;
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
 if(u.origin===location.origin)e.respondWith(caches.open(APP).then(c=>net(q,c,4000).catch(()=>c.match(q,{ignoreSearch:true}).then(r=>r||c.match('index.html')))));
 else if(u.hostname==='tiles.openfreemap.org')e.respondWith(caches.open(MAP).then(async c=>{const tile=/\.(pbf|png|jpg|webp)$/.test(u.pathname),hit=await c.match(q);if(tile&&hit)return hit;
  // Na het bewaren van een route blijven we twee weken bij dezelfde kaartversie, anders passen de bewaarde tegels niet meer.
  if(hit&&u.pathname==='/planet'&&q.cache!=='reload'){const m=await c.match('https://tiles.openfreemap.org/__bewaard');if(m&&Date.now()-Number(await m.text())<KEEP)return hit}try{const r=await net(q,c,tile?20000:5000);if(++n%100===0)trim(c);return r}catch(x){if(hit)return hit;throw x}}));
});
