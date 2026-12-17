'use strict'
const $=s=>document.querySelector(s), main=$('main'), grades=[6,7,8,9,10], names=['ষষ্ঠ','সপ্তম','অষ্টম','নবম','দশম'], bn=n=>n.toLocaleString('bn-BD')
const words=L.flatMap(l=>l.words||[]), games=['Word Match','Word Scramble','Sentence Builder','Grammar Detective','Vocabulary Memory','Missing Word','Synonym & Antonym','Listening Challenge']
let state={saved:{},history:[],marks:[],g:6},run
try{Object.assign(state,JSON.parse(localStorage.ewl||'{}'))}catch{}
function save(){try{localStorage.ewl=JSON.stringify(state)}catch{}}
function show(s,title='English with Lota'){clearInterval(ticker);document.title=title+' · বাংলা সহায়িকায় ইংরেজি';let changed=!!main.querySelector?.(":scope > :not(noscript)");main.innerHTML=s;if(changed)main.focus();scrollTo(0,0)}
const button=(label,action,v='',cl='')=>'<button class="'+cl+'" data-act="'+action+'" data-v="'+v+'">'+label+'</button>'
const card=(link,title,sub)=>'<a class="card" href="#'+link+'"><small>'+sub+'</small><b>'+title+' →</b></a>'
const grid=arr=>'<div class="grid">'+arr.join('')+'</div>'
const selector='<h2 id="pick">শ্রেণি বেছে নাও</h2><div class="grades">'+grades.map(g=>'<a class="card" href="#class/'+g+'"><span>→</span><small>CLASS '+g+'</small><b>'+names[g-6]+'</b>১ম ও ২য় পত্র</a>').join('')+'</div>'
const list=a=>grid(a.map(l=>card('lesson/'+L.indexOf(l),l.title,'CLASS '+l.g+' · '+l.k)))
const intro='<h2>শিক্ষকের পরিচয়</h2><p>মোছাঃ লতা আখতার · সহকারী শিক্ষক (ইংরেজি)<br>কাহালু সিদ্দিকীয়া কামিল মাদ্রাসা, বগুড়া।</p><p>এটি একটি স্বাধীন শিক্ষামূলক উদ্যোগ।</p>'
const playLinks=()=>grid(games.map((t,i)=>card('game/'+i,t,'PLAY / 0'+(i+1))))
const switches=path=>'<div class="row">'+grades.map(g=>'<a class="'+(g===state.g?'btn':'')+'" href="#'+path+'/'+g+'">Class '+g+'</a>').join('')+'</div>'
const here=()=>L.filter(l=>l.g===state.g)
function word(w){let i=words.indexOf(w),[en,m,pos,ex,tr]=w;return '<details><summary>'+en+' · '+pos+'</summary><h3>'+m+'</h3>'+ex+'<br>'+tr+'<div class="row">'+button('শুনুন','speak',i)+button(state.saved[i]?'বাদ দিন':'সংরক্ষণ','fav',i)+'</div></details>'}
function render(){
let [p,x,y]=location.hash.slice(1).split('/'),n=Number(x)
run=null
if(['class','words','games','test','Reading','Grammar','Writing'].includes(p)&&grades.includes(n)){state.g=n;save()}
let a=here(),g=state.g
if(!p||p==='home')return show('<section class="hero"><span>LEARN • PRACTICE • PLAY • EXCEL</span><h1>সহজে ইংরেজি শিখি,<br><em>আত্মবিশ্বাসে এগিয়ে যাই।</em></h1><p>দাখিল ষষ্ঠ থেকে দশম শ্রেণি · বাংলা ব্যাখ্যাসহ</p><div class="row"><a class="btn" href="#classes">শ্রেণি নির্বাচন করুন ↓</a><a href="#test">অনুশীলন শুরু করুন →</a></div></section>'+selector+'<p><a href="#books">বোর্ড বই ও পাঠসূচি →</a>　<a href="/classroom/">ব্যাচ, বাড়ির কাজ ও পরীক্ষা →</a></p><h2>আজকের অনুশীলন</h2>'+grid([card('lesson/'+(state.last??0),L[state.last??0].title,state.last!=null?'আবার পড়ো':'READ & LISTEN'),card('words',a[0].words[new Date().getDate()%6][0],'WORD OF THE DAY'),card('games','খেলে শিখি','৮টি শব্দ ও বাক্যের খেলা'),card('test','নিজেকে যাচাই','১০ প্রশ্নের মডেল কুইজ')])+'<h2>Grammar Academy</h2>'+list(a.slice(1,5))+intro)
if(p==='classes')return show(selector+'<p>২০২৬ · মৌলিক সহায়ক উপকরণ। বোর্ড পাঠের সঙ্গে মিলিয়ে দেখার কাজ বাকি।</p><a href="#books">পাঠ্যবইয়ের উৎস →</a>')
if(p==='class')return show(switches('class')+'<h1>'+names[g-6]+' শ্রেণি</h1><a href="#books">২০২৬ বোর্ড বই ও সূচি →</a><h2>প্রথম পত্র · Reading & Listening</h2>'+list(a.slice(0,1))+'<h2>দ্বিতীয় পত্র · Grammar & Writing</h2>'+list(a.slice(1))+'<h2>আরও চর্চা</h2>'+grid([card('test','মডেল কুইজ','Exam practice'),card('games','খেলা','Game zone'),card('words','শব্দ','Vocabulary')]),'Class '+g)
if(['Reading','Grammar','Writing'].includes(p))return show(switches(p)+'<h1>'+p+'</h1>'+list(a.filter(l=>l.k===p)),p)
if(p==='lesson'&&L[n]){
let l=L[n];state.last=n;state.g=l.g;save()
let html='<article><a href="#class/'+l.g+'">← Class '+l.g+'</a>　<span class="tag">'+l.k+' · ২০২৬</span><h1>'+l.title+'</h1><div class="row noprint">'+button(state.marks.includes(n)?'বুকমার্ক সরান':'বুকমার্ক','mark',n)+button('প্রিন্ট','print')+(l.en?button('ধীরে শুনি','listen',n):'')+'</div><p>'+l.bn+'</p>'
if(l.en)html+='<p lang="en">'+l.en+'</p>'
if(l.words)html+='<h2>শব্দার্থ</h2>'+l.words.map(word).join('')+'<h2>নিজে বলো</h2>'+l.qa[0]+'<details><summary>নমুনা উত্তর</summary>'+l.qa.slice(1).join('<br>')+'</details><p>Retell the story in three sentences.</p>'
if(l.prompt)html+='<p>'+l.note+'</p><h2>এবার নিজে লেখো</h2>'+l.prompt+'<label>অনুশীলনের খাতা (সংরক্ষিত হবে না)<textarea id="draft"></textarea></label><output></output><p>নিজে দেখো — বিষয়, বিন্যাস, ব্যাকরণ, শব্দচয়ন, বানান ও যতিচিহ্ন।</p>'
if(l.q.length)html+='<h2>অনুশীলন</h2>'+button('কুইজ শুরু →','quiz',n,'btn')+'<ol>'+l.q.map(([s,o,ans,why])=>'<li>'+s+'<br>'+o.join(' / ')+'<details><summary>উত্তর দেখো</summary>'+ (s.includes('___')?s.replace('___',ans):ans)+' · '+why+'</details></li>').join('')+'</ol>'
let related=here(),next=related[(related.indexOf(l)+1)%related.length]
return show(html+'<a href="#lesson/'+L.indexOf(next)+'">পরবর্তী পাঠ · '+next.title+' →</a></article>',l.title)}
if(p==='words')return show(switches(p)+'<h1>Vocabulary Lab</h1>শব্দে চাপ দিয়ে অর্থ দেখো। '+a[0].words.map(word).join('')+button('শব্দের কুইজ','game',0))
if(p==='test')return show(switches(p)+'<article><h1>Quick Quiz</h1><label>সময় বেছে নাও<select id="tempo"><option value="30">প্রতি প্রশ্নে ৩০ সেকেন্ড</option><option value="free">সময় ছাড়াই চর্চা</option></select></label><p>পাঠটি আগে পড়ে নাও। এরপর ১০টি প্রশ্নে নিজেকে যাচাই করো। এটি বোর্ড পরীক্ষা নয়।</p><p lang="en">'+a[0].en+'</p>'+button('কুইজ শুরু করি →','test','','btn')+'</article>')
if(p==='games')return show(switches(p)+'<div class="arcade"><h1>Game Zone</h1><a class="line" href="#duel/'+state.g+'">একই ডিভাইসে দুজন খেলি →</a><p>একটি খেলা বেছে নাও। খেলা শেষে ভুলগুলো আবার চর্চা করতে পারবে।</p></div><div class="lanes">'+games.map((title,i)=>'<a href="#game/'+i+'" class="lane"><i aria-hidden="true">'+['🔗','🔤','🧱','🔎','🧠','🧩','🔄','🎧'][i]+'</i><div><b>'+title+'</b><span>'+['অর্থ মেলাও','অক্ষর সাজাও','বাক্য বানাও','নিয়ম খুঁজে নাও','জোড়া মনে রাখো','শূন্যস্থান পূরণ করো','সমার্থক ও বিপরীত শব্দ','শুনে চিনে নাও'][i]+'</span><small>খেলি　→</small></div></a>').join('')+'</div>','Game Zone')
if(p==='game'&&games[n])return show('<article><a href="#games">← সব খেলা</a><h1>'+games[n]+'</h1><p>Class '+g+' · '+['শব্দের সঠিক বাংলা অর্থে চাপ দাও।','এলোমেলো অক্ষর সাজিয়ে শব্দটি লেখো।','শব্দে চাপ দিয়ে বাক্যটি সাজাও।','নিয়ম মেনে সঠিক রূপ বেছে নাও।','শব্দ ও অর্থের জোড়া খুঁজে বের করো।','বাক্যের হারানো শব্দটি খুঁজে নাও।','সমার্থক বা বিপরীত শব্দ বেছে নাও। সব শ্রেণির জন্য।','শুনে অথবা বাক্য দেখে শব্দটি শনাক্ত করো।'][n]+'</p>'+button('শুরু','game',n,'btn')+'</article>',games[n])
if(p==='search')return show('<h1>খুঁজুন</h1><label>শব্দ, পাঠ বা বিষয় <input type="search" id="find"></label><div id="results">'+list(L)+'</div>')
if(p==='me'){let h=state.history,due=Object.keys(state.saved).filter(i=>state.saved[i].due<=Date.now())
return show('<h1>আমার পড়া</h1>এই ব্রাউজারে অনুশীলন · '+(state.xp??h.reduce((s,r)=>s+r[1],0))+' পয়েন্ট<h2>বুকমার্ক</h2>'+list(state.marks.map(i=>L[i]))+'<h2>আজকের রিভিশন</h2>'+(due.length?button('শুরু','review'): 'আজ আর কোনো শব্দ বাকি নেই।')+Object.keys(state.saved).map(i=>word(words[i])).join('')+'<h2>সাম্প্রতিক ফল</h2>'+h.slice(0,15).map(r=>'<p>'+r[0]+' · '+r[1]+'/'+r[2]+'</p>').join('')+button('এই ডিভাইসের অগ্রগতি মুছুন','clear'))}
if(p==='books')return show('<h1>দাখিল · ২০২৬ শিক্ষাবর্ষ</h1><p>সূচির সংখ্যা বইয়ে ছাপা পৃষ্ঠা বোঝায়। PDF-এর প্রথম কয়েকটি পাতার জন্য স্ক্রিনের পৃষ্ঠা আলাদা হতে পারে। পাঠসহায়িকা দেখতে Reading Studio ও Grammar Academy খুলুন।</p>'+books.map(([grade,path,r,gram,titles,pages],i)=>'<article><h2>'+grade+' শ্রেণি</h2><div class="row"><a class="btn" href="https://drive.google.com/file/d/'+r+'/view?usp=drive_link">English For Today →</a><a href="https://drive.google.com/file/d/'+gram+'/view?usp=drive_link">English Grammar and Composition →</a></div><details><summary>প্রথম পত্র · '+bn(pages.length)+(i?'টি ইউনিট':'টি পাঠ')+'</summary><ol>'+titles.split('|').map((title,j)=>'<li>'+title+' · পৃ. '+bn(pages[j])+'</li>').join('')+'</ol></details><a href="https://nctb.gov.bd/pages/static-pages/'+path+'">NCTB বইয়ের তালিকা →</a></article>').join('')+'<a href="https://nctb.gov.bd/pages/static-pages/6922de8f933eb65569e1b977">Listening Text · NCTB</a><p>১৫ ডিসেম্বর ২০২৬ · নিজস্ব অনুশীলন বোর্ডের প্রশ্ন নয়। ২০২৭ সালের পরীক্ষা কাঠামো যাচাই বাকি।</p>','দাখিল ইংরেজি বই ২০২৬')
if(p==='help')return show(intro+'<details><summary>কীভাবে শুরু করব?</summary>শ্রেণি বেছে একটি পাঠ পড়ো। কুইজ শেষে ভুলগুলো আবার দেখো।</details><details><summary>শব্দ শুনতে পারছি না কেন?</summary>ডিভাইসের ইংরেজি কণ্ঠ প্রয়োজন। বিকল্প হিসেবে লেখা পড়ো।</details><a href="#books">বই ও উৎস</a>')
if(p==='privacy')return show('<article><h1>গোপনীয়তা ও শর্ত</h1>অতিথির বুকমার্ক, শব্দ ও ফল এই ব্রাউজারে থাকে। শেয়ার করা ফোনে আমার পড়া থেকে মুছে দাও। নাম বা ব্যক্তিগত তথ্য লিখো না। ডিভাইসের কণ্ঠসেবা ইন্টারনেট ব্যবহার করতে পারে। ব্যক্তিগত অনুশীলনের জন্য ব্যবহার করো।<p>Guest progress stays in this browser. Clear it on shared devices. Speech may use your device’s online service. Independent practice only.</p></article>')
show('<h1>পাতা পাওয়া যায়নি</h1><a href="#home">ফিরে যান</a>')}

