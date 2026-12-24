/* Home Hub service worker: push notifications, plus offline support (network first, falls back to the last copy). */
const CACHE='hub-v3';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(
 caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));

self.addEventListener('push',e=>{
 let d={};
 try{d=e.data.json()}catch(_){d={title:'Home Hub',body:e.data?e.data.text():''}}
 e.waitUntil(self.registration.showNotification(d.title||'Home Hub',{
  body:d.body||'',
  icon:'icon-192.png',
  badge:'icon-192.png',
  tag:d.tag,
  data:{url:'./'}
 }));
});

self.addEventListener('notificationclick',e=>{
 e.notification.close();
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
  for(const c of list)if('focus' in c)return c.focus();
  return self.clients.openWindow('./');
 }));
});

self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);
 if(u.origin!==location.origin&&u.hostname!=='cdn.jsdelivr.net')return;
 const fresh=u.origin===location.origin?new Request(r,{cache:'no-cache'}):r;
 e.respondWith(fetch(fresh).then(res=>{
  if(res&&(res.status===200||res.type==='opaque')){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp)).catch(()=>{})}
  return res}).catch(()=>caches.match(r).then(m=>m||(r.mode==='navigate'?caches.match(self.registration.scope):undefined))))});
