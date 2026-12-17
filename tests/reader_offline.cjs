const vm=require('vm'),fs=require('fs'),assert=require('assert/strict')
const root="https://english.shebayan.com/orbit-v15/",handlers={},cache=new Map()
let offline=false
vm.runInNewContext(fs.readFileSync('public/learn-worker.js','utf8'),{
 self:{registration:{scope:root},addEventListener:(k,v)=>handlers[k]=v,clients:{claim(){}}},
 URL,fetch:async (url,opts)=>{if(offline)throw Error();assert(url.startsWith(root)&&opts.credentials==='omit');return {url,ok:true,headers:{get:()=>''}}},
 caches:{open:async()=>({put:(k,v)=>cache.set(k,v),match:k=>cache.get(k)})}
})
async function run(){
 await new Promise(resolve=>handlers.install({waitUntil:resolve}));offline=true
 function get(url,method='GET'){let value;handlers.fetch({request:{method,mode:'navigate',url},respondWith:r=>value=r});return value}
 assert.equal((await get(root)).url,root+'index.html')
 assert.equal((await get(root+'parallel.js')).url,root+'parallel.js')
 assert.equal(get(root+'parallel.js','POST'),undefined)
 assert.equal(get(root+'account'),undefined)
 assert.equal(get(new URL('/classroom/login',root).href),undefined)
 console.log('PASS',cache.size,'static assets, no classroom or POST caching')
}
run()
