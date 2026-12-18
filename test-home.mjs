// Deterministic home and original-game integration test (Node, DOM substitute).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as api from './engine/select.mjs';
const read=p=>fs.readFileSync(p,'utf8');
const comments=JSON.parse(read('assets/nyarlock/comments.json')),bank=JSON.parse(read('questions/hybrid.classified.draft.json'));
const G='kanjiDetective.daily.v1',H='kanjiDetective.home.v1';
const store=new Map(),html=read(process.argv[2]||'index.html');
const offline=html.includes('<script data-home-assets>');
const js=html.split('<script>')[1].split('</script>')[0].replace("import('./engine/select.mjs')","globalThis.api");
const ui=offline?html.split('<script data-home-ui>')[1].split('</script>')[0]:read('home-ui.js');
class E{
 constructor(tag){this.tag=tag;this.children=[];this.style={};this.dataset={};this.attrs={};this.hidden=true;this.classList={toggle(){},add(){}};this.events={}}
 replaceChildren(){this.children=[]}
 append(...items){this.children.push(...items)}
 querySelectorAll(tag){return this.children.flatMap(c=>c.tag===tag?[c]:c.querySelectorAll(tag))}
 querySelector(){return new E('h1')}
 addEventListener(e,f){this.events[e]=f}
 setAttribute(k,v){this.attrs[k]=v}
 click(){if(!this.disabled)return this.onclick?.()}
}
let el,main,ctx,timers,frames,time=0,n=0,fetches=0;
function get(k){return JSON.parse(store.get(k)||'null')}
async function boot(){
 el=Object.fromEntries([...html.matchAll(/id="(\w+)"/g)].map(m=>[m[1],new E('div')]));
 main=new E('main');timers=new Map();frames=new Map();time=0;
 const w={};
 ctx=vm.createContext({api,window:w,console,structuredClone,location:{reload(){}},screen:{orientation:{}},
  document:{getElementById:id=>el[id],querySelector:()=>main,createElement:t=>new E(t),addEventListener(){},documentElement:{}},
  localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
  scrollTo(){},setInterval(){},setTimeout:(f,ms)=>{timers.set(++n,{f,ms});return n},clearTimeout:i=>timers.delete(i),
  requestAnimationFrame:f=>{frames.set(++n,f);return n},cancelAnimationFrame:i=>frames.delete(i),
  performance:{now:()=>time},matchMedia:()=>({matches:false}),
  fetch:async path=>{fetches++;return {ok:true,json:async()=>path.includes('comments')?comments:bank}}});
 if(offline)vm.runInContext(html.split('<script data-home-assets>')[1].split('</script>')[0],ctx);
 vm.runInContext(ui,ctx);await vm.runInContext(js,ctx);
 assert.equal(el.loading.hidden,true);assert.equal(el.kdHome.hidden,false);assert.equal(main.hidden,true);
}
function tick(ms){time=ms;const f=[...frames.values()];frames.clear();f.forEach(fn=>fn(time))}
const face=()=>el.kdHomeFaceImage.dataset.expression;
const cta=()=>el.kdHomeGo.attrs['aria-label'];
const speak=async()=>{await el.kdHomeFace.click();assert.equal(el.kdHomeBubble.hidden,false);return get(H).lastComment};
await boot();
assert.equal(cta(),'なぞを とく！');
assert(el.kdHomeArt.innerHTML.includes('かん字名たんてい'));
assert(el.kdHomeArt.innerHTML.includes('じけんファイル'));
assert(el.kdHomeArt.innerHTML.includes('かん字ずかん'));
assert.match(el.kdHomeCases.attrs['aria-label'],/0 \/ 45/);
assert.match(el.kdHomeDex.attrs['aria-label'],/0 \/ 80/);
el.kdHomeCases.click();assert.equal(el.kdHomePanel.hidden,false);assert.equal(el.kdHomePanelGrid.children.length,45);
el.kdHomePanelGrid.children[0].click();assert.match(el.kdHomePanelDetail.textContent,/まだ そうさしていない/);
el.kdHomePanelClose.click();assert.equal(el.kdHomePanel.hidden,true);
el.kdHomeDex.click();assert.equal(el.kdHomePanelGrid.children.length,80);el.kdHomePanelClose.click();
assert.equal((el.kdHomeArt.innerHTML.match(/そくてい中/g)||[]).length,5);
assert.match(el.kdHomeFaceImage.src,offline?/^data:image\/webp;base64,/:/\.webp$/);
const first=face();await boot();assert.notEqual(face(),first);
const seen=new Set();
for(let i=0;i<230;i++){
 const id=await speak();assert(id);assert(!seen.has(id),id);seen.add(id);
 assert.equal(el.kdHomeBubble.textContent,comments.find(x=>x.id===id).text);
 if(i===60){const f=face();await boot();assert.notEqual(face(),f)}
}
const last=get(H).lastComment;assert.notEqual(await speak(),last);
el.kdHome.events.click({target:{closest:()=>null}});assert.equal(el.kdHomeBubble.hidden,true);
await speak();const t=[...timers.values()].find(x=>x.ms===8000);assert(t);t.f();assert.equal(el.kdHomeBubble.hidden,true);
const before=get(G);el.kdHomeGo.click();assert.equal(el.kdHome.hidden,true);assert.equal(main.hidden,false);
assert.deepEqual(get(G),before);
function solve(){
 const a=get(G);
 for(const [from,to,k] of [...a.questions[a.qi].targets].reverse()){
  for(let j=from;j<to;j++)el.sentence.children[j].click();
  for(const ch of k)el.keys.querySelectorAll('button').find(b=>b.textContent===ch).click();
  el.convert.click();
 }
 el.answer.click();const id=[...timers].find(([,x])=>x.ms!==8000)[0];const {f}=timers.get(id);timers.delete(id);f();
}
solve();assert.equal(get(G).qi,1);const saved=get(G);await boot();assert.equal(cta(),'つづきから');el.kdHomeGo.click();assert.deepEqual(get(G),saved);
for(let i=1;i<5;i++)solve();
assert.equal(get(G).completed,1);assert.equal(el.dailyDone.hidden,false);el.kdHomeReturn.click();assert.equal(cta(),'きろくを みる');el.kdHomeGo.click();assert.equal(el.dailyDone.hidden,false);
const make=(n)=>Array.from({length:20},(_,i)=>i<n);
for(const lv of [12,8]){
 let d=get(G);Object.assign(d,{level:lv,completed:17,bestPower:500,ability:[make(20),make(12),make(8),make(16)]});store.set(G,JSON.stringify(d));
 let h=get(H);h.snapshot={finished:16,level:lv,values:[80,90,50,70],power:410,bestPower:410};store.set(H,JSON.stringify(h));
 await boot();tick(100);tick(2300);
 assert.match(el.kdHomeArt.innerHTML,/\+20<\/text>/);
 assert.equal(el.kdHomeArt.innerHTML.includes('-30</text>'),lv===12);
 assert(el.kdHomeArt.innerHTML.includes('じこベスト！'));
 tick(4100);assert(!el.kdHomeArt.innerHTML.includes('+20</text>'));assert(el.kdHomeArt.innerHTML.includes('60</text>'));
}
let d=get(G);Object.assign(d,{completed:45,practice:false});store.set(G,JSON.stringify(d));
await boot();assert.equal(cta(),'れんしゅうする');el.kdHomeCases.click();assert.equal(el.kdHomeFullRecord.hidden,false);
el.kdHomeFullRecord.click();assert.equal(el.dailyDone.hidden,false);el.kdHomeReturn.click();el.kdHomeGo.click();assert.equal(get(G).practice,true);assert.equal(main.hidden,false);
solve();await boot();assert.equal(cta(),'つづきから');el.kdHomeGo.click();assert.equal(get(G).practice,true);assert.equal(get(G).qi,1);
assert.equal(fetches===0,offline);
console.log('PASS:',offline?'offline':'online','230 non-repeating comments across reload, 8s dismissal, face changes, five real answers, resume, records, Lv10+ shrink, low-level snap, best score, practice, assets');
