const C='mylife-v9';
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.location.origin))return;
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('./index.html'))));
});
// Push from the server: show it as a notification. iPhone needs every push to be shown.
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(x){d={title:'My Life 1.0',body:e.data?e.data.text():''}}
  e.waitUntil(self.registration.showNotification(d.title||'My Life 1.0',{body:d.body||'',icon:'icon-192.png',tag:d.id||undefined,data:{url:self.registration.scope}}));
});
// Tapping it opens My Life 1.0 (or brings it to the front).
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=(e.notification.data&&e.notification.data.url)||self.registration.scope;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{for(const c of l){if(c.url.indexOf(self.registration.scope)===0&&'focus'in c)return c.focus()}return self.clients.openWindow(url)}));
});
