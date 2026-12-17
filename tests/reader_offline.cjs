const vm=require('vm'),fs=require('fs'),assert=require('assert/strict')
const root="https://english.shebayan.com/orbit-v18/",handlers={},cache=new Map()
let offline=false
vm.runInNewContext(fs.readFileSync('public/learn-worker.js','utf8'),{
 self:{registration:{scope:root},addEventListener:(k,v)=>{const old=handlers[k];handlers[k]=e=>{old?.(e);v(e)}},clients:{claim(){}}},
 URL,fetch:async (url,opts)=>{
  if(offline)throw Error('offline')
  assert(url.startsWith(root)&&opts.credentials==='omit'&&opts.redirect==='error')
  return {url,ok:true,clone(){return this},headers:{get:k=>k.toLowerCase()==='content-type'?(url.endsWith('.json')?'application/json':'image/webp'):url.endsWith('99.json')?'private':''}}
 },
 caches:{open:async()=>({put:(k,v)=>cache.set(k,v),match:k=>cache.get(k),keys:()=>[...cache.keys()],delete:k=>cache.delete(k)})}
})
async function run(){
 let install;handlers.install({waitUntil:p=>install=p});await install
 function get(url,method='GET'){let value;handlers.fetch({request:{method,mode:'navigate',url},respondWith:r=>value=r});return value}
 const files=['texts/C08_EFT/11.json','folios/C08_EFT/146.webp','folios/C08_EFT/146-sm.webp']
 for(const name of files)await get(root+name)
 await get(root+'texts/C08_EFT/99.json')
 offline=true
 for(const name of files)assert.equal((await get(root+name)).url,root+name)
 await assert.rejects(get(root+'texts/C08_EFT/99.json'))
 assert.equal((await get(root)).url,root+'index.html')
 assert.equal((await get(root+'parallel.js')).url,root+'parallel.js')
 for(const name of ['paper6.html','paper6.js','lotamark.svg','paper7.html','paper8.html','paper9.html','second7.html','second8.html','second9.html']){
  assert.equal((await get(root+name)).url,root+name)
 }
 for(const u of ['account','notes','texts/C08_EFT/11.json?user=1','folios/C08_EFT/session.key'])assert.equal(get(root+u),undefined)
 assert.equal(get(root+'parallel.js','POST'),undefined)
 assert.equal(get(new URL('/classroom/login',root).href),undefined)
 console.log('PASS offline shell, previously read pages and translations, exclusions for private responses, notes, classroom and POST')
}
run().catch(e=>{console.error(e);process.exitCode=1})
