// Keeps the whole app usable offline. Raise V whenever a file changes.
const V='v4',FILES=['./','index.html','style.css','adhan.js','words.js','app.js','fonts/amiri-quran.woff2','manifest.json','icons/icon-192.png',...['surahs','adhkar','cities','quran-ar','quran-en','quran-it'].map(n=>`data/${n}.json`)];
self.addEventListener('install',e=>e.waitUntil(caches.open('muslim-app-'+V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('muslim-app-')&&x!=='muslim-app-'+V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||(u.origin!==location.origin&&!/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)))return;
 e.respondWith(caches.open('muslim-app-'+V).then(async c=>{const hit=await c.match(e.request,{ignoreSearch:u.origin===location.origin});if(hit)return hit;const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}))});
