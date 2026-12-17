// DOM substitute for running the actual button handlers without a browser.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {matchedCount} from './engine/coverage.mjs';
import * as api from './engine/select.mjs';
const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
const bank=JSON.parse(fs.readFileSync('questions/hybrid.classified.draft.json'));
const js=html.split('<script>')[1].split('</script>')[0].replace("import('./engine/select.mjs')","globalThis.api");
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.style={};this.classList={toggle(){},add(){}}}
 replaceChildren(){this.children=[]}
 append(...items){this.children.push(...items)}
 querySelectorAll(tag){return this.children.flatMap(c=>c.tag===tag?[c]:c.querySelectorAll(tag))}
 click(){if(!this.disabled)this.onclick()}
}
let state,buttons,queue,main,context,reloads=0,blocked=false;
let clock=Date.UTC(2026,10,1,12);
class MockDate extends Date{constructor(){super(clock)}}
const tomorrow=()=>{clock+=86400000};
const pool=api.buildQuestionPool(bank);
const setFirst=async id=>{
 const a=read();a.questions[0]=pool.find(p=>p.id===id);state=JSON.stringify(a);await load();
};
async function load(){
 buttons=Object.fromEntries([...html.matchAll(/id="(\w+)"/g)].map(m=>[m[1],new Element('div')]));
 main=new Element('main');queue=[];
 context=vm.createContext({api,console,structuredClone,Date:MockDate,location:{reload(){reloads++}},
 document:{getElementById:id=>buttons[id],querySelector:()=>main,createElement:t=>new Element(t),addEventListener(){}},
 localStorage:{getItem:()=>state,setItem:(_,s)=>{if(blocked)throw Error("storage");state=s}},
 scrollTo(){},setInterval(){},setTimeout:f=>queue.push(f),
 fetch:async()=>({ok:true,json:async()=>bank})});
 await vm.runInContext(js,context);
 assert.equal(buttons.loading.hidden,true);
}
const read=()=>JSON.parse(state);
function submit(){
 buttons.answer.click();buttons.answer.click();assert.equal(queue.length,1);
 queue.shift()();
}
function solve(){
 const {questions,qi}=read();
 for(const [a,b,k] of [...questions[qi].targets].reverse()){
  for(let i=a;i<b;i++)buttons.sentence.children[i].click();
  for(const ch of k)buttons.keys.querySelectorAll('button').find(b=>b.textContent===ch).click();
  assert.equal(buttons.convert.disabled,false);
  buttons.convert.click();
 }
 submit();
 assert.equal(read().solved||read().qi===qi+1,true);
}
await load();
assert.equal(buttons.keys.querySelectorAll('button').length,80);
await setFirst("L02-030");
assert.equal(read().questions[0].source,"うさぎの みみが ゆれる。");
buttons.sentence.children[5].click();
buttons.answer.click();
assert.equal(queue.length,0);assert.equal(read().attempts,0);
buttons.sentence.children[6].click();
buttons.keys.querySelectorAll('button').find(b=>b.textContent==='耳').click();
await load();
submit();
assert.equal(read().qi,1);
assert.equal(read().firstResults[0],true);
assert.equal(read().extraCount,0);
state=undefined;await load();
for(let i=1;i<=6;i++){
 submit();assert.equal(read().hintStage,i);assert.equal(read().extraCount,i>=5?1:0);
 if(i>=4)assert.equal(vm.runInContext('hintInfo().candidates.size',context),[8,4,2][i-4]);
}
assert.equal(read().extraCount,1);
const saved=state;
await load();assert.deepEqual(read(),JSON.parse(saved));
for(let i=0;i<6;i++)solve();
assert.equal(read().completed,1);
assert.equal(read().history[0].rank,'A');
await load();assert.ok(main.hidden);
state=JSON.stringify({...read(),day:'2000-01-01',lastDone:'2000-01-01',level:20,completed:44});
await load();
for(let i=0;i<5;i++)solve();
assert.equal(read().completed,45);
assert.equal(buttons.practice.hidden,false);
buttons.practice.click();solve();await load();
for(let i=0;i<4;i++)solve();
assert.equal(read().practicePoints,5);assert.equal(read().completed,45);
await load();assert.ok(main.hidden);
console.log('Game state, hints, extra, reload, completion, practice passed');
assert.equal(buttons.rankResult.textContent,'＋5');
assert.equal(JSON.stringify(vm.runInContext('pool',context)),JSON.stringify(pool),'browser pool differs from source');
state=undefined;await load();
blocked=true;buttons.sentence.children[0].click();blocked=false;
assert.match(buttons.selectionNote.textContent,/ほぞん/);
state=undefined;await load();
await setFirst('H-297');
const key=k=>buttons.keys.querySelectorAll('button').find(b=>b.textContent===k).click();
function enter(a,b,k){
 for(let i=a;i<b;i++)buttons.sentence.children[i].click();
 key(k);buttons.convert.click();
}
enter(6,8,'校');enter(4,6,'学');
submit();assert.equal(read().pendingMastery[0].filter(t=>t.ok).length,2);
assert.equal(vm.runInContext('errors().length',context),1);
enter(0,2,'早');submit();assert.equal(read().qi,1);
tomorrow();buttons.answer.click();assert.equal(reloads,1);await load();
assert.equal(read().qi,0);assert.equal(read().completed,0);assert.deepEqual(read().firstResults,[]);
await setFirst('H-297');
buttons.sentence.children[0].click();buttons.sentence.children[4].click();key('木');buttons.answer.click();
assert.equal(queue.length,0);assert.equal(read().attempts,0);
buttons.cancel.click();enter(0,2,'犬');submit();
assert.equal(read().solved,false);assert.match(buttons.hintText.textContent,/えらび/);
buttons.reset.click();
for(let n=0;n<10;n++){
 for(let i=0;i<6;i++)submit();
 assert.equal(read().extraCount,Math.min(5,n+1));
 solve();
}
assert.equal(read().history[0].rank,'D');assert.equal(read().history[0].extraCount,5);
assert.equal(read().level,1);assert.equal(read().history[0].sources.length,5);
console.log('Pool parity, storage error, split compounds, date rollover, wrong selection and extra cap passed');
state=undefined;await load();
for(const [correct,level] of [[5,2],[5,3],[0,2],[4,2],[4,3],[3,3],[2,3],[1,2]]){
 for(let i=0;i<5;i++){if(i>=correct)submit();solve()}
 assert.equal(read().level,level);assert.equal(read().history.at(-1).correct,correct);
 const prev=read().completed;
 await load();assert.equal(read().completed,prev);assert.ok(main.hidden);
 tomorrow();await load();
}
console.log('S/A/B/C/D progression, completion lock passed');
// Drive the real grading / level-update handlers. Full-course cases inject
// target spans directly; the shorter UI tests above exercise individual taps.
if(process.argv.includes('--courses')){
 for(const [name,pattern] of Object.entries({steady:[3],high:[5],growing:[3,4,4,5],struggling:[0,1,1,2],variable:[5,5,4,4,0,1,2,3,4]})){
  state=undefined;await load();
  const path=[];
  for(let c=1;c<=45;c++){
   path.push(read().level);
   const n=pattern[(c-1)%pattern.length];
   for(let j=0;j<5;j++){
    if(j>=n)submit();
    vm.runInContext('edits=q().targets.slice()',context);submit();
   }
   const d=read();assert.equal(d.completed,c);
   if([10,20,30,45].includes(c)){
    const goal=c<=20?1:c<=30?2:3;
    const done=Object.values(d.tracking).filter(h=>matchedCount(h.encounters)>=goal).length;
    assert.ok(done>=(c===10?40:80),JSON.stringify({name,c,done}));
   }
   if(c<45){
    tomorrow();vm.runInContext('day=today();startSet();render()',context);
   }
  }
  console.log(name,Math.min(...path),Math.max(...path),read().level, state.length);
 }
}
if(process.argv.includes('--all')){
 state=undefined;await load();
 // Send every answer through the production submit handler. Reset each
 // fixture before the next case rather than waiting on animation time.
 const exercise=vm.runInContext(`(n,bad)=>{
  const item=pool[n];
  questions[0]=item;qi=0;attempts=hintStage=0;solved=busy=false;
  edits=item.targets.map(t=>t.slice());
  if(bad)edits[0][2]=edits[0][2]==="木"?"火":"木";
  $("answer").disabled=false;$("answer").click();
  return [solved,firstResults[0],attempts];
 }`,context);
 for(let i=0;i<pool.length;i++){
  for(const bad of [true,false]){
   assert.deepEqual([...exercise(i,bad)],[!bad,!bad,Number(bad)],pool[i].id);
   assert.equal(queue.length,1);queue.length=0;
  }
 }
 console.log('Graded',pool.length,'correct and',pool.length,'incorrect');
}
