const base=self.registration.scope, prefix='aracs-lab:'+base+':', name=prefix+'5-briefs-en-fr-ar', files=['index.html','manifest.webmanifest','og-image.jpg','assets/logo.png','assets/fonts.css','assets/fonts/manrope.ttf','assets/fonts/alexandria.ttf','assets/hero-bulb.webp','assets/icon-180.png','assets/icon-192.png','assets/icon-512.png'].map(f=>new URL(f,base).href)
self.addEventListener('install',e=>e.waitUntil((async()=>{const cache=await caches.open(name);await cache.addAll(files);await self.skipWaiting()})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==name)await caches.delete(key);await self.clients.claim()})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return
 const u=new URL(e.request.url);u.search='';u.hash=''
 const key=u.href===base?files[0]:u.href
 if(!files.includes(key))return
 e.respondWith((async()=>{
 const c=await caches.open(name)
 try{const resp=await fetch(e.request);if(resp.ok&&!resp.redirected){try{await c.put(key,resp.clone())}catch{}return resp}return (await c.match(key))||resp}
 catch{return (await c.match(key))||Response.error()}
 })())
})
