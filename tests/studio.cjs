const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const main={setAttribute(){},focus(){},addEventListener(){},classList:{remove(){},toggle(){}}}
const ctx=vm.createContext({document:{body:main,querySelector:()=>main,addEventListener(){}},location:{hash:'#Reading/8',protocol:'file:'},navigator:{},localStorage:{},scrollTo(){},window:{addEventListener(){}},console,assert,clearInterval,URL,matchMedia:()=>({matches:false})})
const src=['data','books','syllabus','course','practice','road','studio'].map(f=>fs.readFileSync('public/'+f+'.js','utf8')).join('\n')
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
    assert(main.innerHTML.includes(esc(r.reading)))
    assert(main.innerHTML.includes(r.bn))
    assert(lessonGroup(r).every(t=>t.lesson===r.lesson))
    assert.equal(r.q.length,8)
   }
   for(const [q,opts,key,why] of r.q)assert(q&&why&&opts.filter(x=>x===key).length===1)
  }
 }
}
console.log('PASS',course.length,'records across 5 grades')
`,ctx,{timeout:15000})
