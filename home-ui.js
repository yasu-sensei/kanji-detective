/* Home display only. The game supplies its own calculated, read-only snapshot. */
(()=>{
"use strict";
const $=id=>document.getElementById(id),root=$("kdHome"),art=$("kdHomeArt");
if(!root||!art)return;
const storeKey="kanjiDetective.home.v1";
const names=["01-normal","02-smile","03-smug","04-thinking","05-idea","06-serious","07-sleepy","08-surprised","09-wink","10-delighted"];
const labels=["はっけん力","へんしん力","ことば力","おくりがな力"];
const dirs=[[0,-1],[1,0],[0,1],[-1,0]],cx=768,cy=315,r=120;
const ink="#192d3a",accent="#b33d26",teal="#007974",bg="#faf4e6";
let local={};try{local=JSON.parse(localStorage.getItem(storeKey)||"{}")||{}}catch{}
function persist(){try{localStorage.setItem(storeKey,JSON.stringify(local))}catch{}}
const assets=window.KanjiDetectiveHomeAssets||{};
let comments=null,loadingComments=null,bubbleTimer=0,bubbleTicket=0,frame=0,serial=0,state=null,open=false;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const box=(x,y,w,h,rx,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const text=(x,y,v,size,color=ink,anchor="middle",cls="")=>`<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="${anchor}" class="${cls}">${esc(v)}</text>`;
const path=(d,stroke,width=2,opacity=1,fill="none",dash="")=>`<path d="${d}" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}" stroke-linecap="round" stroke-linejoin="round" fill="${fill}" ${dash?'stroke-dasharray="'+dash+'"':""}/>`;
const dot=(x,y,r,fill,stroke="none")=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
const point=(i,v)=>[cx+dirs[i][0]*r*v/100,cy+dirs[i][1]*r*v/100];
const diamond=values=>"M"+values.map((v,i)=>point(i,v).join(",")).join("L")+"Z";
function trace(values,stroke,width,opacity,dash="",fill=false){
 if(values.every(v=>v!==null))return (fill?path(diamond(values),stroke,1,.21,stroke):"")+path(diamond(values),stroke,width,opacity,"none",dash);
 let out="";for(let i=0;i<4;i++){const j=(i+1)%4;if(values[i]!==null&&values[j]!==null)out+=path("M"+point(i,values[i]).join(",")+"L"+point(j,values[j]).join(","),stroke,width,opacity,"none",dash)}
 return out;
}
function draw(s,values,power,prev=null,deltas=[],phase=0,best=false,levelUp=false){
 let a=box(0,0,1120,700,0,bg)+box(0,0,1120,10,0,ink);
 a+=dot(70,59,13,"none",accent)+path("M80 69l12 12",accent,6)+text(108,73,"漢字名探偵",32,ink,"start");
 a+=box(692,37,116,42,21,levelUp?"#b17a18":accent)+text(750,68,"Lv. "+s.level,26,"white")+text(826,67,s.title,27,ink,"start");
 a+=path("M1042 44h-10v10M1055 44h10v10M1042 71h-10V61M1055 71h10V61",ink,3);
 a+=box(48,101,1024,3,0,ink)+box(48,101,80,3,0,accent);
 a+=box(48,130,422,376,18,"#f0e5ce")+dot(259,260,112,"#e6d3ad");
 for(let x of [71,447])for(let y of [153,483])a+=path("M"+x+" "+(y+(y===153?19:-19))+"V"+y+"h"+(x===71?19:-19),"#a38e68",2);
 a+=text(259,411,"たんてい力",25)+text(259,488,power.toLocaleString(),power>9999?54:67,best?"#98620a":accent,"middle","kdNum");
 if(best)a+=text(259,443,"じこベスト！",19,"#98620a");
 if(levelUp)a+=text(750,94,"レベルアップ！",14,"#98620a");
 if(!best&&s.provisional)a+=text(259,439,"そくてい中",16,"#766c5a");
 for(let k=1;k<=5;k++)a+=path(diamond(Array(4).fill(k*20)),ink,k===5?2.5:1.5,k===5?.5:.21,"none",k===5?"":"4 4");
 a+=path("M768 195v240M648 315h240",ink,1.5,.32);
 if(prev)a+=trace(prev,"#887459",2,.75,"7 5");
 a+=trace(values,teal,4,1,"",true);
 dirs.forEach(([u,v],i)=>{
  const x=cx+u*(r+72),y=cy+v*(r+45),num=values[i],delta=deltas[i]||0;
  if(num!==null){const [px,py]=point(i,num);a+=dot(px,py,7,teal,"white")}
  a+=text(x,y-6,labels[i],21);
  a+=text(x,y+29,num===null?"そくてい中":Math.round(num),num===null?18:34,teal,"middle","kdNum");
  if(delta&&phase>=.48)a+=text(x,y+49,(delta>0?"+":"")+delta,18,delta>0?"#21793e":"#b33d26");
 });
 a+=box(48,531,1024,2,0,ink);
 a+=text(116,593,"コース",26)+text(225,596,s.course,43,accent,"middle","kdNum")+text(292,594,"/ 45",26);
 a+=text(116,647,"そうさ",26);
 for(let i=0;i<5;i++){let x=205+i*33,done=i<s.solvedCount,current=i===s.solvedCount&&s.mode==="play";
  a+=dot(x,638,10,done?teal:"none",done?teal:current?accent:"#968e80");
  if(done)a+=path("M"+(x-6)+" 638l4 4 8 -9",bg,2.5);else if(current)a+=dot(x,638,5,accent);
 }
 a+=text(408,647,s.progressLabel,26);
 a+=box(500,567,572,102,19,"#862a1b")+box(500,560,572,102,19,"#be3921");
 a+=text(770,625,s.cta,42,"#fffdf6")+path("M1005 597l14 14 -14 14","#fffdf6",6);
 art.innerHTML=a;
}
function stop(){serial++;cancelAnimationFrame(frame);frame=0}
function animate(s,old){
 stop();
 const valid=old&&Array.isArray(old.values)&&old.values.length===4&&Number.isFinite(old.power)&&Number.isFinite(old.finished)&&old.finished<s.finished;
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 if(!valid||reduced){draw(s,s.values,s.power);return}
 const canDrop=Math.max(old.level||1,s.level)>=10;
 const deltas=s.values.map((v,i)=>v===null||old.values[i]===null?0:(v<old.values[i]&&!canDrop?0:v-old.values[i]));
 const start=s.values.map((v,i)=>v===null||old.values[i]===null||(!canDrop&&v<old.values[i])?v:old.values[i]);
 const oldRadar=old.values.map((v,i)=>deltas[i]===0?s.values[i]:v);
 const startPower=s.power<old.power&&!canDrop?s.power:old.power;
 const best=s.bestPower>old.bestPower,levelUp=s.level>old.level;
 const changed=deltas.some(Boolean)||startPower!==s.power||best||levelUp;
 if(!changed){draw(s,s.values,s.power);return}
 const id=serial,begin=performance.now(),ease=x=>1-Math.pow(1-Math.max(0,Math.min(1,x)),3);
 function tick(now){
  if(!open||id!==serial)return;
  const elapsed=now-begin;
  if(elapsed>=4000){draw(s,s.values,s.power);return}
  const f=ease((elapsed-450)/1350),p=ease((elapsed-1300)/900);
  const values=s.values.map((v,i)=>v===null?null:start[i]+(v-start[i])*f);
  draw(s,values,Math.round(startPower+(s.power-startPower)*p),deltas.some(Boolean)?oldRadar:null,deltas,elapsed/4000,best&&elapsed>=1800,levelUp&&elapsed>=1800);
  frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
}
function dismiss(){bubbleTicket++;clearTimeout(bubbleTimer);$("kdHomeBubble").hidden=true;$("kdHomeFace").setAttribute("aria-expanded","false")}
function getComments(){
 if(comments)return Promise.resolve(comments);
 if(!loadingComments)loadingComments=(assets.comments?Promise.resolve(assets.comments):fetch("./assets/nyarlock/comments.json").then(r=>{if(!r.ok)throw Error(r.status);return r.json()})).then(rows=>{
  if(!Array.isArray(rows)||rows.length!==230||new Set(rows.map(x=>x.id)).size!==230||rows.some(x=>typeof x.text!=="string"||!x.text.trim()))throw Error("invalid comment deck");
  return comments=rows;
 }).catch(()=>null).finally(()=>loadingComments=null);
 return loadingComments;
}
function nextComment(rows){
 const ids=new Set(rows.map(x=>x.id));
 let deck=Array.isArray(local.deck)?[...new Set(local.deck.filter(x=>ids.has(x)))]:[];
 if(!deck.length){deck=rows.map(x=>x.id);for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}if(deck[0]===local.lastComment)[deck[0],deck[1]]=[deck[1],deck[0]]}
 const id=deck.shift();local.deck=deck;local.lastComment=id;persist();return rows.find(x=>x.id===id).text;
}
async function speak(){
 const ticket=++bubbleTicket,rows=await getComments();
 if(ticket!==bubbleTicket||!open)return;
 const bubble=$("kdHomeBubble");
 bubble.textContent=rows?nextComment(rows):"ふむ。もういちど おしてみてくれ。";
 bubble.hidden=false;$("kdHomeFace").setAttribute("aria-expanded","true");
 clearTimeout(bubbleTimer);bubbleTimer=setTimeout(dismiss,8000);
}
function face(){
 const candidates=names.filter(x=>x!==local.lastFace),name=candidates[Math.floor(Math.random()*candidates.length)];
 local.lastFace=name;persist();const image=$("kdHomeFaceImage");
 image.src=assets.faces?.[name]||"./assets/nyarlock/home/"+name+".webp";
 image.dataset.expression=name;
}
async function wide(){
 try{if(!document.fullscreenElement&&document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()}catch{}
 try{await screen.orientation?.lock?.("landscape")}catch{}
}
$("kdHomeWide").onclick=wide;$("kdHomeTurnButton").onclick=wide;
$("kdHomeFace").onclick=speak;
root.addEventListener("click",e=>{if(!e.target.closest("#kdHomeFace,#kdHomeBubble"))dismiss()});
document.addEventListener("keydown",e=>{if(open&&e.key==="Escape")dismiss()});
document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement){try{screen.orientation?.unlock?.()}catch{}}});
window.KanjiDetectiveHome={
 show(s,go,record){
  state=s;open=true;root.hidden=false;dismiss();face();
  $("kdHomeGo").setAttribute("aria-label",s.cta);
  $("kdHomeGo").onclick=()=>{if(!open)return;go()};
  $("kdHomeRecord").hidden=!record;$("kdHomeRecord").onclick=record||null;
  art.setAttribute("aria-label",`レベル ${s.level}、${s.title}、たんてい力 ${s.power}、${labels.map((x,i)=>x+" "+(s.values[i]??"そくてい中")).join("、")}、コース ${s.course}、そうさ ${s.progressLabel}`);
  animate(s,local.snapshot);
  local.snapshot={finished:s.finished,level:s.level,values:s.values,power:s.power,bestPower:s.bestPower};persist();getComments();
 },
 hide(){open=false;stop();dismiss();root.hidden=true;state=null}
};
})();
