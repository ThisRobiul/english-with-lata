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
