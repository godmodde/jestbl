import {chromium} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
const b=await chromium.launch();
try {
const p=await b.newPage();
await p.goto(new URL('index.html',import.meta.url).href);
for (const [family,weight,length,base] of [['nunito',900,9,[94,62,126]],['rubik',800,4,[72,53,112]],['commissioner',800,5,[102,55,92]],['knit',700,0,[75,47,105]]]) {
const data=await p.evaluate(async ({family,weight,length,base})=>{
 const file=length?'../fonts/'+family+'.ttf':'JollySweater-Bold.ttf';
 const face=new FontFace(family,'url('+file+')',{weight:length?'100 1000':'700'});
 document.fonts.add(await face.load());
 const c=document.createElement('canvas'),w=c.width=1920,h=c.height=372,g=c.getContext('2d',{willReadFrequently:true});
 const title=length?'Для взрослых':'Для_взрослых';
 g.font=weight+' 240px '+family;g.letterSpacing=length?'5px':'0px';
 const size=240*1660/g.measureText(title).width;g.font=weight+' '+size+'px '+family;
 const m=g.measureText(title);g.fillStyle='rgb('+base+')';g.fillText(title,(w-m.width)/2,(h+m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
 if(!length)return c.toDataURL();
 const mask=g.getImageData(0,0,w,h).data;
 g.filter='blur(12px)';g.drawImage(c,0,0);g.filter='none';
 g.globalCompositeOperation='copy';g.filter='blur(10px)';g.drawImage(c,0,0);g.filter='none';g.globalCompositeOperation='source-over';
 const z=g.getImageData(0,0,w,h).data;
 g.clearRect(0,0,w,h);
 let seed=431;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const clamp=v=>Math.max(0,Math.min(255,v|0));
 g.lineCap='round';
 for(let y=h-6;y>6;y--)for(let x=6;x<w-6;x++){
  const i=(y*w+x)*4+3;
  if(mask[i]<128)continue;
  const dx=(z[i+16]-z[i-16])/72,dy=(z[i+16*w]-z[i-16*w])/72;
  const edge=z[i]/255;
  const turn=Math.sin(x*.065+y*.053+Math.sin(y*.15))+Math.sin(x*.021-y*.085);
  const rib=family==='commissioner'?Math.sin(x*.83+y*.12)*.115:0;
  const tone=.61+edge*.49+(.12*dx+.235*dy)+.032*turn+rib+(rnd()-.5)*.51;
  const fuzz=length*(.38+.75*rnd()),a=turn*.42+rnd()*1.7-1;
  const lift=32*Math.max(0,dy)+12*rnd();
  g.strokeStyle='rgb('+base.map(k=>clamp(k*tone+lift)).join(',')+')';
  g.lineWidth=.85+1.3*rnd();
  g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.sin(a)*fuzz-dx*length*.25,y+Math.cos(a)*fuzz*.72-dy*length*.48);g.stroke();
 }
 return c.toDataURL()
},{family,weight,length,base});
await writeFile(new URL(family+'.png',import.meta.url),Buffer.from(data.split(',')[1],'base64'));
}
}finally{await b.close()}
