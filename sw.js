/* Home Hub service worker: network first, falls back to the last copy when offline. */
const CACHE='hub-v1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);
 if(u.origin!==location.origin&&u.hostname!=='cdn.jsdelivr.net')return;
 e.respondWith(fetch(r).then(res=>{
  if(res&&(res.status===200||res.type==='opaque')){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp)).catch(()=>{})}
  return res}).catch(()=>caches.match(r).then(m=>m||(r.mode==='navigate'?caches.match(self.registration.scope):undefined))))});
