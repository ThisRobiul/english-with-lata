'use strict'
const timeNode=document.getElementById('time')
if(timeNode){
 const end=Date.now()+Number(timeNode.dataset.left)*1000
 const clock=setInterval(()=>{
  const left=Math.max(0,Math.ceil((end-Date.now())/1000))
  timeNode.textContent=left
  if(!left){clearInterval(clock);location.replace(location.href)}
 },200)
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.replace('/classroom/')})
document.getElementById('printInsights')?.addEventListener('click',()=>window.print())
