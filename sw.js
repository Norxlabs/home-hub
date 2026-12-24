/* Home Hub service worker: network first (always asks for the newest file), falls back to the last copy when offline. */
const CACHE='hub-v2';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(
 caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);
 if(u.origin!==location.origin&&u.hostname!=='cdn.jsdelivr.net')return;
 const fresh=u.origin===location.origin?new Request(r,{cache:'no-cache'}):r;
 e.respondWith(fetch(fresh).then(res=>{
  if(res&&(res.status===200||res.type==='opaque')){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp)).catch(()=>{})}
  return res}).catch(()=>caches.match(r).then(m=>m||(r.mode==='navigate'?caches.match(self.registration.scope):undefined))))});
