document.querySelector('#print')?.addEventListener('click',()=>print())
const statusBox=document.querySelector('#save')
if(statusBox){
 const form=statusBox.nextElementSibling
 let dirty=false,busy=false
 form.oninput=()=>{dirty=true;statusBox.textContent='খসড়া সংরক্ষণ বাকি'}
 setInterval(async()=>{
 if(busy||!dirty)return
 busy=true;dirty=false
 try{
 const body=new FormData(form);body.set('auto','1')
 const r=await fetch(form.action,{method:'POST',body})
 if(!r.ok)throw Error()
 const d=await r.json()
 statusBox.textContent=d.saved?'খসড়া সংরক্ষিত':'সময় শেষ। সর্বশেষ সংরক্ষিত উত্তর জমা হয়েছে।'
 }catch{dirty=true;statusBox.textContent='সংরক্ষণ হয়নি। সংযোগ পরীক্ষা করো।'}
 finally{busy=false}
 },7000)
}
for(const btn of document.querySelectorAll('[data-open]'))btn.onclick=()=>{let node=document.querySelectorAll('main>details')[Number(btn.dataset.open)];if(node){node.open=true;node.scrollIntoView()}}
document.querySelectorAll('input[type=password]').forEach(inp=>{
 const btn=document.createElement('button');btn.type='button';btn.textContent='দেখুন';btn.className='reveal'
 btn.onclick=()=>{inp.type=inp.type==='password'?'text':'password';btn.textContent=inp.type==='password'?'দেখুন':'লুকান'}
 inp.closest('label').after(btn)
})
const form=document.querySelector('#builder form')
if(form){
 const items=[...form.querySelectorAll('.choice')]
 function tally(){
 let total=0,count=0,available=0
 const grade=form.elements.batch.selectedOptions[0]?.dataset.grade, paper=form.elements.paper.value,topic=form.elements.topic.value.trim(),query=document.querySelector('#questionSearch').value.toLowerCase()
 for(let row of items){
 const check=row.querySelector('input')
 const match=grade===row.dataset.class&&paper===row.dataset.paper&&(!topic||topic===row.dataset.topic)
 if(!match)check.checked=false
 check.disabled=!match;row.hidden=!match||(!check.checked&&!row.textContent.toLowerCase().includes(query))
 if(match)available++
 if(check.checked){count++;total+=Number(row.dataset.marks)}
 }
 document.querySelector('#tally').textContent='মিলেছে '+available+'টি · বাছাই '+count+'টি · নম্বর '+total
 if(count)form.elements.total.value=String(total)
 }
 for(const row of items){
 for(const [name,dir] of [['উপরে',-1],['নিচে',1]]){
 let b=document.createElement('button');b.type='button';b.textContent=name
 b.onclick=e=>{e.preventDefault();let rows=[...form.querySelectorAll('.choice:not([hidden])')],target=rows[rows.indexOf(row)+dir];if(target){dir===1?target.after(row):target.before(row);b.focus()}}
 row.append(' ',b)
 }}
 form.addEventListener('input',tally);tally()
}
if(statusBox){
 const tick=()=>{let n=Math.max(0,Math.floor(Number(statusBox.dataset.end)-Date.now()/1000));document.querySelector('#remaining').textContent='আনুমানিক বাকি '+Math.floor(n/60)+' মিনিট '+(n%60)+' সেকেন্ড'}
 tick();setInterval(tick,1000)
}

