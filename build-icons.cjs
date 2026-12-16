const sharp=require('sharp')
const icon=()=>sharp('public/lota-star.svg',{density:720})
for(const n of [192,512])icon().resize(n,n).png().toFile('public/app'+n+'.png')
icon().resize(390,390).flatten({background:'#05685f'}).extend({top:61,left:61,right:61,bottom:61,background:'#05685f'}).png().toFile('public/mask512.png')
