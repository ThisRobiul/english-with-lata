'use strict'
// Paired textbook excerpts stay separate from original practice and private notes.
function pairsHTML(lines) {
 return '<div class="paired">'+lines.map(([en,tr])=>'<div class="pairLine"><p lang="en">'+esc(en)+'</p><p lang="bn">'+esc(tr)+'</p><button class="noprint" data-act="readLine" aria-label="ইংরেজি বাক্য শুনি">শুনুন</button></div>').join('')+'</div>'
}
function practiceLines(r) {
 const lines=r.words.map(w=>[w[4],w[8]||parallel.examples[w[4]]])
 return '<h3>নিজে পড়ি · মৌলিক অনুশীলন</h3>'+pairsHTML(lines)
}
function textRange(r){
 const start=r.guide?.[4]||r.p||catalog[r.b][r.u-1][1]
 const end=r.guide?.[5]||start
 return Object.keys(parallel.books[r.b]).map(Number).filter(p=>p>=start&&p<=end)
}
function readerLink(r){
 const pages=textRange(r)
 return pages.length?'<a class="line" href="#lines/'+state.g+'/'+r.b+'/'+pages[0]+'">বইয়ের ইংরেজির নিচে বাংলা · পৃষ্ঠা '+pages.map(p=>bn(p)).join(', ')+' →</a>':''
}
function bookShelf(g,id,page){
 const key=bookID(g,id===bookID(g,'Grammar')?'Grammar':'Reading')
 const pages=parallel.books[key],numbers=Object.keys(pages).map(Number)
 const chosen=numbers.includes(+page)?+page:numbers[0],i=numbers.indexOf(chosen)
 const base='#lines/'+g+'/'+key+'/'
 const item=n=>'<a href="'+base+n+'" '+(chosen===n?'aria-current="page"':'')+'>'+bn(n)+'</a>'
 const topic=catalog[key].filter(x=>x[1]<=chosen).pop()?.[0]||''
 const related=course.filter(r=>r.b===key&&textRange(r).includes(chosen))
 const note=key!=='C08_EFT'?'':chosen===64||chosen===65?'ফরম পূরণের অনুশীলনে কাল্পনিক তথ্য ব্যবহার করো। নিজের পাসপোর্ট বা ভিসার তথ্য লিখবে না।':chosen>=67&&chosen<=75?'এটি পাঠ্যবইয়ের অনুবাদ। বিমানবন্দর ও বিমানের নিয়ম বা জরুরি নির্দেশনার জন্য বর্তমান নিরাপত্তা কার্ড এবং দায়িত্বপ্রাপ্ত কর্মীদের নির্দেশ অনুসরণ করো।':''
 show(gradeStrip('lines')+'<h1>পাশাপাশি পড়ি</h1><nav class="paperTabs"><a href="#lines/'+g+'/'+bookID(g,'Reading')+'/1">প্রথম পত্র</a><a href="#lines/'+g+'/'+bookID(g,'Grammar')+'/1">দ্বিতীয় পত্র</a></nav><p>অনুবাদ আছে এমন মুদ্রিত পৃষ্ঠা</p><nav class="paperTabs">'+numbers.map(item).join('')+'</nav><article class="parallelBook"><div class="cap">'+(key.endsWith('EFT')?'English for Today':'English Grammar and Composition')+' · '+bn(g)+' শ্রেণি</div><h2>'+esc(topic)+'</h2><p class="source">পৃষ্ঠা '+bn(chosen)+' · PDF '+bn(chosen+5)+' · নির্বাচিত পাঠ ও অনুশীলন। ছক ও লাইনের বিন্যাস সহজ করা হয়েছে। শিক্ষক যাচাই চলমান।</p>'+(note?'<p class="note">'+esc(note)+'</p>':'')+(key==='C08_EFT'&&[25,26,27,28].includes(chosen)?'<p class="note">এটি ইংরেজি শেখার জন্য বইয়ের সংলাপ ও চিঠির অনুবাদ। চরিত্রের ব্যবস্থাপত্র অনুসরণ করবেন না। স্বাস্থ্যসংক্রান্ত তথ্যের জন্য চিকিৎসকের পরামর্শ নিন।</p>':'')+'<div class="tools noprint">'+button('বাংলা আড়াল করি','maskBn')+button('থামাও','stop')+button('প্রিন্ট','print')+'</div>'+pairsHTML(pages[chosen])+'<div class="between">'+(i?'<a href="'+base+numbers[i-1]+'">← পৃষ্ঠা '+bn(numbers[i-1])+'</a>':'')+(i<numbers.length-1?'<a href="'+base+numbers[i+1]+'">পৃষ্ঠা '+bn(numbers[i+1])+' →</a>':'')+'</div></article><h2>এই অংশের চর্চা</h2>'+related.map(row).join('')+'<a class="line" href="#'+(key.endsWith('EFT')?'Reading':'Grammar')+'/'+g+'">পাঠসূচিতে ফিরি</a>',topic)
}
function duel(g){
 const bank=applicable('Reading',g).flatMap(r=>r.words.map(w=>[w[4],w[0],w[2],r.words.map(v=>v[2])]))
 const rounds=shuffle(bank).slice(0,10),points=[0,0],mistakes=[]
 let turn=0
 function next(){
  if(turn===rounds.length){
   const result=points[0]===points[1]?'ফল সমান':'জয়ী খেলোয়াড় '+bn(points[0]>points[1]?1:2)
   show('<article><h1>'+result+'</h1><h2>'+bn(points[0])+' – '+bn(points[1])+'</h2>'+mistakes.map(m=>'<p>'+esc(m)+'</p>').join('')+'<button class="btn" id="againDuel">আবার খেলি</button> <a href="#games/'+g+'">অন্য খেলা</a></article>','ফলাফল')
   $('#againDuel').onclick=()=>duel(g)
   return
  }
  const who=turn%2,[en,term,key,options]=rounds[turn],choices=shuffle(options)
  show('<article><div class="cap">দুই খেলোয়াড় · একই ডিভাইস · '+bn(turn+1)+' / ১০</div><h1>খেলোয়াড় '+bn(1+who)+'-এর পালা</h1><p>প্রতি খেলোয়াড়ের ৫টি করে প্রশ্ন। এটি স্থানীয় খেলা, অ্যাকাউন্টের XP বদলাবে না।</p><b>স্কোর '+bn(points[0])+' – '+bn(points[1])+'</b><p lang="en" class="serif">'+esc(en)+'</p><h2>'+esc(term)+' অর্থ কী?</h2><div id="versus">'+choices.map(x=>'<button class="line">'+esc(x)+'</button>').join('')+'</div><p id="verdict" role="status"></p><button class="btn" hidden id="passTurn">এগিয়ে যাই →</button></article>','পালাক্রমে খেলি')
  const btns=[...$('#versus').querySelectorAll('button')]
  let locked=false
  btns.forEach((b,j)=>b.onclick=()=>{
   if(locked)return
   locked=true
   btns.forEach(v=>v.disabled=true)
   const hit=choices[j]===key
   if(hit)points[who]++
   else mistakes.push(term+' — '+key)
   $('#verdict').textContent=(hit?'সঠিক! ':'সঠিক উত্তর — ')+key
   turn++
   $('#passTurn').hidden=false
   $('#passTurn').onclick=next
  })
 }
 next()
}
function recall(g){
 const all=allTerms.filter(x=>x.r.g===ewlGrade(g))
 const now=Date.now(),reviews=state.intervals||{}
 const pool=all.filter(({r,i})=>(reviews[wordKey(r,i)]?.due||0)<=now)
 const keys=shuffle(pool.filter(({r,i})=>reviews[wordKey(r,i)]||state.terms?.[wordKey(r,i)]))
 const deck=keys.concat(shuffle(pool.filter(({r,i})=>!reviews[wordKey(r,i)]&&!state.terms?.[wordKey(r,i)]))).slice(0,10)
 let index=0
 function card(){
  if(index===deck.length)return show(gradeStrip('recall')+'<h1>আজকের পর্ব শেষ</h1><p>'+bn(index)+'টি শব্দ চর্চা করেছ। আরও '+bn(Math.max(0,pool.length-index))+'টি শব্দ এখন চর্চা করা যাবে।</p><a class="line" href="#words/'+g+'">শব্দভান্ডার</a>','শব্দচর্চা')
  const {w,r,i}=deck[index],k=wordKey(r,i)
  show(gradeStrip('recall')+'<article><div class="cap">'+bn(index+1)+' / '+bn(deck.length)+' · এই ডিভাইস</div><h1>'+esc(w[0])+'</h1><p class="serif" lang="en">'+esc(w[4])+'</p>'+button('শুনি','repeat',k)+'<details><summary>অর্থ মিলিয়ে দেখি</summary><h2>'+esc(w[2])+'</h2><p>'+esc(w[8]||parallel.examples[w[4]])+'</p><div class="tools"><button id="hard">আবার শিখব</button><button class="btn" id="easy">মনে আছে</button></div></details><p>ভুল হলে ১০ মিনিট পরে, ঠিক হলে ১, ৩, ৭, ১৪ ও ৩০ দিন পর আবার আসবে।</p><output id="saveResult"></output></article>','শব্দ ঝালাই')
  function mark(hit){
   const step=hit?Math.min(5,(reviews[k]?.step||0)+1):0
   reviews[k]={step,due:Date.now()+(step?[0,1,3,7,14,30][step]*86400000:600000)}
   state.intervals=reviews
   try{localStorage.ewl=JSON.stringify(state)}catch{$('#saveResult').textContent='এই যন্ত্রে সংরক্ষণ করা যায়নি।';return}
   index++;card()
  }
  $('#hard').onclick=()=>mark(false)
  $('#easy').onclick=()=>mark(true)
 }
 card()
}
function checkPairs(rows){
 if(!Array.isArray(rows)||!rows.length||rows.length>500)throw Error('১ থেকে ৫০০টি জোড়া দিন।')
 const seen=new Set()
 return rows.map((row,i)=>{
  const pair=Array.isArray(row)?row:[row?.en,row?.bn]
  if(pair.length!==2||pair.some(x=>typeof x!=='string'||!x.trim()||x.length>1800)||!/[a-z]/i.test(pair[0])||!/[ঀ-৿]/.test(pair[1]))throw Error('সারি '+bn(i+1)+'-এ ইংরেজি বা বাংলা ঠিক নেই।')
  const key=pair[0].trim().normalize().toLowerCase()
  if(seen.has(key))throw Error('সারি '+bn(i+1)+'-এ একই ইংরেজি আবার এসেছে।')
  seen.add(key)
  return pair.map(x=>x.trim())
 })
}
function parsePairs(txt){
 txt=txt.replace(/^\uFEFF/,'').trim()
 if(txt.startsWith('['))return checkPairs(JSON.parse(txt))
 let rows=[],field='',cells=[],quoted=false
 for(let i=0;i<txt.length;i++){
  let c=txt[i]
  if(c==='"'){
   if(quoted&&txt[i+1]==='"'){field+='"';i++}else quoted=!quoted
  }else if(!quoted&&c===','){cells.push(field);field=''}
  else if(!quoted&&c==='\n'){cells.push(field);rows.push(cells);cells=[];field=''}
  else field+=c
 }
 if(quoted)throw Error('উদ্ধৃতি চিহ্ন বন্ধ করুন।')
 rows.push([...cells,field])
 if(rows[0].map(x=>x.trim().toLowerCase()).join(',')==='en,bn')rows.shift()
 return checkPairs(rows)
}
function pairImport(g){
 const key='ewl.pairs.'+g
 let shelf={current:[],prior:[]},pending=[]
 try{const raw=JSON.parse(localStorage.getItem(key)||'null');if(raw)shelf={current:checkPairs(raw.current),prior:raw.prior?.length?checkPairs(raw.prior):[]}}catch{}
 show(gradeStrip('import')+'<article><h1>নিজের দ্বিভাষিক পাঠ</h1><p>এই ব্রাউজারে শ্রেণিভিত্তিক পাঠ রাখুন। সার্ভারে পাঠানো হয় না। শিক্ষার্থীর ব্যক্তিগত তথ্য দেবেন না।</p><label>UTF-8 CSV বা JSON · সর্বোচ্চ ৫০০ সারি<input id="pairFile" type="file" accept=".csv,.json"></label><label>অথবা ইংরেজি ও বাংলা লিখুন<textarea id="pairText" placeholder="en,bn&#10;river,নদী"></textarea></label><div class="tools"><button id="previewPairs">আগে দেখি</button><button class="btn" id="storePairs" disabled>সংরক্ষণ করি</button><button id="undoPairs" disabled>আগের পাঠ ফেরাই</button><button id="downloadPairs">JSON নামাই</button></div><p role="status" id="pairInfo"></p><div id="pairPreview"></div></article>','নিজের পাঠ')
 const info=$('#pairInfo'),preview=$('#pairPreview'),store=$('#storePairs'),undo=$('#undoPairs'),area=$('#pairText')
 function renderShelf(){
  preview.innerHTML=pairsHTML(shelf.current);undo.disabled=!shelf.prior.length
  $('#downloadPairs').disabled=!shelf.current.length
 }
 renderShelf()
 function reset(){store.disabled=true;pending=[];info.textContent='';renderShelf()}
 area.oninput=reset
 $('#pairFile').onchange=async e=>{
  reset();area.value=''
  const f=e.target.files[0]
  if(!f)return
  if(f.size>1500000){info.textContent='ফাইলটি অনেক বড়।';return}
  try{area.value=await f.text();reset()}catch{info.textContent='ফাইল পড়া যায়নি।'}
 }
 $('#previewPairs').onclick=()=>{
  reset()
  try{pending=parsePairs(area.value);preview.innerHTML=pairsHTML(pending);info.textContent=bn(pending.length)+'টি সারি। সংরক্ষণ করলে বর্তমান পাঠের জায়গায় এটি বসবে।';store.disabled=false}
  catch(e){info.textContent=e instanceof SyntaxError?'JSON ঠিক নেই।':e.message}
 }
 function persist(next){
  try{localStorage.setItem(key,JSON.stringify(next));shelf=next;reset();info.textContent='এই ব্রাউজারে রাখা হয়েছে।'}
  catch{info.textContent='সংরক্ষণ করা যায়নি। আগের পাঠ অপরিবর্তিত আছে।'}
 }
 store.onclick=()=>{if(pending.length)persist({current:pending,prior:shelf.current})}
 undo.onclick=()=>{if(shelf.prior.length)persist({current:shelf.prior,prior:shelf.current})}
 $('#downloadPairs').onclick=()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(shelf.current)],{type:'application/json'}));a.download='lesson-'+g+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
}
