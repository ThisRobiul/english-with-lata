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

// One session owns navigation, speech, media and pending fetches.
let closeReader=()=>{}
function pdfNumber(key,p){return Number(p)+parallel.editions[key][0]-1}
function bookShelf(g,id,requested,bilingual){
 const key=id||bookID(g,'Reading')
 if(![bookID(g,'Reading'),bookID(g,'Grammar')].includes(key))return show('<a href="#books">বইটি আবার নির্বাচন করুন</a>')
 const [first,total]=parallel.editions[key], chapters=catalog[key], coverage=parallel.books[key]
 const base=new URL('.',document.querySelector('link[rel="manifest"]').href)
 const read=(name,d)=>{try{return JSON.parse(localStorage.getItem('folio:'+key+':'+name))??d}catch{return d}}
 const write=(name,data)=>{try{localStorage.setItem('folio:'+key+':'+name,JSON.stringify(data))}catch{tell('সংরক্ষণের জায়গা পাওয়া যায়নি।')}}
 const last=read('last',first)
 let pdf=requested==='resume'||!requested?last:/^pdf\d+$/.test(requested)?+requested.slice(3):pdfNumber(key,requested)
 if(!Number.isInteger(pdf)||pdf<1||pdf>total)return show('<a href="#books">এই পৃষ্ঠা নেই। বই নির্বাচন করুন।</a>')
 const title=key.endsWith('EFT')?'English for Today':'English Grammar and Composition'
 const label=n=>n<first?'PDF '+bn(n):n===total?'পেছনের প্রচ্ছদ':'পৃষ্ঠা '+bn(n-first+1)
 const image=(n,thumb=false)=>new URL('folios/'+key+'/'+n+(thumb?'-sm':'')+'.webp',base).href
 const btn=(a,l)=>'<button type="button" data-do="'+a+'">'+l+'</button>'
 const opt=(a,b)=>'<option value="'+a+'">'+esc(b)+'</option>'
 const pick=(a,items)=>'<select aria-label="'+a+'" id="f'+a+'">'+items.map(v=>opt(...v)).join('')+'</select>'
 const flag=(a,l)=>'<label><input type="checkbox" id="f'+a+'"> '+l+'</label>'
 const ctl=new AbortController(),signal=ctl.signal
 let mode=bilingual?'text':'scan',rows=[],version=0,scale=1,idx=0,speech=0,utter,record,media,clip,timeout
 const marks=new Set(read('marks',[])),paint=new Set(read('paint',[])),finished=new Set(read('done',[]))
 const compact=matchMedia('(max-width: 900px)'), chunks=new Map()
 const spread=()=>mode==='scan'&&!compact.matches&&scale<=1
 const printed=()=>pdf-first+1
 const jump=n=>btn('to:'+n,label(n))
 show(`<section id="folio" aria-label="বই পড়ুন">
 <div class="fbar"><a href="#books">← বই</a><strong>${title} · ${bn(g)}</strong>
 <a href="#book/${g}/${bookID(g,key.endsWith('EFT')?'Grammar':'Reading')}/resume">${key.endsWith('EFT')?'দ্বিতীয়':'প্রথম'} পত্র</a>
 ${btn('full','পূর্ণপর্দা')}${btn('bookmark','☆ বুকমার্ক')}</div>
 <div class="fbar">${pick('mode',[['scan','মূল বই'],['text','অনুবাদ'],['listen','শুনি']])}
 ${pick('unit',[[1,'প্রচ্ছদ'],[first-1,'সূচিপত্র'],...chapters.map(([t,n])=>[pdfNumber(key,n),bn(n)+' · '+t]),[total,'শেষ প্রচ্ছদ']])}
 ${btn('prev','← আগের')}<form id="fgo"><input type="number" aria-label="পৃষ্ঠা নম্বর" id="fnum" required min="1"><button>যাও</button></form>
 ${btn('next','পরের →')}<span id="fwhere"></span></div>
 <progress id="fprogress" max="${total}"></progress>
 <div class="fbar">${btn('play','▶ পাতা শুনি')}${btn('pause','বিরতি')}${btn('stop','থামি')}
 ${btn('trans','অনুবাদ')}${btn('minus','−')}${btn('plus','+')}
 ${btn('width','প্রস্থ অনুযায়ী')}${btn('fit','পুরো পাতা')}</div>
 <details><summary>সূচি, বুকমার্ক ও অনুসন্ধান</summary><div class="fbar" id="fmarks"></div>
 <form id="ffind"><input type="search" required placeholder="অনূদিত পাঠ ও অধ্যায়" aria-label="বইয়ে খুঁজুন"><button>খুঁজুন</button></form>
 <div id="ffound"></div><div id="fthumbs"></div></details>
 <details><summary>পড়া ও শোনার সেটিংস</summary><div class="fbar">
 ${pick('theme',[['light','আলো'],['sepia','সেপিয়া'],['dark','অন্ধকার']])}
 ${pick('lang',[['both','English + বাংলা'],['en','English'],['bn','বাংলা']])}
 ${pick('voice',[['en-GB','British'],['en-US','American']])}
 ${pick('audio',[['en','ইংরেজি শুনি'],['bn','বাংলা শুনি'],['both','দুই ভাষা']])}
 ${pick('rate',[1,.5,.75,1.25,1.5].map(v=>[v,v+'×']))}
 ${btn('back','আগের বাক্য')}${btn('repeat','আবার শুনি')}${btn('forward','পরের বাক্য')}
 ${flag('loop','পাতা পুনরাবৃত্তি')}${flag('auto','পরের পাতা শুনি')}${flag('still','গতি কমাই')}
 <label>অক্ষর <input id="ffont" type="range" min="16" max="34" value="21"></label>
 <label>লাইনের ফাঁক <input id="fspace" type="range" min="1.35" max="2.5" step=".05" value="1.75"></label>
 </div></details>
 <aside hidden id="fcontext">ইংরেজি ভাষার অনুশীলনের জন্য বইয়ের মূল বক্তব্য দেওয়া হয়েছে। চিকিৎসার সিদ্ধান্ত নিতে নিবন্ধিত চিকিৎসকের পরামর্শ নাও।</aside><div role="status" id="fmsg"></div><div id="fview" tabindex="0"><div id="fleaves"></div></div>
 <dialog id="fdict"></dialog>
 <details><summary>নোট, লক্ষ্য ও অনুশীলন</summary>
 <label>ব্যক্তিগত নোট · শুধু এই ব্রাউজারে, শেয়ার করা ডিভাইসে অন্যরাও দেখতে পারে<textarea id="fnote" maxlength="3000"></textarea></label>
 <div class="fbar">${btn('done','পড়া শেষ')}<label>দৈনিক লক্ষ্য <input type="number" id="fgoal" min="1" max="100" value="3"></label><span id="fcount"></span>
 ${btn('record','আমার কণ্ঠ রেকর্ড')}${btn('end','রেকর্ড শেষ')}<audio id="frecording" controls hidden></audio>
 ${btn('assign','পাঠের লিংক কপি')}${btn('report','অনুবাদ সংশোধন লিখি')}
 <a href="#recall/${g}">শব্দ রিভিশন</a><a href="#test/${g}">পরীক্ষা</a></div>
 <div id="fquiz"></div><div id="flinks"></div></details></section>`,title)
 const root=$('#folio'),q=s=>root.querySelector('#f'+s),view=q('view'),leaves=q('leaves')
 const tell=t=>q('msg').textContent=t
 const applyPrefs=()=>{
  root.dataset.theme=q('theme').value
  root.dataset.lang=q('lang').value
  root.style.setProperty('--font',q('font').value+'px')
  root.style.setProperty('--leading',q('space').value)
 }
 for(const name of ['font','space','theme','voice','rate','audio','lang','goal','still']){
  const el=q(name),check=el.type==='checkbox'
  if(check)el.checked=read(name,!!state.still)
  else el.value=read(name,el.value)
  el.oninput=()=>{write(name,check?el.checked:el.value);applyPrefs();if(name==='goal')stats()}
 }
 applyPrefs()
 const url=()=>location.pathname+location.search+'#'+(mode==='scan'?'book':'lines')+'/'+g+'/'+key+'/pdf'+pdf
 const chunk=unit=>{
  if(!chunks.has(unit)){
   if(chunks.size>=3)chunks.delete(chunks.keys().next().value)
   chunks.set(unit,fetch(new URL('texts/'+key+'/'+unit+'.json',base),{signal,credentials:'omit',redirect:'error'}).then(async r=>{
    if(!r.ok)throw Error('offline')
    const data=await r.json()
    if(data.book!==key||data.unit!==unit)throw Error('edition')
    return data.pages
   }).catch(e=>{chunks.delete(unit);throw e}))
  }
  return chunks.get(unit)
 }
 function halt(){
  speech++;utter=null;root.dataset.lang=q('lang').value
  window.speechSynthesis?.cancel()
  if(window.speechSynthesis?.paused)window.speechSynthesis.resume()
  q('view').querySelectorAll('.speaking').forEach(x=>x.classList.remove('speaking'))
  root.querySelector('[data-do=pause]').textContent='বিরতি'
 }
 function clearAudio(){
  clearTimeout(timeout)
  if(record?.state==='recording')record.stop()
  media?.getTracks().forEach(t=>t.stop())
  if(clip)URL.revokeObjectURL(clip)
  clip=media=record=null
  const a=q('recording');a.pause();a.removeAttribute('src');a.hidden=true
 }
 closeReader=()=>{version++;ctl.abort();halt();clearAudio();closeReader=()=>{}}
 window.addEventListener('pagehide',()=>{halt();clearAudio()},{signal})
 function speak(i,whole=true,word=''){
  halt()
  if(!word&&!rows[i])return tell('এই পাতার পাঠ প্রস্তুত নেই।')
  const synth=window.speechSynthesis
  if(!synth)return tell('এই ব্রাউজারে কণ্ঠসেবা নেই।')
  const token=speech,lang=word?'en':q('audio').value,voices=synth.getVoices()
  const bengali=voices.find(v=>/^bn[-_]?/i.test(v.lang))
  if(lang!=='en'&&!bengali)return tell('ডিভাইসে বাংলা কণ্ঠ পাওয়া যায়নি। ইংরেজি বেছে নাও।')
  if(!word&&mode==='scan'){mode='listen';draw()}
  if(!word)root.dataset.lang=lang==='both'?'both':(lang==='bn'?'bn':q('lang').value==='bn'?'en':q('lang').value)
  const play=(j,bangla)=>{
   if(token!==speech||signal.aborted)return
   if(!word){
    idx=j
    tell('কণ্ঠপাঠ · '+bn(j+1)+' / '+bn(rows.length))
    const line=q('line'+j)
    leaves.querySelector('.speaking')?.classList.remove('speaking')
    line?.classList.add('speaking')
    if(line)view.scrollTop=Math.max(0,line.offsetTop-view.clientHeight/3)
   }
   const u=utter=new SpeechSynthesisUtterance(word||rows[j][bangla?1:0])
   const accent=q('voice').value
   u.lang=bangla?bengali.lang:accent
   const voice=bangla?bengali:voices.find(v=>v.lang===accent)
   if(voice)u.voice=voice
   u.rate=+q('rate').value
   u.onerror=()=>{if(token===speech){halt();tell('কণ্ঠ চালু হয়নি। অন্য কণ্ঠ বেছে নাও।')}}
   u.onend=()=>{
    if(token!==speech)return
    if(lang==='both'&&!bangla)return play(j,true)
    if(whole&&j+1<rows.length)return play(j+1,lang==='bn')
    if(whole&&q('loop').checked)return play(0,lang==='bn')
    if(whole&&q('auto').checked&&pdf<total)return open(pdf+1,true)
    halt();tell(word?'উচ্চারণ শেষ।':whole?'পাতার কণ্ঠপাঠ শেষ।':'বাক্য শেষ।')
   }
   synth.speak(u)
  }
  play(i,lang==='bn')
 }
 function stats(){
  const day=new Date().toDateString(),today=read(day,[])
  q('count').textContent='আজ '+bn(today.length)+' / '+bn(+q('goal').value)+' পাতা · মোট '+bn(finished.size)
  root.querySelector('[data-do=done]').disabled=finished.has(pdf)
  return {day,today}
 }
 function draw(){
  root.dataset.mode=mode;q('mode').value=mode;root.querySelector('[data-do=trans]').textContent=mode==='text'?'মূল বই':'অনুবাদ'
  history.replaceState(null,'',url())
  leaves.style.width=(scale*100)+'%'
  leaves.classList.toggle('two',spread()&&pdf<total)
  if(mode==='scan'){
   const nums=spread()&&pdf<total?[pdf,pdf+1]:[pdf]
   leaves.innerHTML=nums.map(n=>'<figure><img decoding="async" src="'+image(n)+'" alt="'+label(n)+'"><figcaption>'+label(n)+'</figcaption></figure>').join('')
   for(const img of leaves.querySelectorAll('img'))img.onerror=()=>{
    if(img.isConnected)img.parentElement.innerHTML='ছবি লোড হয়নি। '+btn('retry','আবার চেষ্টা')+btn('trans','অনুবাদ')
   }
  }else{
   leaves.innerHTML=rows.length?rows.map(([en,tr],i)=>'<div id="fline'+i+'" class="verse '+(paint.has(pdf+':'+i)?'marked':'')+'"><p lang="en">'+esc(en).replace(/[A-Za-z]+(?:[’'-][A-Za-z]+)*/g,w=>'<span data-word>'+w+'</span>')+'</p><p lang="bn">'+esc(tr)+'</p><div>'+btn('line:'+i,'▶ শুনি')+btn('mark:'+i,'দাগ দিই')+btn('toggle:'+i,'অর্থ')+'</div></div>').join(''):'<p>এই পাতার অনুবাদ ও অডিও এখনও প্রস্তুত হয়নি।</p>'+btn('scan','মূল বই')
  }
 }
 function quiz(){
  const area=q('quiz'),links=q('links'),p=printed()
  const related=course.filter(r=>r.b===key&&p>=(r.guide?.[4]||r.p||chapters[r.u-1]?.[1])&&p<=(r.guide?.[5]||r.p||chapters[r.u-1]?.[1]))
  links.innerHTML=related.map(row).join('')
  const unique=[...new Map(rows.filter(x=>x[0].length>10).map(x=>[x[1],x])).values()]
  if(unique.length<3){area.textContent='এই পাতার অনুশীলনের জন্য সংশ্লিষ্ট পাঠ দেখো।';return}
  let misses=read('wrong',{}),i=misses[pdf]??Math.floor(Math.random()*unique.length)
  if(!unique[i])i=0
  const [en,correct]=unique[i]
  const opts=shuffle([correct,...shuffle(unique.filter(x=>x[1]!==correct)).slice(0,2).map(x=>x[1])])
  area.innerHTML='<b>'+(misses[pdf]!=null?'ভুলের পুনরাভ্যাস':'পাতার কুইজ')+' · অর্থ বাছাই করো</b><p>'+esc(en)+'</p>'+opts.map((o,j)=>btn('answer:'+j,esc(o))).join('')
  area.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   if(b.dataset.do==='another')return quiz()
   if(opts[+b.dataset.do.split(':')[1]]===correct){delete misses[pdf];area.textContent='সঠিক উত্তর। '}
   else{misses[pdf]=i;area.textContent='সঠিক অর্থ — '+correct+' '}
   write('wrong',misses);area.insertAdjacentHTML('beforeend',btn('another','আবার চেষ্টা'))
  }
 }
 async function open(n,play=false){
  if(!Number.isInteger(n)||n<1||n>total)return tell('সঠিক পৃষ্ঠা নম্বর লিখুন।')
  const v=++version,delta=n-pdf
  halt();clearAudio();q('dict').close()
  if(delta&&!q('still').checked&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const old=leaves.querySelector(delta>0?'figure:last-child':'figure:first-child')||leaves
   old.animate([{transform:'rotateY(0)'},{transform:'rotateY('+(-Math.sign(delta)*86)+'deg)',opacity:.3}],{duration:230,easing:'ease-in',transformOrigin:'center'})
  }
  if(delta){
   rows=[];leaves.inert=true
   if(leaves.getAnimations)await Promise.allSettled(leaves.getAnimations({subtree:true}).map(a=>a.finished))
   if(v!==version)return
   leaves.replaceChildren()
  }
  leaves.inert=false
  pdf=n;idx=0;rows=[];write('last',pdf)
  const p=printed(),unit=coverage[p]
  q('context').hidden=key!=='C06_EFT'||p<28||p>36
  q('where').textContent=label(pdf)+' · PDF '+bn(pdf)+' / '+bn(total)
  q('progress').value=pdf;q('num').max=total-first;q('num').value=p>0&&pdf<total?p:''
  q('unit').value=pdf===total?total:p<=0?(pdf===1?1:first-1):pdfNumber(key,chapters.filter(c=>c[1]<=p).pop()?.[1]||1)
  q('note').value=read('note'+pdf,'')
  q('note').oninput=()=>write('note'+n,q('note').value)
  root.querySelector('[data-do=bookmark]').textContent=marks.has(n)?'★ রাখা হয়েছে':'☆ বুকমার্ক'
  q('marks').innerHTML=[...marks].map(jump).join('')||'এখনও বুকমার্ক নেই।'
  q('thumbs').innerHTML=Array.from({length:Math.min(7,total)},(_,j)=>Math.min(total-6,Math.max(1,n-3))+j).map(x=>'<button data-do="to:'+x+'"><img alt="" loading="lazy" src="'+image(x,true)+'">'+label(x)+'</button>').join('')
  stats();tell(unit!=null?'পাঠ লোড হচ্ছে…':'অনুবাদ ও কণ্ঠপাঠ প্রস্তুত হয়নি।')
  q('quiz').replaceChildren();q('links').replaceChildren()
  if(mode==='scan')draw()
  const ready=unit!=null?chunk(unit):Promise.resolve({})
  let loaded
  try{loaded=await ready}catch{loaded=null}
  if(v!==version)return
  
  rows=loaded?.[p]||[]
  if(rows.length)tell('শিক্ষক যাচাই বাকি · শব্দে চাপ দিলে অর্থ দেখাবে।')
  else if(unit!=null){tell('পাঠ পাওয়া যায়নি। ');q('msg').insertAdjacentHTML('beforeend',btn('retry','আবার চেষ্টা'))}
  if(mode!=='scan'||!leaves.querySelector('img'))draw();view.scrollTo(0,0);quiz()
  if(play)speak(0)
 }
 function dictionary(word){
  const low=word.toLowerCase(),p=printed()
  const hits=allTerms.filter(({w})=>w[0].toLowerCase()===low)
  const rank=r=>r.b!==key?0:r.p===p?3:textRange(r).includes(p)?2:1
  hits.sort((a,b)=>rank(b.r)-rank(a.r))
  const d=q('dict')
  d.innerHTML=btn('close','বন্ধ করুন')+'<h2>'+esc(word)+'</h2>'+btn('pronounce','উচ্চারণ')+(hits.length?hits.slice(0,3).map(({r,i,w})=>wordRow(r,i)+(w[6]?'':'<small>সমার্থক ও বিপরীত শব্দ যুক্ত হয়নি।</small>')).join(''):'<p>অভিধানে এই শব্দটি এখনও নেই।</p>')
  d.showModal()
 }
 const turn=step=>open(Math.max(1,Math.min(total,pdf+step*(spread()?2:1))))
 function zoom(value){
  scale=Math.min(4,Math.max(.65,value))
  root.classList.remove('fit');leaves.style.width=scale*100+'%'
  if(mode==='scan'&&leaves.classList.contains('two')!==(spread()&&pdf<total))draw()
 }
 async function recordVoice(){
  halt();clearAudio()
  const v=version
  try{
   if(!window.MediaRecorder)throw Error()
   const stream=await navigator.mediaDevices.getUserMedia({audio:true})
   if(version!==v){stream.getTracks().forEach(t=>t.stop());return}
   media=stream
   const chunks=[],r=record=new MediaRecorder(stream)
   r.ondataavailable=e=>chunks.push(e.data)
   r.onstop=()=>{
    stream.getTracks().forEach(t=>t.stop())
    if(record!==r||v!==version)return
    clip=URL.createObjectURL(new Blob(chunks,{type:r.mimeType}))
    q('recording').src=clip;q('recording').hidden=false;tell('রেকর্ড শুধু এই পাতায়।')
   }
   r.start();tell('রেকর্ড হচ্ছে · সর্বোচ্চ ৩০ সেকেন্ড')
   timeout=setTimeout(()=>{if(r.state==='recording')r.stop()},30000)
  }catch{clearAudio();tell('রেকর্ডার বা মাইক্রোফোন পাওয়া যায়নি।')}
 }
 q('mode').onchange=()=>{halt();mode=q('mode').value;draw()}
 q('unit').onchange=()=>open(+q('unit').value)
 q('go').onsubmit=e=>{e.preventDefault();open(pdfNumber(key,q('num').value))}
 let searchVersion=0
 q('find').onsubmit=async e=>{
  e.preventDefault()
  const serial=++searchVersion
  const phrase=e.target.querySelector('input').value.trim().toLowerCase()
  if(!phrase)return q('found').replaceChildren()
  const found=new Set(chapters.filter(x=>x[0].toLowerCase().includes(phrase)).map(x=>pdfNumber(key,x[1])))
  const out=q('found');out.textContent='খুঁজছি…'
  let incomplete=false
  for(const unit of new Set(Object.values(coverage))){
   if(signal.aborted||serial!==searchVersion)return
   try{for(const [p,ls] of Object.entries(await chunk(unit)))if(ls.some(x=>x.join(' ').toLowerCase().includes(phrase)))found.add(pdfNumber(key,p))}catch{incomplete=true}
  }
  if(signal.aborted||serial!==searchVersion)return
  out.innerHTML=(incomplete?'কয়েকটি পাঠ পাওয়া যায়নি। ':'')+([...found].map(jump).join('')||'মেলেনি।')
 }
 root.onclick=async e=>{
  const verse=e.target.closest('.verse')
  if(verse&&!e.target.closest('button,[data-word]'))return verse.classList.toggle('reverse')
  if(e.target.closest('[data-word]'))return dictionary(e.target.textContent)
  const action=e.target.closest('[data-do]')?.dataset.do
  if(!action)return
  const [cmd,value]=action.split(':'),i=Number(value)
  switch(cmd){
   case 'close':return q('dict').close()
   case 'pronounce':return speak(0,false,q('dict').querySelector('h2').textContent)
   case 'prev':return turn(-1)
   case 'next':return turn(1)
   case 'to':return open(i)
   case 'retry':return open(pdf)
   case 'play':return speak(0)
   case 'line':return speak(i,false)
   case 'stop':halt();return tell('কণ্ঠপাঠ থামানো হয়েছে।')
   case 'pause':if(utter){const s=window.speechSynthesis;if(s.paused){s.resume();e.target.textContent='বিরতি'}else{s.pause();e.target.textContent='চালাই'}}return
   case 'back':return speak(Math.max(0,idx-1),false)
   case 'forward':return speak(Math.min(rows.length-1,idx+1),false)
   case 'repeat':return speak(idx,false)
   case 'mark':{
    const k=pdf+':'+i
    paint.has(k)?paint.delete(k):paint.add(k);write('paint',[...paint]);q('line'+i).classList.toggle('marked',paint.has(k));return
   }
   case 'toggle':return q('line'+i).classList.toggle('reverse')
   case 'trans':case 'scan':halt();mode=cmd==='scan'||mode==='text'?'scan':'text';return draw()
   case 'bookmark':marks.has(pdf)?marks.delete(pdf):marks.add(pdf);write('marks',[...marks]);return open(pdf)
   case 'plus':return zoom(scale+.25)
   case 'minus':return zoom(scale-.25)
   case 'width':return zoom(1)
   case 'fit':zoom(1);return root.classList.add('fit')
   case 'full':try{if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen()}catch{tell('পূর্ণপর্দা সমর্থিত নয়।')}return
   case 'done':{
    const {day,today}=stats();finished.add(pdf);write('done',[...finished]);write(day,[...new Set([...today,pdf])]);return stats()
   }
   case 'record':return recordVoice()
   case 'end':if(record?.state==='recording')record.stop();return
   case 'assign':case 'report':{
    const note=cmd==='report'?prompt('লাইন নম্বর ও প্রস্তাবিত অনুবাদ লিখুন। ক্লিপবোর্ডে কপি হবে।'):'' 
    if(note===null)return
    const text=title+' · '+bn(g)+' · '+label(pdf)+' '+location.href+' '+note
    try{await navigator.clipboard.writeText(text);tell('কপি হয়েছে। শিক্ষক বা শিক্ষার্থীকে পাঠাতে পারেন।')}catch{tell(text)}
   }
  }
 }
 window.addEventListener('keydown',e=>{
  if(e.target.closest('input,textarea,select,dialog,button')||e.altKey||e.ctrlKey||e.metaKey||q('dict').open)return
  if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();turn(e.key==='ArrowRight'?1:-1)}
 },{signal})
 compact.addEventListener('change',()=>{if(mode==='scan')draw()},{signal})
 let points=new Map(),start,initial,distance
 const gap=()=>{const [a,b]=points.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
 view.onpointerdown=e=>{
  if(e.target.closest('button,[data-word]'))return
  points.set(e.pointerId,e);view.setPointerCapture(e.pointerId)
  if(points.size===1)start=e
  else if(points.size===2){distance=gap();initial=scale;start=null}
 }
 view.onpointermove=e=>{
  if(!points.has(e.pointerId))return
  points.set(e.pointerId,e)
  if(points.size===2&&distance)zoom(initial*gap()/distance)
  else if(start&&scale>1){view.scrollLeft+=start.clientX-e.clientX;start=e}
 }
 view.onpointerup=e=>{
  if(points.delete(e.pointerId)&&start&&scale<=1&&Math.abs(e.clientX-start.clientX)>65&&Math.abs(e.clientY-start.clientY)<55)turn(e.clientX<start.clientX?1:-1)
  start=null
 }
 view.onpointercancel=()=>{points.clear();start=null}
 open(pdf)
}
