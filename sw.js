/* Libreta service worker: keeps the app on the device so it opens without internet.
   Bump V on every release so open apps pick up the new version. */
const V='libreta-19';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
const FONTS=['fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request,u=new URL(req.url);
  if(req.method!=='GET')return;
  if(u.origin!==location.origin&&!FONTS.includes(u.hostname))return;   /* GitHub API etc. go straight to the network */
  e.respondWith(caches.open(V).then(async c=>{
    const key=req.mode==='navigate'?'./index.html':req;
    const hit=await c.match(key,{ignoreSearch:true});
    const net=fetch(req).then(r=>{if(r.ok||r.type==='opaque')c.put(key,r.clone());return r}).catch(()=>hit);
    return hit||net;   /* instant from the device, refreshed in the background */
  }));
});

/* avisos: show the notification sent by the GitHub Action, and open Libreta when it is tapped */
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(_){d={body:e.data&&e.data.text()}}
  e.waitUntil(self.registration.showNotification(d.title||'Libreta',{body:d.body||'',tag:d.tag||'libreta',icon:'icon-192.png',badge:'icon-192.png'}))});
self.addEventListener('notificationclick',e=>{e.notification.close();
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs)if('focus' in c)return c.focus();return clients.openWindow('./')}))});
