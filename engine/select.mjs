import {combine} from './combine.mjs';
import {rateDifficulty} from './difficulty.mjs';
import {matchedCount} from './coverage.mjs';
import {expand,pairs} from './scenes.mjs';
import {playable} from './play.mjs';
export function buildQuestionPool(bank,overrides=[]){
 const base=bank.map(playable),out=[],seen=new Set();
 function add(parts){
  if(parts.some(p=>p.attributes.reviewStatus==='flagged'))return;
  const ids=parts.map(p=>p.id);
  let q;
  try{q=combine(parts.map(p=>({...p,attributes:{...p.attributes,approvedCombinationIds:ids}})))}
  catch(e){if(['duplicate kanji','length'].includes(e.message)&&parts.length>1)return;throw e}
  const difficulty=rateDifficulty(q,parts),key=q.source.replace(/[\s、。！？]/g,'');
  if(!difficulty.level||seen.has(key))return;
  seen.add(key);
  out.push({...q,difficulty,origins:Object.fromEntries(parts.flatMap(p=>p.targets.flatMap(t=>[...t[2]].map(k=>[k,p.id]))))});
 }
 for(const p of base)add([p]);
 pairs(base,add);expand(base,add);
 return out;
}

// Track the exact source of each character, including multi-part questions.
export function recordDaily(history,questions,day,wrong=()=>false){
 const next=structuredClone(history);
 questions.forEach((q,i)=>{
  for(const k of q.kanji){
   const h=next[k]??={encounters:[],materialLast:{}};
   const id=q.origins[k];
   h.encounters.push({day,id});
   h.materialLast[id]=day;
   if(wrong(i,k))h.lastWrongDay=day;
  }
 });
 return next;
}
export function selectDaily(bank,{level=1,course=1,day=course,history={},pool=buildQuestionPool(bank),practice=false}={}){
 const used=new Set(),today=new Set(),questions=[],stats={},last={};
 const chars=[...new Set(pool.flatMap(q=>q.kanji))];
 const goal=course<=20?1:course<=30?2:3;
 for(const k of chars){
  const h=history[k]||{},records=h.encounters||[];
  stats[k]={count:matchedCount(records),ids:new Set(records.map(r=>r.id)),due:[1,3,7].includes(day-h.lastWrongDay),stars:h.stars||0,options:new Set()};
  for(const [id,d] of Object.entries(h.materialLast||{}))last[id]=Math.max(last[id]??-100,d);
 }
 for(const q of pool)if(q.difficulty.level<=Math.max(3,level+1)&&q.difficulty.level>=level-3)
  for(const k of q.kanji)if(!stats[k].ids.has(q.origins[k]))stats[k].options.add(q.origins[k]);
 const roles=['warmup','ability','coverage','review','challenge'];
 const clamp=l=>Math.max(1,Math.min(20,l));
 const ranges=[[-3,-1],[-1,0],[-2,0],[-20,-1],[0,1]];
 for(let slot=0;slot<5;slot++){
  const targetLevel=clamp(level+[-1,0,0,-1,1][slot]);
  const [lo,hi]=ranges[slot].map(x=>clamp(level+x));
  let best=-Infinity,pick;
  for(let j=0;j<pool.length;j++){
   const q=pool[j],l=q.difficulty.level,out=l<lo||l>hi;
   if(out&&(slot!==2||l>Math.max(course<6?level:3,level)||practice))continue;
   if(q.materialIds.some(id=>used.has(id)))continue;
   let score=-Math.abs(l-targetLevel)*6,needed=false;
   if(!out){const compound=x=>x.targets.some(t=>t[2].length>1),okuri=x=>(x.okurigana||[]).length>0;if(slot>=1&&!questions.some(compound)&&compound(q))score+=slot>=3?180:95;if(slot>=1&&!questions.some(okuri)&&okuri(q))score+=slot>=3?180:95;}
   for(const k of q.kanji){
    const h=stats[k],fresh=!h.ids.has(q.origins[k]);
    if(today.has(k)){score-=120;continue}
    if(!practice&&fresh&&h.count<3){
     const urgent=h.count<goal;
     needed||=urgent||h.options.size<=1;
     score+=(urgent?80:25)+(slot===2?110:35)/(1+h.options.size)+10*(3-h.count);
    }
    score+=(h.due?(slot===3?200:5):0)+(3-h.stars)*(practice||slot===3?12:1)+(fresh?2:-3);
   }
   if(level<=2){
    const extraLetters=q.targets.reduce((n,t)=>n+t[2].length-1,0);
    if(slot!==2&&slot!==4)score-=extraLetters*125;
    else score-=extraLetters*65;
    if(course<6)score-=extraLetters*60+q.difficulty.factors.reading*2;
   }
   if(out){if(!needed)continue;score-=34}
   const age=Math.min(...q.materialIds.map(id=>day-(last[id]??-100)));
   if(age<=30)score-=age<8?150:38;
   score+=((j*997+day*421)%1009)/1009;
   if(score>best){best=score;pick=q}
  }
  if(!pick)return {status:'insufficient_level_materials',missingRole:roles[slot],questions:[]};
  pick.materialIds.forEach(id=>used.add(id));pick.kanji.forEach(k=>today.add(k));
  const l=pick.difficulty.level;
  questions.push({...pick,role:roles[slot],allowedLevels:[lo,hi],targetLevel,coverageOverride:l<lo||l>hi});
 }
 return {status:'ok',questions,materialIds:[...used],kanji:[...today],coverageGuarantee:false};
}
