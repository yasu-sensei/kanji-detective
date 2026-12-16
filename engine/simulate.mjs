import {matchedCount} from './coverage.mjs';
import {selectDaily} from './select.mjs';
export const profiles=[['A',.95],['B',.8],['C',.65],['D',.4],['E',.75],['F',.75],['G',.8],['H',.7]];
export function simulate(bank,type='C',seed=1){
 let state=seed>>>0;const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const base=profiles.find(p=>p[0]===type)[1],history={},knowledge={},usedEver=new Set(),daily=[];
 const chars=[...new Set(bank.flatMap(p=>p.attributes.kanji))],weak=new Set(chars.filter(()=>random()<.2));
 let level=1,streak='',run=0,duplicates=0,repeats=0;
 const last={};
 for(let day=1;day<=45;day++){
 const selected=selectDaily(bank,{level,course:day,day,history}),seen=new Set(),outcomes={};let correct=0;
 for(const q of selected.questions){
 for(const id of q.materialIds){if(seen.has(id))duplicates++;seen.add(id);if(last[id]!==undefined&&day-last[id]<=30)repeats++;last[id]=day;usedEver.add(id);}
 let ok=true;
 for(const [a,b,word] of q.targets){
 let p=1;
 for(const k of word){const h=history[k]||{},gap=day-(h.lastDay??day);let v=knowledge[k]??base;v-=Math.min(.25,gap*(type==='H'?.025:.005));if(type==='G'&&weak.has(k))v-=.35;if(type==='E'&&q.okurigana.includes(a))v-=.35;if(type==='F'&&word.length>1)v-=.35;p*=Math.max(.05,Math.min(.99,v));}
 p*=Math.pow(.97,q.targets.length-1);const hit=random()<p;ok=ok&&hit;
 for(const k of word){(outcomes[k]??=[]).push(hit);knowledge[k]=Math.min(.98,(knowledge[k]??base)+.035);}
 }
 if(ok)correct++;
 }
 for(const [k,results] of Object.entries(outcomes)){const h=history[k]??={days:[],materialIds:[],stars:0};h.days.push(day);h.lastDay=day;if(results.some(x=>!x))h.lastWrongDay=day;h.stars=Math.max(0,Math.min(3,h.stars+(results.every(Boolean)?1:results.every(x=>!x)?-1:0)));for(const id of seen){const p=bank.find(x=>x.id===id);if(p.attributes.kanji.includes(k)&&!h.materialIds.includes(id))h.materialIds.push(id);if(p.attributes.kanji.includes(k))(h.materialLast??={})[id]=day;if(p.attributes.kanji.includes(k))(h.encounters??=[]).push({day,id});}}
 const rank=['D','C','C','B','A','S'][correct];if(rank===streak)run++;else{streak=rank;run=1;}level=Math.max(1,Math.min(20,level+(rank==='S'||rank==='A'&&run%2===0?1:rank==='D'||rank==='C'&&run%2===0?-1:0)));
 daily.push({day,level,correct,covered:chars.filter(k=>(history[k]?.days.length||0)>=Math.min(3,day<=20?1:day<=30?2:3)&&(history[k]?.materialIds.length||0)>=Math.min(3,day<=20?1:day<=30?2:3)).length});
 }
 return {type,level,duplicates,repeats,uniqueMaterials:usedEver.size,covered3:chars.filter(k=>matchedCount(history[k]?.encounters||[])>=3).length,shortages:chars.filter(k=>(history[k]?.materialIds.length||0)<3),daily};
}
