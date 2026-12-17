import fs from 'node:fs';
import assert from 'node:assert/strict';
import {playable} from './engine/play.mjs';
import {buildQuestionPool,selectDaily,recordDaily} from './engine/select.mjs';
import {matchedCount} from './engine/coverage.mjs';
import {structuralLevels} from './engine/difficulty.mjs';
const bank=JSON.parse(fs.readFileSync('questions/hybrid.classified.draft.json')),pool=buildQuestionPool(bank);
const html=fs.readFileSync('index.html','utf8');
const grade='一右雨円王音下火花貝学気九休玉金空月犬見五口校左三山子四糸字耳七車手十出女小上森人水正生青夕石赤千川先早草足村大男竹中虫町天田土二日入年白八百文木本名目立力林六';
const keys=JSON.parse(html.match(/const groups=(.+?);for/)[1]).map(x=>x[1]).join('');
assert.equal([...keys].sort().join(''),[...grade].sort().join(''));
assert.equal(bank.length,1000);
const normalized=q=>q.source.replace(/[\s。、！？]/g,'');
assert.equal(new Set(pool.map(normalized)).size,pool.length);
assert.equal(new Set(pool.map(q=>q.id)).size,pool.length);
const answers=new Set();
const counts=Array(20).fill(0);
for(const [i,original] of bank.entries()){
 const q=playable(original);
 assert.equal(q.id,i<150?'L0'+(i<100?1:2)+'-'+String(i%100+1).padStart(3,'0'):'H-'+(i+1));
 assert.equal(pool[i].id,q.id);
 assert.deepEqual(q.targets.map(([a,b,k])=>[q.source.slice(a,b),k]),q.attributes.readings.map(r=>[r.text,r.kanji]),q.id);
}
for(const q of pool){
 let end=0;
 assert.ok(q.targets.length&&normalized(q).length<=50&&q.source.split(/[。！？]/).filter(s=>s.trim()).length<=3,q.id);
 assert.ok(structuralLevels(q).includes(q.difficulty.level));
 counts[q.difficulty.level-1]++;
 assert.doesNotMatch(q.source,/[一-龥]|せきけん|にちようひ|おとがく/);
 for(const [a,b,k] of q.targets){
  assert.ok(a>=end&&b>a&&b<=q.source.length&&/^[ぁ-んー]+$/.test(q.source.slice(a,b)),q.id);
  assert.ok(k.length&&[...k].every(c=>grade.includes(c)),q.id);end=b;
 }
 assert.ok(q.okurigana.every(x=>q.targets.some(t=>x===t[0])),q.id);
 const answer=q.targets.reduceRight((s,[a,b,k])=>s.slice(0,a)+k+s.slice(b),q.source);
 const key=normalized({source:answer});
 assert.ok(!answers.has(key),q.id);answers.add(key);
 for(const pos of q.okurigana){
  const t=q.targets.find(t=>t[0]===pos);
  assert.match(q.source[t[1]],/^[ぁ-ん]$/,q.id);
 }
 assert.doesNotMatch(answer,/すいそう|あかちゃん|せなか|おかね|おんがく|てんき|こども|ふたり|ひとり|がくしゅう|こ右さてん|うせつ|はえ[たるて]|つみき|ひとつ|いつつ|みっつ|やすむ|みている|たてる|せんせい|がっこう|おおき|ちいさ|みあげ|みつけ|(?<!おも)しろい|あおい|あかい|ひとやすみ|はいって|さきに/);
}
console.log(pool.length,counts);
assert.ok(counts.every((c,i)=>c>=(i<13?50:100)));
for(const metric of [q=>q.difficulty.score,q=>q.difficulty.workload,q=>q.targets.reduce((n,t)=>n+t[2].length,0)]){
 let previous=0;
 for(let l=1;l<=20;l++){
  const a=pool.filter(q=>q.difficulty.level===l);
  const average=a.reduce((n,q)=>n+metric(q),0)/a.length;
  assert.ok(average>previous,'reversal at '+l);
  previous=average;
 }
}
for(let start=0;start<=22;start++){
 let history={},over=0;
 for(let course=1;course<=45;course++){
  const level=start===0?Math.min(course,20):start===21?Math.max(1,21-course):start===22?1+Math.abs((course%12)-6):start;
  const {questions,status}=selectDaily(bank,{level,course,history,pool});
  assert.equal(status,'ok');assert.equal(questions.length,5);
  const ids=questions.flatMap(q=>q.materialIds);
  assert.equal(ids.length,new Set(ids).size);
  for(const q of questions)if(q.coverageOverride){
   assert.equal(q.role,'coverage');assert.ok(q.difficulty.level<=Math.max(3,level));over++;
  }
  history=recordDaily(history,questions,course,(i)=>start===22||i===course%5);
  if([10,20,30,45].includes(course)){
   const goal=course<=20?1:course<=30?2:3;
   const missing=[...grade].filter(k=>matchedCount(history[k]?.encounters||[])<goal);
   assert.ok(missing.length<=(course===10?40:0),JSON.stringify({start,course,missing}));
  }
 }
 console.log('pattern',start,'adjustments',over);
}
