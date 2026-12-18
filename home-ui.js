/* Home display only. The game supplies its own calculated, read-only snapshot. */
(()=>{
"use strict";
const $=id=>document.getElementById(id),root=$("kdHome"),art=$("kdHomeArt");
if(!root||!art)return;
const storeKey="kanjiDetective.home.v1";
const names=["01-normal","02-smile","03-smug","04-thinking","05-idea","06-serious","07-sleepy","08-surprised","09-wink","10-delighted"];
const labels=["はっけん力","へんしん力","ことば力","おくりがな力"];
const dirs=[[0,-1],[1,0],[0,1],[-1,0]],cx=90,cy=160,r=44;
const ink="#40382d",accent="#884737",teal="#967746",bg="#faf7ed";
let local={};try{local=JSON.parse(localStorage.getItem(storeKey)||"{}")||{}}catch{}
function persist(){try{localStorage.setItem(storeKey,JSON.stringify(local))}catch{}}
const assets=window.KanjiDetectiveHomeAssets||{};
let comments=null,loadingComments=null,bubbleTimer=0,bubbleTicket=0,frame=0,serial=0,state=null,open=false,recordAction=null;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const box=(x,y,w,h,rx,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const text=(x,y,v,size,color=ink,anchor="middle",cls="")=>`<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="${anchor}" class="${cls}">${esc(v)}</text>`;
const path=(d,stroke,width=2,opacity=1,fill="none",dash="")=>`<path d="${d}" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}" stroke-linecap="round" stroke-linejoin="round" fill="${fill}" ${dash?'stroke-dasharray="'+dash+'"':""}/>`;
const dot=(x,y,r,fill,stroke="none")=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
const point=(i,v)=>[cx+dirs[i][0]*r*v/100,cy+dirs[i][1]*r*v/100];
const diamond=values=>"M"+values.map((v,i)=>point(i,v).join(",")).join("L")+"Z";
function trace(values,stroke,width,opacity,dash="",fill=false){
 if(values.every(v=>v!==null))return (fill?path(diamond(values),"none",0,.25,"#a78d5b"):"")+path(diamond(values),stroke,width,opacity,"none",dash);
 let out="";for(let i=0;i<4;i++){const j=(i+1)%4;if(values[i]!==null&&values[j]!==null)out+=path("M"+point(i,values[i]).join(",")+"L"+point(j,values[j]).join(","),stroke,width,opacity,"none",dash)}
 return out;
}
function draw(s,values,power,prev=null,deltas=[],phase=0,best=false,levelUp=false){
 // Exact geometry and palette of the supplied download(1).svg; only dynamic values,
 // the animated plot, actual cat image and the fullscreen control are substituted.
 let a=box(0,0,360,236,0,bg)+box(0,0,360,26,3,"#8b765c");
 a+=text(180,18,"かん字名たんてい",13,"#fffaf0","middle","kdBold");
 a+=path("M342 8h-4v4M347 8h4v4M342 18h-4v-4M347 18h4v-4","#fffaf0",1.2);
 a+=path("M180 33V229","#c7bba7",1);
 a+=box(10,36,49,49,5,"#e5ddca");
 const displayTitles={"見習い探偵":"見ならい たんてい","新人探偵":"しん人 たんてい","駆け出し探偵":"かけ出し たんてい","一人前探偵":"一人まえ たんてい","実力派探偵":"じつ力は たんてい","ベテラン探偵":"ベテラン たんてい","エリート探偵":"エリート たんてい","天才探偵":"天さい たんてい","名探偵":"名たんてい","伝説の名探偵":"でんせつの名たんてい"};
 a+=text(67,45,displayTitles[s.title]||s.title,9,ink,"start");
 a+=text(67,66,"Lv."+s.level,22,levelUp?"#98620a":ink,"start","kdBold");
 a+=text(67,83,"たんてい力",9,ink,"start")+text(164,83,power.toLocaleString(),power>9999?12:16,best?"#98620a":ink,"end","kdBold");
 if(best)a+=text(164,70,"じこベスト！",6.7,"#98620a","end","kdBold");
 else if(s.provisional)a+=text(164,91,"そくてい中",6,"#766c5a","end");
 if(levelUp)a+=text(164,59,"レベルアップ！",6.7,"#98620a","end","kdBold");
 a+=path("M10 94H170","#c7bba7",1);
 for(let k=1;k<=4;k++)a+=path(diamond(Array(4).fill(k*25)),"#c4baa6",.7);
 a+=path("M90 116V204M46 160H134","#c4baa6",1);
 if(prev)a+=trace(prev,"#887459",.8,.75,"2 2");
 a+=trace(values,teal,2,1,"",true);
 const coords=[[90,105,114],[153,156,167],[90,215,226],[27,156,167]];
 dirs.forEach(([u,v],i)=>{
  const [x,labelY,valueY]=coords[i],num=values[i],delta=deltas[i]||0,showDelta=delta&&phase>=.48;
  if(num!==null&&prev){const [px,py]=point(i,num);a+=`<circle cx="${px}" cy="${py}" r="1.5" fill="${teal}" stroke="#fffaf0" stroke-width=".5"/>`}
  a+=text(x,labelY,labels[i],8,ink,"middle","kdBold");
  a+=text(x-(showDelta?4:0),valueY,num===null?"そくてい中":Math.round(num),num===null?6.3:8,ink,"middle","kdBold");
  if(showDelta)a+=text(x+8,valueY,(delta>0?"+":"")+delta,6.7,delta>0?"#21793e":"#b33d26","middle","kdBold");
 });
 a+=text(270,48,s.mode==="practice"?"れんしゅう":"きょうの じけん",10,"#655e50");
 a+=text(270,73,"No."+s.course,23,ink,"middle","kdBold");
 a+=box(191,89,158,55,5,accent);
 a+=`<circle cx="211" cy="113" r="7" stroke="white" stroke-width="2" fill="none"/>`+path("M216 118L222 124","white",2);
 a+=text(283,122,s.cta,s.cta.length>8?12.5:15,"white","middle","kdBold");
 a+=`<rect x="191" y="155" width="77" height="70" rx="5" fill="#eee7d6" stroke="#c7bba7"/><rect x="272" y="155" width="77" height="70" rx="5" fill="#eee7d6" stroke="#c7bba7"/>`;
 a+=path("M216 167H226L230 171H242V186H216Z M295 167Q305 164 310 170Q315 164 325 167V186Q315 183 310 189Q305 183 295 186Z M310 170V189","#927e60",1.5);
 a+=text(229,201,"じけんファイル",9,ink,"middle","kdBold")+text(229,215,s.completed+" / 45",13,ink,"middle","kdBold");
 a+=text(310,201,"かん字ずかん",9,ink,"middle","kdBold")+text(310,215,s.mastered+" / 80",13,ink,"middle","kdBold");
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
function closePanel(){
 const panel=$("kdHomePanel");
 if(panel.hidden)return;
 panel.hidden=true;
 const trigger=panel.dataset.trigger;
 if(trigger)$(trigger).focus?.();
}
function node(tag,value,cls=""){
 const e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;return e;
}
function showPanel(kind){
 if(!state||!open)return;
 dismiss();
 const panel=$("kdHomePanel"),grid=$("kdHomePanelGrid"),detail=$("kdHomePanelDetail"),title=$("kdHomePanelTitle");
 grid.replaceChildren();detail.textContent="";$("kdHomeFullRecord").hidden=!(kind==="cases"&&recordAction);$("kdHomeFullRecord").onclick=recordAction||null;
 if(kind==="cases"){
  title.textContent="じけんファイル";panel.dataset.trigger="kdHomeCases";
  grid.className="kdCaseGrid";
  for(let i=1;i<=45;i++){
   const result=state.cases.find(x=>x.course===i),complete=i<=state.completed;
   const b=node("button","No."+i,complete?"kdDone":"kdPending");
   b.type="button";b.append(node("small",result?.rank?"ランク "+result.rank:complete?"クリア":"－"));
   b.onclick=()=>{detail.textContent=result?"No."+i+"　"+(result.date||"")+"　ランク "+result.rank+"　"+result.correct+" / 5 もん せいかい":complete?"No."+i+"　クリア！":"No."+i+"　まだ そうさしていないよ。"};grid.append(b);
  }
  detail.textContent=state.completed+" / 45 じけん クリア";
 }else{
  title.textContent="かん字ずかん";panel.dataset.trigger="kdHomeDex";
  grid.className="kdDexGrid";
  for(const entry of state.kanji){
   const b=node("button",entry.k,entry.stars===3?"kdDone":"kdPending");b.type="button";
   b.append(node("small","★".repeat(entry.stars)+"☆".repeat(3-entry.stars)));
   b.onclick=()=>{detail.textContent=entry.total?entry.k+"　"+entry.stars+" / 3 ★　"+entry.total+"回 出題　"+Math.round(100*entry.correct/entry.total)+"% せいかい":entry.k+"　まだ であっていないよ。"};grid.append(b);
  }
  detail.textContent=state.mastered+" / 80　★3つで マスター！";
 }
 panel.hidden=false;$("kdHomePanelClose").focus?.();
}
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
$("kdHomeFace").onclick=speak;$("kdHomeCases").onclick=()=>showPanel("cases");$("kdHomeDex").onclick=()=>showPanel("dex");$("kdHomePanelClose").onclick=closePanel;
root.addEventListener("click",e=>{if(!e.target.closest("#kdHomeFace,#kdHomeBubble"))dismiss()});
document.addEventListener("keydown",e=>{if(open&&e.key==="Escape"){if(!$("kdHomePanel").hidden)closePanel();else dismiss()}});
document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement){try{screen.orientation?.unlock?.()}catch{}}});
window.KanjiDetectiveHome={
 show(s,go,record){
  state=s;recordAction=record;open=true;root.hidden=false;$("kdHomePanel").hidden=true;dismiss();face();
  $("kdHomeGo").setAttribute("aria-label",s.cta);
  $("kdHomeGo").onclick=()=>{if(!open)return;go()};
  $("kdHomeCases").setAttribute("aria-label","じけんファイル "+s.completed+" / 45");$("kdHomeDex").setAttribute("aria-label","かん字ずかん "+s.mastered+" / 80");
  art.setAttribute("aria-label",`レベル ${s.level}、${s.title}、たんてい力 ${s.power}、${labels.map((x,i)=>x+" "+(s.values[i]??"そくてい中")).join("、")}、コース ${s.course}、そうさ ${s.progressLabel}`);
  animate(s,local.snapshot);
  local.snapshot={finished:s.finished,level:s.level,values:s.values,power:s.power,bestPower:s.bestPower};persist();getComments();
 },
 hide(){open=false;stop();dismiss();$("kdHomePanel").hidden=true;root.hidden=true;state=null}
};
})();
