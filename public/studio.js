'use strict'
const ico=['M3 10L12 3L21 10V21H15V14H9V21H3Z','M12 6Q8 3 2 4V19Q8 18 12 21Q16 18 22 19V4Q16 3 12 6V21','M4 4H20V20H4ZM8 9H16M8 14H12','M4 20L9 19L21 7L17 3L5 15ZM14 6L18 10','M5 5H16V20H5ZM9 2H20V16','M4 17H7V20H4ZM10 10H13V20H10ZM16 4H19V20H16Z','M4 7Q12 5 20 7L22 17Q22 21 18 18L15 15H9L6 18Q2 21 2 17ZM6 11H10M8 9V13M16 10H17M18 12H19','M5 4H19V21L12 16L5 21Z','M2 8L12 3L22 8L12 13ZM5 11V17Q12 22 19 17V11','M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10L22 22']
const icons=i=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+ico[i]+'"/></svg>'
const paths=['home','Reading','Grammar','Writing','words','test','games','me','books','search'],labels=['হোম','Reading Studio','Grammar Academy','Writing Studio','শব্দভান্ডার','মডেল পরীক্ষা','খেলে শিখি','আমার পড়া','বই ও পাঠসূচি','খুঁজুন']
function nav(p){$('#menu').innerHTML=paths.map((s,i)=>(i===0||i===5||i===8?'<div class="cap">'+({0:'Learn',5:'Practice',8:'Library'})[i]+'</div>':'')+'<a href="#'+s+'" class="'+(s===p?'active':'')+'">'+icons(i)+labels[i]+'</a>').join('');toggleMenu(false)}
function toggleMenu(on){$('.side').classList.toggle('open',on);$('#menuBtn').setAttribute('aria-expanded',on)}
$('#menuBtn').onclick=()=>toggleMenu(!$('.side').classList.contains('open'))
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false)})
document.addEventListener('click',e=>{if(e.target.closest('a,main'))toggleMenu(false)})
const ewlGrade=g=>Math.min(9,g),bookID=(g,k)=>'C0'+(g>=9?'910':g)+(k==='Reading'?'_EFT':'_GC')
const applicable=(k,g=state.g)=>course.filter(r=>r.g===ewlGrade(g)&&(!k||r.k===k))
const bookLink=(r,g=state.g)=>'https://drive.google.com/file/d/'+books[ewlGrade(g)-6][r.k==='Reading'?2:3]+'/view?usp=drive_link'
const head=(k,t)=>'<div class="section"><div class="cap">'+k+'</div><h2>'+t+'</h2></div>'
const gradeStrip=path=>'<div class="grades">'+grades.map(g=>'<a class="grade '+(g===state.g?'active':'')+'" href="#'+path+'/'+g+'"><span>→</span><small>CLASS</small><b>'+String(g).padStart(2,'0')+'</b>'+names[g-6]+'</a>').join('')+'</div>'
const link=r=>'#study/'+r.id+'/'+(ewlGrade(state.g)===r.g?state.g:r.g)
const source=r=>r.p?'পৃষ্ঠা '+bn(r.p)+' · PDF '+bn(r.p+5)+' · '+r.a:'অধ্যায়ের শুরু · পৃষ্ঠা '+bn(catalog[r.b][r.u-1][1])
const row=r=>'<a class="line" href="'+link(r)+'"><span>'+r.title+'<small>'+source(r)+'</small></span>'+(state.done?.[r.id]?'চর্চা হয়েছে ':'')+' →</a>'
const wordKey=(r,i)=>r.id+':'+i
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const allTerms=course.flatMap(r=>(r.words||[]).map((w,i)=>({w,r,i})))
function wordRow(r,i){let [term,pron,m,pos,example]=r.words[i],k=wordKey(r,i)
return '<div class="word"><div><b lang="en">'+term+'</b><small>'+pron+' · '+pos+'</small></div><span>'+m+'</span><div class="tools">'+button('শুনুন','sound',k)+button(state.terms?.[k]?'সরান':'রাখুন','keep',k)+'</div><div class="usage" lang="en">'+example+(r.words[i][5]?'<small>/'+r.words[i][5]+'/ · '+r.words[i][8]+'<br>কাছাকাছি অর্থ · '+r.words[i][6]+(r.words[i][7]==='—'?'':'　বিপরীত · '+r.words[i][7])+'</small>':'<small lang="bn">'+esc(parallel.examples[example]||'')+'</small>')+' '+button('বাক্য শুনি','repeat',k)+'</div></div>'}
const badges=['📖','🧩','✍️','💬','🎮','🎯']
function home(){
const g=state.g, reading=applicable('Reading'), r=course.find(t=>t.id===state.resume&&t.g===ewlGrade(g))||reading[0]
const words=reading.reduce((n,t)=>n+t.words.length,0),done=applicable().filter(t=>state.done?.[t.id]).length
const pathsForGrade=[
 ['Reading','Reading Studio','গল্প, সংলাপ ও পাঠের কুইজ',reading.length+'টি অংশ'],
 ['Grammar','Grammar Academy','নিয়ম বুঝে বাক্য বানাও',applicable('Grammar').length+'টি নিয়ম'],
 ['Writing','Writing Studio','নমুনা দেখে নিজে লেখো',applicable('Writing').length+'টি মডেল'],
 ['words','Vocabulary Lab','শোনো, বলো ও মনে রাখো',words+'টি এন্ট্রি'],
 ['games','Game Zone','শব্দ আর বাক্য নিয়ে খেলো',games.length+'টি খেলা'],
 ['test','Quick Quiz','১০ প্রশ্নে নিজেকে যাচাই করো','প্রতি প্রশ্নে ৩০ সেকেন্ড']]
return show(`<section class="sky"><div class="welcome"><span class="skyTag">✦　দাখিল ২০২৬　·　${names[g-6]} শ্রেণি</span><h1>চলো, ইংরেজি শিখি<br><em>গল্পে আর খেলায়!</em></h1>
<p>${r.id===state.resume?'যেখানে থেমেছিলে':'প্রথম পাঠ'}　·　<strong>${r.title}</strong></p>
<div class="actions"><a class="btn" href="${link(r)}">${r.id===state.resume?'আবার শুরু করি':'পাঠ শুরু করি'}　→</a><a class="btn alt" href="#games/${g}">খেলে শিখি</a></div></div><img src="${state.still?'/still.svg':'/wings.svg'}" width="560" height="335" alt="" fetchpriority="high"></section>
<div class="routeLinks"><a href="#road/${g}">পাঠের পথ　↗</a><a href="#lab/${g}">Speaking Lab</a><a href="/classroom/dashboard">XP ও অগ্রগতি</a><button data-act="motion">${state.still?'অ্যানিমেশন চালু করি':'অ্যানিমেশন বন্ধ করি'}</button></div><section class="club"><div><b>✦　আমার শেখার খাতা</b><small>লগইন করে কুইজ খেললে স্কোর অ্যাকাউন্টে থাকবে।</small></div><div><a href="/classroom/register">অ্যাকাউন্ট খোলো</a><a href="/classroom/signin">লগইন</a><a href="/classroom/scores">★ আমার স্কোর</a></div></section>
<div class="between strand"><h2>তোমার শ্রেণি</h2><a href="#me">★　${done}টি কুইজ সম্পন্ন　›</a></div>
${gradeStrip('home')}<a class="line" href="#lines/${g}">বইয়ের নির্বাচিত পাঠ · ইংরেজির নিচে বাংলা →</a><div class="between strand"><h2>আজ কী শিখবে?</h2><a href="#search">পাঠ খুঁজে নাও　↗</a></div>
<div class="lanes">${pathsForGrade.map(([path,title,copy,count],i)=>`<a class="lane" href="#${path}/${g}"><i aria-hidden="true">${badges[i]}</i><div><b>${title}</b><span>${copy}</span><small>${count}　→</small></div></a>`).join('')}</div>
<section class="section panel">${intro}</section>`,'English with Lota')
}
function explorer(k){
let g=state.g,b=bookID(g,k),rows=catalog[b],a=applicable(k)
let s='<div class="cap">Dakhil　 /　 2026　 /　 '+(g>=9?'Class 9–10 · যৌথ বই':'Class '+g)+'</div><h1>'+({Grammar:'Grammar Academy',Reading:'English for Today',Writing:'Writing Studio'})[k]+'</h1>'+gradeStrip(k)+'<div class="tabs">'+['Reading','Grammar','Writing'].map(t=>'<a href="#'+t+'" class="'+(k===t?'now':'')+'">'+t+'</a>').join('')+'</div><div class="between"><a target="_blank" rel="noopener noreferrer" href="'+bookLink(a[0])+'">NCTB · ২০২৬ বই খুলুন →</a><a href="#search">পাঠ খুঁজুন →</a></div><p>সূচিতে সব অধ্যায় আছে। যেসব অংশের সহায়িকা প্রস্তুত, সেগুলোর নাম খুলে পড়তে পারবে।</p>'
s+='<a class="line" href="#lines/'+g+'/'+b+'/1">মূল বই থেকে নির্বাচিত পাঠ · ইংরেজির নিচে বাংলা →</a><a href="#import/'+g+'">নিজের দ্বিভাষিক পাঠ যোগ করুন</a>'
if(g===6&&['Writing','Grammar'].includes(k))s+='<a class="line" href="paper6.html">দ্বিতীয় পত্র · ৫০ নম্বরের অনুশীলন<small>প্রশ্ন, উত্তর ও মূল্যায়ন</small></a>'
if(g>=7&&k!=='Reading')s+='<a class="line" href="second'+Math.min(9,g)+'.html">দ্বিতীয় পত্র · '+(g>=9?'১০০':'৫০')+' নম্বরের অনুশীলন<small>প্রশ্ন, উত্তর ও মূল্যায়ন</small></a>'
if(g===7&&k==="Reading")s+='<a class="line" href="paper7.html">প্রথম পত্র · ১০০ নম্বরের অনুশীলন<small>৩ ঘণ্টা · প্রশ্নপত্র, উত্তর ও মূল্যায়ন</small></a>'
if(g===8&&k==="Reading")s+='<a class="line" href="paper8.html">প্রথম পত্র · ১০০ নম্বরের অনুশীলন<small>৩ ঘণ্টা · প্রশ্ন ও উত্তরসংকেত</small></a>'
if(g>=9&&k==="Reading")s+='<a class="line" href="paper9.html">প্রথম পত্র · ১০০ নম্বরের অনুশীলন<small>৩ ঘণ্টা · প্রশ্ন ও উত্তরসংকেত</small></a>'
rows.forEach(([title,p,type,n],idx)=>{
 if(type==='Back matter'||(k==='Writing')!==type.startsWith('Composition'))return
 let rr=a.filter(l=>l.u===idx+1)
 let meta=(n?(type==='Lesson'?'Lesson ':'Unit ')+n+'　':'')+title
 s+='<details '+(idx===0&&rr.length?'open':'')+'><summary>'+meta+'<small>পৃষ্ঠা '+bn(p)+'　·　'+(rr.length?bn(rr.length)+'টি সহায়িকা':'বইয়ে পড়ুন · সহায়িকা বাকি')+'</small></summary>'
 let prev='';for(let r of rr){if(r.lesson&&prev!==r.lesson&&r.lesson!==title)s+='<h3>'+r.lesson+'</h3>';s+=row(r);prev=r.lesson}
 s+='<a href="'+bookLink(a[0])+'" target="_blank" rel="noopener noreferrer">মূল বই · পৃষ্ঠা '+bn(p)+' →</a></details>'
})
show(s+head('Extra practice','অতিরিক্ত মৌলিক অনুশীলন')+list(here().filter(l=>l.k===k)),k+' • Class '+g)
}
function lessonGroup(r){return course.filter(x=>x.b===r.b&&x.u===r.u&&x.k===r.k&&((r.b!=="C08_EFT"&&r.b!=="C0910_EFT"&&(r.b!=="C07_EFT"||r.u===1))||x.lesson===r.lesson))}
function worksheet(r,withKey){
 const items=lessonGroup(r)
 const sheet=document.createElement('div')
 sheet.className='worksheet'
 sheet.innerHTML='<h1>English with Lota</h1><h2>'+(r.lesson||r.topic)+' · '+(withKey?'উত্তর ও ব্যাখ্যা':'নিজে করি')+'</h2><p>Class '+r.g+' · English for Today · 2026</p>'+items.map(t=>'<section><h3>'+t.title+' · '+source(t)+'</h3><p>'+t.qa[0]+(withKey?' — '+t.qa[2]+' '+t.qa[3]:' __________________')+'</p><ol>'+t.q.map((q,i)=>'<li>'+q[0]+'<br>'+(withKey?q[2]+' · '+q[3]:shuffle(q[1]).join(' / '))+'</li>').join('')+'</ol></section>').join('')+(r.guide?'<p>'+r.guide[2]+(withKey?' '+r.guide[3]:'')+'</p>':'')
 document.body.append(sheet)
 try{window.print()}finally{sheet.remove()}
}
function additional(r){
 const g=r.guide
 const group=lessonGroup(r)
 const options=shuffle(r.words.map(w=>w[2]))
 return '<section class="afterReading"><h2>শব্দ ও অর্থ মেলাও</h2>'+r.words.map(w=>'<label>'+w[0]+'<select class="pair"><option value="">অর্থ বাছো</option>'+options.map(m=>'<option>'+m+'</option>').join('')+'</select></label>').join('')+button('মিলিয়ে দেখি','match',r.id)+'<output aria-live="polite"></output>'+(g?'<h3>তথ্য সাজাই</h3>'+g[2]+'<details><summary>উত্তর মিলিয়ে দেখি</summary>'+g[3]+'</details>':'')+'<details><summary>নিজের নোট · এই যন্ত্রে</summary><label>ব্যক্তিগত তথ্য লিখবে না<textarea id="journal">'+esc(state.notes?.[r.id]||'')+'</textarea></label><output id="wc"></output>'+button('নোট রাখুন','note',r.id)+'</details><h2>পাঠের মূল্যায়ন</h2><p>সব অংশ থেকে '+bn(group.reduce((n,x)=>n+(x.guide?3:2),0))+'টি প্রশ্ন।</p><div class="tools">'+button('মূল্যায়ন শুরু','finalLesson',r.id,'btn')+button('শব্দ কুইজ · '+bn(group.reduce((n,x)=>n+x.words.length,0)),'wordLesson',r.id)+button('ওয়ার্কশিট','sheet',r.id)+button('উত্তরপত্র','keys',r.id)+'</div></section>'
}
function chapterNav(r){
 const all=applicable('Reading'), i=all.indexOf(r)
 return '<div class="between">'+(i?'<a href="'+link(all[i-1])+'">← আগের অংশ</a>':'')+'<a href="#Reading/'+state.g+'">সব পাঠ</a>'+(all[i+1]?'<a href="'+link(all[i+1])+'">পরের অংশ →</a>':'')+'</div>'
}

