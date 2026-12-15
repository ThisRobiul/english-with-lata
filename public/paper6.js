const paper=document.querySelector('#paper'),answer=document.querySelector('#answer')
function displayKey(show) {
  document.querySelector('#questions').hidden=show
  document.querySelector('#keys').hidden=!show
  paper.setAttribute('aria-pressed',String(!show))
  answer.setAttribute('aria-pressed',String(show))
}
paper.onclick=()=>displayKey(false)
answer.onclick=()=>displayKey(true)
document.querySelector('#print').onclick=()=>window.print()
