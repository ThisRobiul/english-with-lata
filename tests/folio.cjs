const fs=require('fs'),assert=require('assert/strict'),vm=require('vm')
const elems=new Map(),spoken=[],requests=[],cache={},handlers={}
let mobile=false,stops=0
function element(id){
 if(elems.has(id))return elems.get(id)
 const el={id,style:{setProperty(){}},dataset:{},classList:{toggle(t,on){this[t]=on},contains(t){return this[t]},remove(t){this[t]=false},add(t){this[t]=true}},
 value:({faudio:'en',fvoice:'en-GB',frate:'1',fgoal:'3'})[id.replace('#','')]||'',
 setAttribute(){},focus(){},addEventListener(){},pause(){},removeAttribute(){},replaceChildren(){},close(){},scrollTo(){},getAnimations(){return []},querySelector:element,querySelectorAll(){return []},href:'https://english.shebayan.com/orbit-v18/learn.webmanifest',animate(){},insertAdjacentHTML(){}}
 elems.set(id,el);return el
}
const main=element('main'),location={hash:'#Reading/8',protocol:'file:',pathname:'/',search:''}
const synth={speak(u){spoken.push(u)},getVoices(){return []},pause(){this.paused=true},resume(){this.paused=false},cancel(){stops++}}
const ctx=vm.createContext({document:{body:main,querySelector:element,addEventListener(){}},location,navigator:{},localStorage:{getItem:k=>cache[k],setItem:(k,v)=>cache[k]=v},scrollTo(){},window:{addEventListener(n,h){handlers[n]=h},speechSynthesis:synth},
 history:{replaceState(a,b,c){location.hash=c.slice(1)}},console,clearInterval,clearTimeout,setTimeout,AbortController,URL,
 matchMedia:s=>({matches:s.includes('max-width')?mobile:true,addEventListener(){}}),
 SpeechSynthesisUtterance:class{constructor(text){this.text=text}},
 fetch:async url=>{requests.push(url.pathname);return {ok:true,json:async()=>JSON.parse(fs.readFileSync('public/'+url.pathname.split('/orbit-v18/')[1]))}}})
vm.runInContext(['data','books','syllabus','course','practice','road','parallel','reader','studio'].map(n=>fs.readFileSync('public/'+n+'.js','utf8')).join('\n'),ctx)
const tick=()=>new Promise(r=>setImmediate(r))
async function visit(hash){location.hash=hash;vm.runInContext('studio()',ctx);await tick()}
async function click(cmd){await element('#folio').onclick({target:{closest:s=>s==='[data-do]'?{dataset:{do:cmd}}:null}});await tick()}
async function run(){
 assert(!main.innerHTML.includes('drive.google'))
 assert(main.innerHTML.includes('#book/8/C08_EFT/141'))
 await visit('#book/8/C08_EFT/141')
 const leaves=element('#fleaves')
 assert(leaves.innerHTML.includes('146.webp')&&leaves.innerHTML.includes('147.webp'))
 assert.deepEqual(requests,['/orbit-v18/texts/C08_EFT/11.json'])
 await click('plus');assert(!leaves.innerHTML.includes('147.webp'))
 await click('fit');await click('trans')
 assert(leaves.innerHTML.includes('একাদশ ইউনিট'))
 await click('play');const en=JSON.parse(fs.readFileSync('public/texts/C08_EFT/11.json')).pages[141].map(x=>x[0])
 for(let i=0;i<en.length;i++)spoken[i].onend()
 assert.deepEqual(spoken.map(u=>u.text),en)
 await click('play');await click('pause');assert(synth.paused);await click('pause');assert(!synth.paused)
 const old=stops;await click('next');assert(stops>old);spoken.at(-1).onend();assert.equal(spoken.length,en.length+1)
 await click('bookmark');await visit('#book/8/C08_EFT/resume')
 assert(leaves.innerHTML.includes('147.webp'));assert(element('[data-do=bookmark]').textContent.includes('★'))
 mobile=true
 await visit('#book/8/C08_EFT/142');assert(!leaves.innerHTML.includes('148.webp'))
 handlers.keydown({key:'ArrowRight',target:{closest:()=>null},preventDefault(){}});await tick()
 assert(leaves.innerHTML.includes('148.webp'))
 await visit('#books');assert(!main.innerHTML.includes('drive.google'))
 const ids=new Set()
 for(const [,href,key] of main.innerHTML.matchAll(/href="(#book\/\d+\/(C\d+_\w+)\/resume)"/g)){
  ids.add(key);await visit(href);assert(leaves.innerHTML.includes('/'+key+'/'))
 }
 assert.equal(ids.size,8)
 await visit('#lines/6/C06_GC/7');await click('play');assert.equal(spoken.length,en.length+1)
 assert(!leaves.innerHTML.includes('fline0'))
 console.log('PASS eight routes, exact unit fetch, two/single pages, zoom, English queue, pause, stop, stale callback, page memory, bookmarks and absent translation')
}
run().catch(e=>{console.error(e);process.exitCode=1})
