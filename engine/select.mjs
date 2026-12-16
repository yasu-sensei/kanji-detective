import {combine} from './combine.mjs';
export function selectDaily(bank,{level=1,course=1,day=1,history={}}={}){
 const pool=bank.filter(p=>p.attributes?.reviewStatus!=="flagged");
 const used=new Set(), today=new Set(), result=[];
 const milestone=course<=10?1:course<=20?1:course<=30?2:3;
 const deadline=course<=10?10:course<=20?20:course<=30?30:45;
 const stats=k=>history[k]||{};
 const fresh=(p,k)=>!(stats(k).materialIds||[]).includes(p.id);
 const score=(p,slot)=>p.attributes.kanji.reduce((sum,k)=>{
 const h=stats(k),n=h.days?.length||0,age=day-(h.lastDay??-100),due=[1,3,7].includes(day-(h.lastWrongDay??-100));
 return sum+(fresh(p,k)&&n<milestone&&!today.has(k)?40+40/(deadline-course+1):0)+(due?25:0)+(3-(h.stars??0))*4+Math.min(age,30)/3-(today.has(k)?35:0)+(fresh(p,k)?12:-20);
 },0)-(p.attributes.length||0)*0.05;
 const base=Math.min(3,1+Math.floor((level-1)/7));
 for(let slot=0;slot<5;slot++){
 const want=Math.max(1,Math.min(3,base+(slot===0?-1:slot===4?1:0)));
 const candidates=pool.filter(p=>!used.has(p.id)).sort((a,b)=>score(b,slot)-score(a,slot)||a.id.localeCompare(b.id));
 if(!candidates.length)throw Error("insufficient materials");
 let parts=[candidates[0]],question=combine(parts);
 for(const p of candidates.slice(1)){
 if(question.targets.length>=want)break;
 try{const next=combine([...parts,p]);parts.push(p);question=next;}catch{}
 }
 for(const p of parts)used.add(p.id);
 for(const k of question.kanji)today.add(k);
 result.push(question);
 }
 return {questions:result,materialIds:[...used],kanji:[...today],coverageGuarantee:false};
}
