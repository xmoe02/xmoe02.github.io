// The app moved to https://my-ishraq.github.io/. This removes the old offline copy,
// so devices that opened the app here reach the redirect page instead. Keep this file.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('muslim-app-'))await caches.delete(k);
 await self.registration.unregister();
 for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{});
})()));
