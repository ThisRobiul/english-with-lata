const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const main={scrollIntoView(){},insertAdjacentHTML(){},focus(){},addEventListener(_,fn){this.click=fn}}
const ctx=vm.createContext({crypto:require("node:crypto").webcrypto,clearInterval,setInterval(){return 1},document:{querySelector:()=>main},location:{protocol:"file:",hash:''},localStorage:{},scrollTo(){},window:{},console,assert})
vm.runInContext(['data.js','books.js','course.js','practice.js'].map(f=>fs.readFileSync('public/'+f,'utf8')).join('\n')+`
function act(act,v,textContent){main.click({target:{closest:()=>({dataset:{act,v},textContent})}})}
location.hash='#books';render();assert(main.innerHTML.includes('Graffiti'));for(let g of grades){
for(let route of ['class','games','Grammar','Writing','words','test']){location.hash='#'+route+'/'+g;render();assert(!main.innerHTML.includes('পাতা পাওয়া যায়নি'))}
for(let l of here()){location.hash='#lesson/'+L.indexOf(l);render();assert(main.innerHTML.includes(l.title))}
for(let n=0;n<8;n++){
 game(n)
 if(n===4){for(let k=0;k<4;k++)run.deck.forEach((x,i)=>{if(x[1]===k)act('flip',i)})}
 else while(run.i<run.q.length){let [s,o,a]=run.q[run.i];assert(o.includes(a)||n===2);if(n===2)a.split(' ').forEach(w=>act('part',0,w));else answer(a);assert.equal(main.textContent,bn(run.score));act('next')}
 assert.equal(run.score,run.q.length);act('retry');assert(run.deck||run.i===0)
}
act('test');assert.equal(run.q.length,10);answer('');assert.equal(run.score,0);assert.equal(run.miss.length,1)
}
console.log('PASS: 35 lessons, 30 grade views, 40 game paths, 5 practice starts and wrong-answer checks')
`,ctx,{timeout:5000})
