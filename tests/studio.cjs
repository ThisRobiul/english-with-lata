const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const main={setAttribute(){},focus(){},addEventListener(){},classList:{remove(){},toggle(){}}}
const ctx=vm.createContext({document:{body:main,querySelector:()=>main,addEventListener(){}},location:{hash:'#Reading/8',protocol:'file:'},navigator:{},localStorage:{},scrollTo(){},window:{addEventListener(){}},console,assert,fs,clearInterval,URL,matchMedia:()=>({matches:false})})
const src=['data','books','syllabus','course','practice','road','parallel','reader','studio'].map(f=>fs.readFileSync('public/'+f+'.js','utf8')).join('\n')
vm.runInContext(src+`
for(const g of grades){
 for(const k of ['Reading','Grammar','Writing']){
  location.hash='#'+k+'/'+g;studio()
  if(k==='Reading'&&g>=7)assert(main.innerHTML.includes('paper'+Math.min(9,g)+'.html'))
  if(k!=="Reading"&&g>=7)assert(main.innerHTML.includes("second"+Math.min(9,g)+".html"))
  for(const r of applicable(k,g)){
   location.hash='#study/'+r.id+'/'+g;studio()
   assert(main.innerHTML.includes(r.title),r.id)
   if(r.reading){
    assert(main.innerHTML.includes(practiceLines(r)))
    for(const w of r.words)assert(main.innerHTML.includes(esc(parallel.examples[w[4]])))
    assert(lessonGroup(r).every(t=>t.lesson===r.lesson))
    assert.equal(r.q.length,8)
   }
   for(const [q,opts,key,why] of r.q)assert(q&&why&&opts.filter(x=>x===key).length===1)
  }
 }
}
for (const [id,pages] of Object.entries(parallel.books))for(const [p,lines] of Object.entries(pages)){
 const part=JSON.parse(fs.readFileSync('public/texts/'+id+'/'+lines+'.json','utf8'))
 assert.equal(part.book,id);assert(part.pages[p].length);assert(pairsHTML(part.pages[p]).includes('lang="bn"'))
}
assert.throws(()=>parsePairs('river,'))
assert.throws(()=>parsePairs('river,নদী'+String.fromCharCode(10)+'river,নদী'))
assert(!pairsHTML(parsePairs('"<b>one, two</b>",এক দুই')).includes('<b>'))
const elements={}
document.querySelector=s=>elements[s]??={...main,querySelectorAll:()=>[{}, {}, {}]}
localStorage.setItem=(k,v)=>localStorage[k]=v
localStorage.getItem=k=>localStorage[k]
location.hash='#import/8';studio()
for(const pair of ['river,নদী','tree,গাছ']){
 $('#pairText').value=pair;$('#previewPairs').onclick();$('#storePairs').onclick()
}
$('#undoPairs').onclick()
assert($('#pairPreview').innerHTML.includes('নদী'))
location.hash='#recall/8';studio()
$('#easy').onclick();$('#hard').onclick()
assert.equal(Object.keys(JSON.parse(localStorage.ewl).intervals).length,2)
const options=[{}, {}, {}]
$('#versus').querySelectorAll=()=>options
location.hash='#duel/8';studio()
for(let i=0;i<10;i++){
 options[0].onclick();options[0].onclick();$('#passTurn').onclick()
}
assert(main.innerHTML.includes('againDuel'))
console.log('PASS',course.length,'records across 5 grades')
`,ctx,{timeout:15000})
