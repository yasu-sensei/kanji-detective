import {combine} from './combine.mjs';
import {rateDifficulty} from './difficulty.mjs';
import {auditCoverage,matchedCount} from './coverage.mjs';
export function selectDaily(bank,{level=1,course=1,day=1,history={}}={}){
 const pool=bank.filter(p=>p.attributes?.reviewStatus!=="flagged");
 const used=new Set(),today=new Set(),result=[];
 const stats=k=>history[k]||{};
 const count=k=>matchedCount(stats(k).encounters||[]);
 const audit=auditCoverage(bank,history,course);
 const distinct=all=>all.filter(k=>count(k)>0).length;
 const all=[...new Set(bank.flatMap(p=>p.attributes.kanji))];
 const goal=course<=20?1:course<=30?2:3, deadline=course<=20?20:course<=30?30:45;
 const last={};for(const h of Object.values(history))for(const [id,d] of Object.entries(h.materialLast||{}))last[id]=Math.max(last[id]??-100,d);
 const fresh=(p,k)=>!(stats(k).materialIds||[]).includes(p.id);
 const difficulty=p=>rateDifficulty(p).level;
 const base=Math.min(3,1+Math.floor((level-1)/7));
 const roles=["warmup","ability","coverage","review","challenge"];
 const early=course<=10&&distinct(all)<40;
 const deficit=all.reduce((s,k)=>s+Math.max(0,goal-count(k)),0);
 for(let slot=0;slot<5;slot++){
 const targetLevel=Math.max(1,Math.min(20,level+(slot===0?-1:slot===4?1:0)));
 const want=Math.max(1,Math.min(3,base+(slot===0||slot===3?-1:slot===4?1:0)));
 const score=p=>p.attributes.kanji.reduce((s,k)=>{
 const h=stats(k),need=fresh(p,k)&&count(k)<goal&&!today.has(k),due=[1,3,7].includes(day-(h.lastWrongDay??-100));
 return s+(need?(slot===2?110:45)+deficit/(deadline-course+1)*3:0)+(due?(slot===3?100:15):0)+(3-(h.stars??0))*(slot===3?12:3)+(fresh(p,k)?12:-8)-(today.has(k)?100:0);
 },0)-Math.abs(difficulty(p)-targetLevel)*2;
 const gain=p=>p.attributes.kanji.reduce((s,k)=>{if(today.has(k))return s;const h=stats(k);const n=count(k);const target=early?1:goal;if(n>=target)return s;return s+(matchedCount([...(h.encounters||[]),{day,id:p.id}])>n?1:0);},0);
 const pressure=early?Math.max(0,40-distinct(all))/(11-course):deficit/(deadline-course+1);
 const candidates=pool.filter(p=>!used.has(p.id)).sort((a,b)=>(score(b)+gain(b)*pressure*12)-(score(a)+gain(a)*pressure*12)||a.id.localeCompare(b.id));
 const recent=p=>day-(last[p.id]??-100)<=30;
 const ordered=[...candidates.filter(p=>!recent(p)),...candidates.filter(recent)];
 // Allow due review or coverage to override recency only when no fresh eligible candidate serves it.
 const priority=p=>p.attributes.kanji.some(k=>!today.has(k)&&(slot===2&&fresh(p,k)&&count(k)<goal||slot===3&&[1,3,7].includes(day-(stats(k).lastWrongDay??-100))));
 const orderedPriority=slot===2||slot===3?[...ordered.filter(priority),...ordered.filter(p=>!priority(p))]:ordered;
 const force=pressure>=3||audit.rows.some(x=>x.urgent&&!today.has(x.kanji)&&!x.impossible);
 const list=force?[...orderedPriority.filter(p=>gain(p)>0),...orderedPriority.filter(p=>gain(p)===0)]:orderedPriority;
 if(!list.length)throw Error("insufficient materials");
 let parts=[list[0]],question=combine(parts);
 for(const p of list.slice(1)){if(question.targets.length>=want)break;if(p.attributes.kanji.some(k=>today.has(k)))continue;try{const next=combine([...parts,p]);parts.push(p);question=next;}catch{}}
 for(const p of parts)used.add(p.id);for(const k of question.kanji)today.add(k);
 result.push({...question,role:roles[slot],difficulty:rateDifficulty(question,parts),targetLevel});
 }
 return {questions:result,materialIds:[...used],kanji:[...today],coverageGuarantee:false,coverageDeficit:deficit,deadline,impossible:audit.impossible};
}