function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function say(t){if(!window.speechSynthesis)return alert('কণ্ঠসেবা নেই। লেখাটি পড়ো।');speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(t);u.lang='en-GB';u.rate=.78;speechSynthesis.speak(u)}
async function prepareScore(){
 if(location.protocol==='file:')return {signed:false}
 try{
  let res=await fetch('/classroom/practice-session',{cache:'no-store'})
  if(!res.ok)return null
  return await res.json()
 }catch{return null}
}
async function storeScore(r,el){
 const auth=await r.auth
 if(auth?.signed===false){
  if(r.sourceId){state.done??={};state.done[r.sourceId]=[r.score,r.q.length]}
  state.xp=(state.xp??state.history.reduce((sum,row)=>sum+row[1],0))+r.score
  state.history.unshift([r.name,r.score,r.q.length,Date.now()])
  state.history.length=Math.min(state.history.length,100);save()
  el.innerHTML='এই ব্রাউজারের ফল · <a href="#me">আগের ফল</a><br><a href="/classroom/signin">পরের কুইজের আগে লগইন করো →</a>'
  return
 }
 if(!auth?.student){el.textContent=auth?'স্কোর সংরক্ষণে সক্রিয় শিক্ষার্থী অ্যাকাউন্ট প্রয়োজন।':'অ্যাকাউন্ট যাচাই করা যায়নি। স্কোর সংরক্ষিত হয়নি।';return}
 try{
  const body=new URLSearchParams({csrf_token:auth.csrf,ticket:auth.ticket,attempt:r.attempt,title:r.name.slice(0,180),points:r.score,total:r.q.length,grade:r.grade})
  const res=await fetch('/classroom/scores',{method:'POST',body})
  if(!res.ok||!(await res.json()).saved)throw Error()
  el.innerHTML='✓ অ্যাকাউন্টে রাখা হয়েছে　<a href="/classroom/scores">আমার স্কোর →</a>'
 }catch{
  el.textContent='স্কোর সংরক্ষণ হয়নি। '
  const retry=document.createElement('button')
  retry.textContent='আবার চেষ্টা করো'
  retry.onclick=()=>{el.textContent='সংরক্ষণ চলছে…';storeScore(r,el)}
  el.append(retry)
 }
}
function attemptInfo(){return {auth:prepareScore(),grade:state.g,attempt:Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')}}
function start(name,q,mode=-1){unlockAudio();run={...attemptInfo(),free:$('#tempo')?.value==='free',name,q,mode,i:0,score:0,miss:[]};ask()}
function game(n){unlockAudio();
if(typeof course!=='undefined'){
let source=course.filter(t=>t.g===Math.min(9,state.g)),bank=source.flatMap(t=>t.words||[])
if(n===3)return start(games[n],shuffle(source.filter(t=>t.k==='Grammar').flatMap(t=>t.q)).slice(0,8),3)
if([0,1,2,4,5,7].includes(n)){

let pairs=shuffle(bank).filter((w,i,a)=>a.findIndex(x=>x[0]===w[0]||x[2]===w[2])===i).slice(0,6)
if(n===2)return start(games[n],pairs.map(([e,p,m,pos,ex])=>{let seq=shuffle(ex.split(' '));if(seq.join(' ')===ex)seq.reverse();return ['Use “'+e+'” · '+m,seq,ex,ex]}),2)
if(n===5||n===7)return start(games[n],pairs.map(([e,p,m,pos,ex])=>[n===5?ex.replace(e,'____')+' ('+m+')':ex,pairs.map(x=>x[0]),e,ex+' · '+m]),n)
if(n===4){run={...attemptInfo(),deck:shuffle(pairs.slice(0,4).flatMap(([e,p,m],i)=>[[e,i],[m,i]])),open:null,done:[],tries:0};return memory()}
if(n===0)return start(games[n],pairs.map(([e,p,m])=>[e,pairs.map(x=>x[2]),m,e+' · '+p]),0)
return start(games[n],pairs.map(([e,p,m])=>{let seq=shuffle(e).join('');return [m+' · '+(seq===e?e.split('').reverse().join(''):seq),[e],e,p]}),1)
}
}
let w=here()[0].words, q=w.map(([e,m,p,ex,tr],i)=>[m,shuffle(w.map(a=>a[0])),e,ex+' · '+tr])
if(n===0)q=here()[0].q.slice(3)
if(n===1)q.forEach(r=>{let s=shuffle(r[2]).join('');r[0]+=' · '+(s===r[2]?s.split('').reverse().join(''):s)})
if(n===2)q=w.map(([e,m,p,ex,tr])=>{let a=shuffle(ex.split(' '));if(a.join(' ')===ex)a.reverse();return [tr,a,ex,ex]})
if(n===3)q=shuffle(here().slice(1).flatMap(l=>l.q)).slice(0,6)
if(n===4){let deck=shuffle(w.slice(0,4).flatMap(([e,m],i)=>[[e,i],[m,i]]));run={...attemptInfo(),deck,open:null,done:[],tries:0};return memory()}
if(n===5)q.forEach((r,i)=>{r[0]=w[i][3].replace(new RegExp('\\b'+r[2]+'\\b','i'),'___')})
if(n===6)q=[['quiet ↔ opposite',['noisy','silent','calm'],'noisy','নীরবের বিপরীত কোলাহলপূর্ণ।'],['genuine ≈ similar',['real','false','late'],'real','দুটিই আসল বোঝায়।'],['wet ↔ opposite',['dry','damp','soft'],'dry','ভেজা ও শুকনো বিপরীত।'],['postpone ≈ similar',['delay','begin','cancel'],'delay','পিছিয়ে দেওয়া।'],['choose ≈ similar',['select','hide','forget'],'select','বেছে নেওয়া।']]
if(n===7)q.forEach((r,i)=>r[0]=w[i][3])
start(games[n],shuffle(q),n)}
function memory(){
let r=run;show('<article><a href="#games">← বের হও</a><h2>Vocabulary Memory · '+r.done.length+'/4</h2>চেষ্টা '+r.tries+'<div class="grid">'+r.deck.map(([t,id],i)=>r.done.includes(id)?'<p class="good">'+t+' ✓</p>':button(r.open===i||r.other===i?t:'কার্ড '+(i+1),'flip',i)).join('')+'</div>'+(r.other!=null?button('মেলেনি · আবার চেষ্টা','hide'):'')+'</article>')
if(r.done.length===4){r.name=games[4];r.score=4;r.q=Array(4);r.miss=[];r.mode=4;finish()}}
function finish(){let r=run
const pct=Math.round(100*r.score/r.q.length)
show('<article class="results"><div class="report"><img class="owlFace happy" src="/still.svg" alt=""><div class="percent" style="--pct:'+pct+'%">'+bn(pct)+'%</div><div><small>কুইজের ফলাফল</small><h1>'+r.name+' · '+r.score+'/'+r.q.length+'</h1><b>✓ সঠিক '+bn(r.score)+'　·　আবার দেখো '+bn(r.miss.length)+'</b></div></div><p id="sync" role="status">স্কোর যাচাই চলছে…</p>'+(r.tries?'জোড়া খুঁজতে চেষ্টা '+r.tries+' বার।':'')+(r.miss.length?'<h2>আবার দেখো</h2>'+r.miss.map(([s,o,a,why])=>'<p>'+s+' → <b>'+a+'</b><br>'+why+'</p>').join(''):'সবগুলো সঠিক!')+'<div class="row">'+button('আবার শুরু','retry')+(r.miss.length?button('ভুলগুলো আবার করি','errors'):'')+'<a href="#class/'+state.g+'">পাঠে ফিরি</a></div></article>');storeScore(r,$('#sync'))}
let ticker, audioCtx
function unlockAudio(){
 if(state.muted)return
 try{
  audioCtx??=new (window.AudioContext||window.webkitAudioContext)()
  if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{})
 }catch{}
}
function chime(ok){
 if(state.muted||!audioCtx)return
 try{
  const ctx=audioCtx,at=ctx.currentTime
  ;(ok?[523.25,659.25,783.99]:[330,246.94]).forEach((hz,i)=>{
   const osc=ctx.createOscillator(),gain=ctx.createGain(),t=at+i*.095
   osc.type='sine';osc.frequency.value=hz
   gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.105,t+.014)
   gain.gain.exponentialRampToValueAtTime(.0001,t+.34)
   osc.connect(gain).connect(ctx.destination);osc.start(t);osc.stop(t+.36)
  })
 }catch{}
}
function soundLabel(){return state.muted?'🔇 সাউন্ড বন্ধ':'🔊 সাউন্ড চালু'}
function clock(r,reset){
 const dial=$('.dial'),left=$('#secs')
 if(r.free){r.until=Infinity;dial.outerHTML='<b class="tag">সময়মুক্ত</b>';return}
 if(!reset)r.until=Date.now()+30000
 function tick(){
  if(run!==r||!dial.isConnected||r.lock)return
  const ms=Math.max(0,r.until-Date.now()),sec=Math.ceil(ms/1000)
  left.textContent=bn(sec)
  dial.style.setProperty('--arc',ms/30000*360+'deg')
  dial.classList.toggle('urgent',sec<=5)
  if(!ms)answer('',true)
 }
 ticker=setInterval(tick,100);tick()
}
function ask(reset=false){
let r=run;if(r.i===r.q.length)return finish()
r.lock=false;r.parts=[];let [s,o]=r.q[r.i],m=r.mode
show('<article class="quizBox"><div class="quizTools"><a href="#'+(m>=0?'games':'class')+'/'+state.g+'">← বের হও</a>'+button(soundLabel(),'mute')+'</div><div class="quizHead"><img class="owlFace" src="/still.svg" alt=""><div><small>প্রশ্ন '+bn(r.i+1)+' / '+bn(r.q.length)+'　·　★ স্কোর <span id="score">'+bn(r.score)+'</span></small><h2>'+r.name+'</h2></div><div class="dial" role="timer"><b id="secs">৩০</b><span>সেকেন্ড</span></div></div><progress aria-label="প্রশ্নের অগ্রগতি" value="'+(r.i+1)+'" max="'+r.q.length+'"></progress>'+((r.name===here()[0].title||r.name==='Class '+state.g)?'<details><summary>গল্পটি আবার পড়ো</summary><p lang="en">'+here()[0].en+'</p></details>':'')+(m===7?'<p>'+button('বাক্য শুনি','audio')+'</p><details><summary>লেখা দেখো</summary>'+s+'</details>':'<h2>'+s+'</h2>')+'<div id="choices" class="'+(m===2?'row':'stack')+'">'+(m===1?'<label>Spelling <input id="spell" autocomplete="off"></label>'+button('যাচাই','spell'):shuffle(o.map((_,i)=>i)).map(i=>button(o[i],m===2?'part':'answer',i)).join(''))+'</div><div id="feedback" aria-live="polite"></div></article>')
clock(r,reset)}
function answer(v,expired=false){let r=run;if(r.lock)return;r.lock=true;clearInterval(ticker)
expired=expired||Date.now()>=r.until
if(expired){$('#secs').textContent=bn(0);$('.dial').style.setProperty('--arc','0deg')}
let item=r.q[r.i],[s,o,a,why,id]=item,ok=!expired&&(r.mode===1?v.trim().toLowerCase()===a.toLowerCase():v.trim()===a.trim())
$('.owlFace').className='owlFace '+(ok?'happy':'kind')
if(ok)r.score++;else r.miss.push(item)
$('#score').textContent=bn(r.score);chime(ok)
if(id!=null){let k=state.saved[id];k.stage=ok?Math.min(4,k.stage+1):0;k.due=Date.now()+[0,1,3,7,14][k.stage]*86400000;save()}
$('#choices').hidden=true
$('#feedback').innerHTML='<div class="verdict '+(ok?'win':'miss')+'"><strong><i aria-hidden="true">'+(ok?'✓':'✕')+'</i>'+(ok?'একদম ঠিক!':expired?'সময় শেষ!':'আবার চেষ্টা করি')+'</strong><p>সঠিক উত্তর · <b>'+a+'</b></p>'+(why?'<div>'+why+'</div>':'')+'</div>'+button(r.i+1===r.q.length?'ফলাফল দেখো →':'পরবর্তী প্রশ্ন →','next','','btn')
$('#feedback button').focus({preventScroll:true})
$('#feedback').scrollIntoView({block:'nearest'})}
main.addEventListener('keydown',e=>{if(e.target.id==='spell'&&e.key==='Enter'&&!e.isComposing)answer(e.target.value)})
main.addEventListener('click',ev=>{
let b=ev.target.closest('button');if(!b)return;let i=+b.dataset.v,r=run,t=b.dataset.act
switch(t){
case 'print':return print()
case 'listen':return say(L[i].en)
case 'speak':return say(words[i][0])
case 'audio':return say(r.q[r.i][0])
case 'mark':state.marks=state.marks.includes(i)?state.marks.filter(j=>j!==i):[...state.marks,i];save();return render()
case 'fav':if(state.saved[i])delete state.saved[i];else state.saved[i]={stage:0,due:0};save();b.textContent=state.saved[i]?'বাদ দিন':'সংরক্ষণ';return
case 'review':return start('Revision',Object.keys(state.saved).filter(j=>state.saved[j].due<=Date.now()).map(j=>[words[j][1],shuffle(words.map(w=>w[0]).filter(w=>w!==words[j][0])).slice(0,3).concat(words[j][0]),words[j][0],words[j][3],j]))
case 'clear':if(confirm('মুছে ফেলবে?')){localStorage.removeItem('ewl');location.reload()}return
case 'test':return start('Class '+state.g,shuffle(here().flatMap(l=>l.q)).slice(0,10))
case 'quiz':return start(L[i].title,shuffle(L[i].q))
case 'game':return game(i)
case 'answer':return answer(r.q[r.i][1][i])
case 'spell':return answer($('#spell').value)
case 'part':r.parts.push(b.textContent);b.disabled=true;$('#feedback').textContent=r.parts.join(' ');$('#feedback').insertAdjacentHTML('beforeend',button('নতুন করে সাজাই','reset'));if(r.parts.length===r.q[r.i][1].length)answer(r.parts.join(' '));return
case 'mute':state.muted=!state.muted;save();b.textContent=soundLabel();unlockAudio();return
case 'reset':return ask(true)
case 'next':r.i++;return ask()
case 'errors':return start(r.name,r.miss,r.mode);case 'retry':if(r.mode>=0)return game(r.mode);if(r.name==='Revision')return render();start(r.name,shuffle(r.q));run.sourceId=r.sourceId;return
case 'flip':if(r.other!=null||r.open===i)return;if(r.open==null)r.open=i;else{r.tries++;chime(r.deck[r.open][1]===r.deck[i][1]);if(r.deck[r.open][1]===r.deck[i][1]){r.done.push(r.deck[i][1]);r.open=null}else r.other=i}return memory()
case 'hide':r.open=r.other=null;return memory()
}})
main.oninput=e=>{let s=e.target.value.trim();if(e.target.id==='draft')$('output').textContent=(s?s.split(/\s+/).length:0)+' words';if(e.target.id==='find')$('#results').innerHTML=(arr=>arr.length?list(arr):'<p>কিছু পাওয়া যায়নি।</p>')(L.filter(l=>JSON.stringify(l).normalize().toLowerCase().includes(s.normalize().toLowerCase())))}