function writingContext(r){
 if(!r.writing6)return ''
 const tip=r.u===9?'প্রথমে প্রাপক ও উদ্দেশ্য ঠিক করো। নিচের পরিচয় ও যোগাযোগের তথ্য শুধু অনুশীলনের জন্য। নিজের ব্যক্তিগত তথ্য লিখবে না।':'মূল বাক্য, সহায়ক তথ্য ও শেষ বাক্য আলাদা করে দেখো।'
 return '<aside class="note">'+source(r)+'<br>'+tip+'</aside>'
}
function rulePanel(r){
 if(r.revision)return '<div class="rulePanel"><h3>নিজে চেষ্টা করো</h3><p>'+esc(r.revision[0])+'</p><details><summary>উত্তর ও কারণ</summary>'+esc(r.revision[1])+' · '+esc(r.revision[2])+'</details></div>'
 if(!r.rule)return ''
 const [form,error,hint,task,key]=r.rule
 return '<div class="rulePanel"><small>'+source(r)+'</small><h3>গঠন</h3><p lang="en">'+form+'</p><h3>ভুল এড়াও</h3><p>'+error+'</p><h3>একসঙ্গে করি</h3><p>'+hint+'</p><h3>নিজে লিখি</h3><p>'+task+'</p><details class="noprint"><summary>নমুনা উত্তর মিলিয়ে নাও</summary><p>'+key+'</p></details></div>'
}
function study(r){
let a=applicable(r.k),idx=a.indexOf(r),next=a[idx+1],isR=!!r.words,isW=r.k==='Writing'
let s='<div class="between"><a href="#'+r.k+'">← '+names[state.g-6]+' শ্রেণি　 /　 '+r.k+'</a><div class="tools">'+button('A− / A+','size')+button('ফোকাস','focus')+button('প্রিন্ট','print')+'</div></div>'+head((r.lesson||r.topic)+'　 /　 2026',r.title)+'<div class="tabs"><a class="now" href="#'+r.k+'">পাঠসূচি</a>'+button(isR?'শব্দার্থ':'নিয়ম','jump','first')+button(isW?'মডেল':'বুঝে পড়ি','jump','meaning')+button('অনুশীলন','jump','exercise')+'</div><div class="reader"><article><section id="first">'
 s+=readerLink(r)
 if(isR){
 s+=chapterNav(r)+(r.guide?'<p class="source"><b>এই পাঠে শিখব</b><br>'+r.guide[0]+'</p><h3>আগে ভাবো</h3>'+r.guide[1]+'<p>বইয়ের পৃষ্ঠা '+r.guide[4]+'–'+r.guide[5]+' · নিজস্ব সহায়িকা</p>':'')
 s+='<div class="cap">01　 /　 Vocabulary</div><h2>পড়ার আগে শব্দগুলো শিখি</h2><small>বাংলা উচ্চারণ আনুমানিক। শুনতে ডিভাইসের কণ্ঠ ব্যবহার করা হয়।</small>'+r.words.map((_,i)=>wordRow(r,i)).join('')+'<details class="noprint"><summary>শুনে বলি · Speaking</summary><p>একটি উদাহরণ শুনে লেখাটি আড়াল করে বলো। এবার বাক্যের একটি তথ্য বদলে আবার বলো।</p>'+button('প্রথম বাক্য শুনি','repeat',wordKey(r,0))+button('শোনা থামাই','stop')+'<label><input type="checkbox"> প্রথমে ধীরে, তারপর স্বাভাবিক গতিতে বলেছি</label><label><input type="checkbox"> শব্দের শেষ ধ্বনিটি মিলিয়ে দেখেছি</label><small>নিজে যাচাই করো। মাইক্রোফোন বা রেকর্ডিং লাগে না।</small></details></section><section id="meaning"><div class="cap">02　 /　 Read in your textbook</div><h2>'+r.lesson+'</h2><p class="source">'+source(r)+'<br>বইয়ের চিহ্নিত অংশটি পড়ে নাও।</p><a class="btn noprint" target="_blank" rel="noopener noreferrer" href="'+bookLink(r)+'">বই খুলে পড়ি →</a>'+(r.a.includes('Listening')?'<p>নিচের কাজটি স্বাধীন চর্চা।</p>':'')+(r.reading?practiceLines(r):'<details open><summary>বাংলা ব্যাখ্যা</summary><p>'+r.bn+'</p></details>')+'<p><b>বইয়ের কাজ</b><br>'+r.task+'</p></section><section id="exercise"><div class="cap">03　 /　 Check understanding</div><p class="serif">'+r.qa[0]+'</p>'+r.qa[1]+'<details><summary>নমুনা উত্তর</summary><p lang="en">'+r.qa[2]+'</p>'+r.qa[3]+'</details>'
 }else{
 s+='<span class="tag">'+r.topic+'</span>'+writingContext(r)+'<h2>'+(isW?'লেখার পরিকল্পনা':'নিয়মটি বোঝো')+'</h2><p>'+r.bn+'</p><details class="noprint"><summary>শুনে বলি · Speaking</summary><p>একটি উদাহরণ শুনে লেখাটি আড়াল করে বলো। এবার বাক্যের একটি তথ্য বদলে আবার বলো।</p>'+button('প্রথম বাক্য শুনি','voice',r.id)+button('শোনা থামাই','stop')+'<label><input type="checkbox"> প্রথমে ধীরে, তারপর স্বাভাবিক গতিতে বলেছি</label><label><input type="checkbox"> শব্দের শেষ ধ্বনিটি মিলিয়ে দেখেছি</label><small>নিজে যাচাই করো। মাইক্রোফোন বা রেকর্ডিং লাগে না।</small></details></section><section id="meaning"><div class="cap">Original '+(isW?'model':'example')+'</div><p class="serif" lang="en">'+esc(r.en).replaceAll('\n','<br>')+'</p><p class="note">'+r.tr+'</p>'+rulePanel(r)+button('উদাহরণ শুনি','voice',r.id)+button('থামাও','stop')+'</section><section id="exercise"><h2>এবার নিজে করো</h2>'
 }
 if(isW)s+='<p class="serif">'+r.task+'</p><label>খসড়া · এই ডিভাইসে রাখার জন্য সেভ করো।<textarea id="journal">'+esc(state.notes?.[r.id]||'')+'</textarea></label><output id="wc"></output>'+button('খসড়া রাখুন','note',r.id,'btn')+'<h3>নিজে যাচাই করো</h3>'+['মূল প্রশ্নের উত্তর দিয়েছি','ভাবগুলো সাজিয়েছি','কর্তা ও ক্রিয়া মিলেছে','সঠিক শব্দ ব্যবহার করেছি','বানান ও যতিচিহ্ন দেখেছি'].map(x=>'<label><input type="checkbox"> '+x+'</label>').join('')+'<a href="/classroom/">শিক্ষকের দেওয়া কাজ জমা দিতে ক্লাসরুমে যাও →</a>'
 else s+='<p>'+bn(r.q.length)+'টি প্রশ্ন · উত্তর দেওয়ার পরে ব্যাখ্যা দেখবে।</p>'+button('কুইজ শুরু করুন →','take',r.id,'btn')+'<details><summary>অনুশীলনের প্রশ্ন প্রিন্ট করুন</summary><ol>'+r.q.map(q=>'<li>'+q[0]+'<br>'+shuffle(q[1]).join(' / ')+'</li>').join('')+'</ol>'+button('প্রিন্ট','print')+'</details>'
 if(isW&&r.response)s+='<details><summary>খসড়া মিলিয়ে দেখো · সম্ভাব্য উত্তর</summary><p lang="en">'+esc(r.response).replaceAll('\n','<br>')+'</p></details>'
 if(isR)s+=additional(r)
 s+='</section>'+(next?'<p><a href="'+link(next)+'">এরপর · '+next.title+' →</a></p>':'')+'</article><aside><div class="panel"><div class="cap">Source reference</div><h3>'+r.topic+'</h3>'+source(r)+'<p><small>'+r.b+' · ২০২৬<br>নিজস্ব সহায়িকা</small></p>'+button(state.pins?.[r.id]?'বুকমার্ক সরান':'বুকমার্ক','pin',r.id)+'</div><details open><summary>আরও পড়ি</summary>'+a.filter(t=>t!==r).slice(Math.max(0,idx-1),Math.max(0,idx-1)+4).map(t=>'<a href="'+link(t)+'">'+t.title+'</a>').join('')+'</details></aside></div>'
 state.resume=r.id;save();show(s,r.title)
}
function studio(){
let [p,x,y,z]=location.hash.slice(1).split('/');p=p||'home';nav(p);document.body.classList.remove('focus');window.speechSynthesis?.cancel()
if(grades.includes(+x)&&['home','class','Reading','Grammar','Writing','words','road','lab','lines','duel','recall','import'].includes(p)){state.g=+x;save()}
let r=course.find(t=>t.id===x)
endLab()
document.body.classList.toggle('noMotion',!!state.still)
if(p==='lines')return bookShelf(state.g,y,z)
if(p==='duel')return duel(state.g)
if(p==='recall')return recall(state.g)
if(p==='import')return pairImport(state.g)
if(p==='road')return roadmap(+y===2?2:1)
if(p==='lab')return lab()
if(p==='home'||p==='workspace'||p==='classes')return home()
if(p==='class')return explorer('Reading')
if(['Reading','Grammar','Writing'].includes(p))return explorer(p)
if(p==='study'&&r){state.g=y==='10'&&r.g===9?10:r.g;nav(r.k);return study(r)}
if(p==='words'){
let ts=applicable('Reading')
return show(gradeStrip('words')+'<h1>Vocabulary Lab</h1><a class="line" href="#recall/'+state.g+'">বিরতি দিয়ে শব্দ মনে করি →</a><p>শব্দ শুনে বলো। অর্থ মনে রাখার জন্য পাঠের সঙ্গে মিলিয়ে দেখো।</p>'+ts.map((t,j)=>'<details '+(!j?'open':'')+'><summary>'+t.title+' · '+t.words.length+'</summary>'+t.words.map((_,i)=>wordRow(t,i)).join('')+button('কুইজ','take',t.id)+'</details>').join('')+head('Extra','অতিরিক্ত চর্চা')+here()[0].words.map(word).join(''),'Vocabulary Lab')}
if(p==='search'){show('<h1>পাঠ ও শব্দ খুঁজুন</h1><label>বাংলা বা ইংরেজিতে লিখুন<input id="lookup" type="search" autocomplete="off"></label><div id="hits" class="panel"></div>','Search');$('#lookup').oninput=lookup;return lookup()}
if(p==='me'){render();let saved=allTerms.filter(t=>state.terms?.[wordKey(t.r,t.i)]);let recent=course.find(t=>t.id===state.resume)
main.insertAdjacentHTML('afterbegin','<section class="panel"><div class="cap">This device</div><h2>নিজের পাঠ</h2>'+(recent?row(recent):'প্রথমে একটি পাঠ খোলো।')+'<p>কুইজ সম্পন্ন · '+Object.keys(state.done||{}).length+'</p><a href="/classroom/">ক্লাসের কাজ ও ফল →</a>　<a href="/classroom/scores">★ আমার স্কোর →</a>'+course.filter(t=>state.pins?.[t.id]).map(row).join('')+'<details><summary>বইয়ের শব্দ · '+saved.length+'</summary>'+(saved.length?button('শব্দ ঝালাই করি','revisit'):'')+saved.map(t=>wordRow(t.r,t.i)).join('')+'</details></section>');return}
render()
}
function lookup(){let key=$('#lookup').value.toLowerCase().trim().normalize()
let matches=course.filter(t=>[t.title,t.lesson,t.topic,t.bn,...(t.words||[]).flat()].join(' ').normalize().toLowerCase().includes(key))
let extra=L.filter(l=>JSON.stringify(l).normalize().toLowerCase().includes(key))
$('#hits').innerHTML=matches.map(r=>'<small>Class '+(r.g===9?'9–10':r.g)+'</small>'+row(r)).join('')+list(extra)+(matches.length+extra.length?'':'কোনো ফল পাওয়া যায়নি।')}
main.addEventListener('input',ev=>{if(ev.target.id==='journal')$('#wc').textContent=ev.target.value.trim().split(/\s+/).filter(Boolean).length+' words '})
main.addEventListener('click',ev=>{
 let b=ev.target.closest('button');if(!b)return;let {act,v}=b.dataset,r=course.find(t=>t.id===v)
 if(act==='size'||act==='focus')document.body.classList.toggle(act==='size'?'large':'focus')
 if(act==='jump')document.getElementById(v)?.scrollIntoView()
 if(act==='voice')say(r.en)
 if(act==='motion'){state.still=!state.still;save();return studio()}
 if(act==='stop')window.speechSynthesis?.cancel()
 if(act==='revisit'){
 const due=allTerms.filter(t=>state.terms?.[wordKey(t.r,t.i)])
 if(!due.length)return studio()
 return start('শব্দ ঝালাই',shuffle(due).map(({r,i,w})=>[w[0],r.words.map(v=>v[2]),w[2],w[4]+' · '+w[2]]))
 }
 if(act==='readLine')say(b.closest('.pairLine').querySelector('[lang=en]').textContent)
 if(act==='maskBn'){
  const hidden=b.closest('.parallelBook').classList.toggle('hideBn')
  b.setAttribute('aria-pressed',String(hidden))
  b.textContent=hidden?'বাংলা দেখাই':'বাংলা আড়াল করি'
 }
 if(act==='repeat')say(allTerms.find(t=>wordKey(t.r,t.i)===v).w[4])
 if(act==='sound')say(allTerms.find(t=>wordKey(t.r,t.i)===v).w[0])
 if(act==='keep'||act==='pin'){let s=act==='keep'?'terms':'pins';state[s]??={};state[s][v]=!state[s][v];save();b.textContent=act==='keep'?(state[s][v]?'সরান':'রাখুন'):(state[s][v]?'বুকমার্ক সরান':'বুকমার্ক')}
 if(act==='sheet'||act==='keys')worksheet(r,act==='keys')
 if(act==='match'){
 const rows=[...main.querySelectorAll('.pair')]
 let score=0
 rows.forEach((el,i)=>{const ok=el.value===r.words[i][2];score+=+ok;el.setAttribute('aria-invalid',String(!ok))})
 b.nextElementSibling.textContent=' সঠিক '+score+' / '+rows.length+(score===rows.length?' · সবগুলো মিলেছে।':' · চিহ্নিত ঘরগুলো আবার দেখো।')
 }
 if(act==='finalLesson'){
 const q=lessonGroup(r).flatMap(t=>t.q.slice(0,t.guide?3:2).map(([stem,...rest])=>[t.title+' · '+stem,...rest]))
 start((r.lesson||r.topic)+' · '+r.u+' · মূল্যায়ন',shuffle(q))
 run.sourceId=lessonGroup(r)[0].id+'-final'
 }
 if(act==='wordLesson'){
 const group=lessonGroup(r)
 const q=group.flatMap(t=>t.words.map(([term,pron,meaning,pos,example])=>[
  term+' · '+example,t.words.map(w=>w[2]),meaning,term+' ('+pos+') · '+pron+' · '+meaning
 ]))
 if(!q.length)return
 start((r.lesson||r.topic)+' · '+r.u+' · শব্দ কুইজ',shuffle(q))
 run.sourceId=group[0].id+'-words'
 }
 if(act==='take'){start(r.title,r.q);run.sourceId=v}
 if(act==='note'){state.notes??={};state.notes[v]=$('#journal').value;try{localStorage.ewl=JSON.stringify(state);b.textContent='সংরক্ষিত ✓'}catch{b.textContent='সংরক্ষণ হয়নি'}}
})
$('.skip').onclick=e=>{e.preventDefault();main.focus();main.scrollIntoView()}
window.onhashchange=studio;studio()
