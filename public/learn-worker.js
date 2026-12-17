const edition='lota-learning-orbit-18'
const cacheId=edition+'-papers1'
const root=self.registration.scope
const safe=['index.html','offline.html','data.js','books.js','syllabus.js','course.js','practice.js','road.js','parallel.js','reader.js','studio.js','learn.webmanifest','paper6.html','paper6.js','lotamark.svg','paper7.html','paper8.html','paper9.html','second7.html','second8.html','second9.html','lota-star.svg','wings.svg','still.svg','lota.css','app192.png','app512.png','mask512.png'].map(n=>new URL(n,root).href)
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
// Previously opened public pages only. Never cache a redirect or a private response.
self.addEventListener('fetch',e=>{
 const r=e.request
 if(r.method!=='GET'||!r.url.startsWith(root))return
 const path=r.url.slice(root.length)
 if(!/^(?:texts\/C0(?:6|7|8|910)_(?:EFT|GC)\/\d+\.json|folios\/C0(?:6|7|8|910)_(?:EFT|GC)\/\d+(?:-sm)?\.webp)$/.test(path))return
 e.respondWith((async()=>{
  const store=await caches.open(edition+'-books')
  const hit=await store.match(r.url)
  if(hit)return hit
  const res=await fetch(r.url,{credentials:'omit',redirect:'error'})
  if(res.ok&&res.url===r.url&&!/private|no-store/i.test(res.headers.get('cache-control')||'')&&
   (res.headers.get('content-type')||'').startsWith(path.endsWith('.json')?'application/json':'image/webp')){
   try{
    await store.put(r.url,res.clone())
    const keys=await store.keys()
    for(const key of keys.slice(0,Math.max(0,keys.length-120)))await store.delete(key)
   }catch{}
  }
  return res
 })())
})
