const cacheId='lota-learning-orbit-4'
const root=self.registration.scope
const safe=['offline.html','lota-star.svg','wings.svg','still.svg','lota.css','app192.png','app512.png','mask512.png'].map(n=>new URL(n,root).href)
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheId)
 for(const url of safe){
  const response=await fetch(url,{credentials:'omit',redirect:'error'})
  if(!response.ok||response.url!==url||/private|no-store/i.test(response.headers.get('Cache-Control')||''))throw Error('Static file unavailable')
  await cache.put(url,response)
 }
})()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(root))return
 if(safe.includes(req.url))e.respondWith(caches.open(cacheId).then(async cache=>await cache.match(req.url)||fetch(req)))
 else if(req.mode==='navigate'&&[root,root+'index.html'].includes(req.url))e.respondWith(fetch(req).catch(async()=> (await caches.open(cacheId)).match(safe[0])))
})
