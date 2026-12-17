// DOM substitute for running the actual button handlers without a browser.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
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
let state,buttons,queue,main;
async function load(){
 buttons=Object.fromEntries([...html.matchAll(/id="(\w+)"/g)].map(m=>[m[1],new Element('div')]));
 main=new Element('main');queue=[];
 await vm.runInNewContext(js,{api,console,structuredClone,
 document:{getElementById:id=>buttons[id],querySelector:()=>main,createElement:t=>new Element(t),addEventListener(){}},
 localStorage:{getItem:()=>state,setItem:(_,s)=>state=s},
 scrollTo(){},setInterval(){},setTimeout:f=>queue.push(f),
 fetch:async()=>({ok:true,json:async()=>bank})});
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
for(let i=0;i<6;i++)submit();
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
