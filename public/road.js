'use strict'
let capture,blobUrl,stopped=false
function endLab(){
 stopped=true
 if(capture){
  if(capture.state==='recording')capture.stop()
  capture.stream.getTracks().forEach(track=>track.stop())
  capture=null
 }
 if(blobUrl){URL.revokeObjectURL(blobUrl);blobUrl=null}
}
window.addEventListener('pagehide',endLab)
function lab(){
 const items=applicable('Reading').flatMap(r=>r.words.map(w=>[w[0],w[4],r.title]))
 if(!items.length)return show('<h1>এই শ্রেণির শব্দ পাওয়া যায়নি।</h1>')
 show(gradeStrip('lab')+'<article class="lab"><div class="cap">Speaking Lab</div><h1>শুনে বলি</h1><label>শব্দ ও পাঠ<select id="line">'+items.map(([v,,t],i)=>'<option value="'+i+'">'+esc(v+' · '+t)+'</option>').join('')+'</select></label><p id="lineText" lang="en"></p><label>গতি<select id="rate"><option value="0.75">ধীরে</option><option value="1">স্বাভাবিক</option></select></label><div class="row"><button id="wordSpeak">শব্দ শুনি</button><button id="lineSpeak">বাক্য শুনি</button><button class="btn" id="record">আমার কণ্ঠ রেকর্ড করি</button></div><p role="status" id="message">সর্বোচ্চ ৩০ সেকেন্ড। রেকর্ড এই পাতাতেই থাকবে। সার্ভারে পাঠানো হবে না।</p><audio controls hidden id="mine"></audio><p>নিজের রেকর্ডের সঙ্গে বাক্যটি মিলিয়ে শোনো। কোন শব্দে জোর দিয়েছ? আবার বলো।</p></article>')
 stopped=false
 const a=$('#line'),audio=$('#mine'),rec=$('#record'),msg=$('#message')
 function discard(){
  audio.pause();audio.removeAttribute('src');audio.load();audio.hidden=true
  if(blobUrl)URL.revokeObjectURL(blobUrl)
  blobUrl=null
 }
 const change=()=>{discard();$('#lineText').textContent=items[a.value][1];audio.pause();audio.hidden=true}
 a.onchange=change;change()
 function listen(i){
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){msg.textContent='কণ্ঠসেবা নেই। বাক্যটি জোরে পড়ো।';return}
  const u=new SpeechSynthesisUtterance(items[a.value][i]);u.lang='en-GB';u.rate=Number($('#rate').value)
  u.onerror=()=>{msg.textContent='এই ডিভাইসে উচ্চারণ শোনা যাচ্ছে না। বাক্যটি পড়ে চেষ্টা করো।'}
  speechSynthesis.cancel();speechSynthesis.speak(u)
 }
 $('#wordSpeak').onclick=()=>listen(0);$('#lineSpeak').onclick=()=>listen(1)
 rec.onclick=async()=>{
  if(capture?.state==='recording'){rec.disabled=true;capture.stop();return}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){msg.textContent='এখানে রেকর্ডিং নেই। বাক্য শুনে নিজে বলো।';return}
  rec.disabled=true
  let stream
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true})
   if(!rec.isConnected||stopped){stream.getTracks().forEach(t=>t.stop());return}
   const m=capture=new MediaRecorder(stream),parts=[]
   m.ondataavailable=e=>parts.push(e.data)
   m.onstop=()=>{
    stream.getTracks().forEach(t=>t.stop())
    if(!rec.isConnected||stopped)return
    if(blobUrl)URL.revokeObjectURL(blobUrl)
    audio.src=blobUrl=URL.createObjectURL(new Blob(parts,{type:m.mimeType}));audio.hidden=false
    rec.disabled=false;a.disabled=false;rec.textContent='আবার রেকর্ড';msg.textContent='নিজের কণ্ঠ শুনে মিলিয়ে দেখো।'
   }
   discard();m.start();a.disabled=true;rec.textContent='থামাও';msg.textContent='রেকর্ড হচ্ছে…'
   setTimeout(()=>{if(m.state==='recording')m.stop()},30000)
  }catch{stream?.getTracks().forEach(t=>t.stop());msg.textContent='মাইক্রোফোন চালু হয়নি। অনুমতি ছাড়াও শুনে বলতে পারো।'}
  finally{rec.disabled=false}
 }
}
async function roadmap(paper){
 const g=state.g,key=bookID(g,paper===2?'Grammar':'Reading')
 show(gradeStrip('road')+'<h1>পাঠের পথ</h1><div class="row"><a href="#road/'+g+'/1">প্রথম পত্র</a><a href="#road/'+g+'/2">দ্বিতীয় পত্র</a><a href="#lab/'+g+'">Speaking Lab</a></div><p id="roadHint" role="status">অগ্রগতি দেখা হচ্ছে…</p><div id="todayPlan"></div><section id="steps"></section>')
 const area=$('#steps')
 let data
 try{data=await (await fetch('/classroom/progress?grade='+g,{cache:'no-store',signal:AbortSignal.timeout(4500)})).json()}catch{}
 if(!area.isConnected)return
 $('#roadHint').textContent=(data?.student?'অ্যাকাউন্টের অনুশীলন':data?'এই ব্রাউজারের অনুশীলন':'অ্যাকাউন্ট পাওয়া যায়নি। এই ব্রাউজারের অনুশীলন')+' · '+(paper===2?'দ্বিতীয়':'প্রথম')+' পত্র। শতকরা হার শুধু প্রস্তুত কুইজের।'
 const targets=[],reviews=[]
 let completed=0,count=0
 area.innerHTML=catalog[key].map(([title,page,kind],i)=>{
  if(kind==='Back matter')return ''
  const rows=course.filter(r=>r.b===key&&r.u===i+1),quizzes=rows.filter(r=>r.q.length)
  let cleared=0
  const contents=rows.map(r=>{
   const result=data?.student?Object.hasOwn(data.scores,r.title)&&data.scores[r.title]:state.done?.[r.id]
   let status=state.resume===r.id?'চলছে':'শুরু করো'
   if(result&&r.q.length&&result[1]===r.q.length){
    const ratio=result[0]/result[1]
    status=ratio===1?'আয়ত্তে':ratio>=.8?'সম্পন্ন':'আবার পড়ো'
    if(ratio>=.8)cleared++
   }
   if(r.q.length){
    count++
    if(result&&result[1]===r.q.length){
     if(result[0]/result[1]<.8)reviews.push({r,ratio:result[0]/result[1],score:result})
     else completed++
    }else targets.push(r)
   }
   return '<a class="line" href="'+link(r)+'">'+esc(r.title)+'<small>'+status+'</small></a>'
  }).join('')
  return '<details class="step" '+(rows.some(r=>r.id===state.resume)?'open':'')+'><summary>'+bn(i+1)+'　'+esc(title)+'<small>পৃষ্ঠা '+bn(page)+' · '+(!rows.length?'শুধু বইয়ের সূচি':quizzes.length?bn(Math.round(100*cleared/quizzes.length))+'% কুইজ সম্পন্ন':'লেখার অনুশীলন')+'</small></summary>'+contents+'<a href="'+bookLink({b:key},g,page)+'">মূল বই খুলুন →</a>'+'</details>'
 }).join('')
 const review=reviews.sort((a,b)=>a.ratio-b.ratio)[0]
 const next=(!data?.student&&targets.find(r=>r.id===state.resume))||targets[0]
 const pick=review?.r||next
 if(count){
  const art=new URL((state.still||matchMedia('(prefers-reduced-motion: reduce)').matches)?'still.svg':'wings.svg',document.querySelector('link[rel=manifest]').href)
  $('#todayPlan').innerHTML='<section class="plan5"><div><div class="cap">আজকের লক্ষ্য</div><h2>'+(!pick?'সব কুইজে অন্তত ৮০%':review?'আরেকবার চেষ্টা করো':'এখান থেকে শুরু করো')+'</h2>'+
  (review?'<p>শেষ স্কোর '+bn(review.score[0])+' / '+bn(review.score[1])+' · ৮০% পেতে ভুলগুলো দেখে নাও</p>':'')+
  (pick?'<a class="btn" href="'+link(pick)+'">'+esc(pick.title)+' →</a>':'')+
  (review&&next?'<p>পরের পাঠ · <a href="'+link(next)+'">'+esc(next.title)+'</a></p>':'')+
  '<label>প্রস্তুত কুইজে ৮০% বা বেশি · '+bn(completed)+' / '+bn(count)+'<progress max="'+count+'" value="'+completed+'"></progress></label></div><img alt="" src="'+esc(art.href)+'"></section>'
 }
}
if('serviceWorker' in navigator && location.protocol==='https:' && document.querySelector('link[rel="manifest"]')){
 const root=new URL('.',document.querySelector('link[rel="manifest"]').href)
 if(root.pathname==='/orbit-v18/')navigator.serviceWorker.register(new URL('learn-worker.js',root),{scope:root.href}).catch(()=>{})
}
