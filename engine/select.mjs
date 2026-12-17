import {combine} from './combine.mjs';
import {rateDifficulty,eligibleLevel} from './difficulty.mjs';
import {auditCoverage,matchedCount} from './coverage.mjs';
// Ordered, individually reviewed combinations; original bank remains unchanged.
export const orderedCombinations=[["H-532","H-712"],["H-746","H-345"],["H-737","H-451"],["H-523","H-738"]];
export function buildQuestionPool(bank, overrides=[]){
 const replacements=new Map(overrides.map(q=>[q.id,q]));
 bank=bank.map(q=>replacements.get(q.id)||q);
 const pool=bank.filter(p=>p.attributes?.reviewStatus!=="flagged"),byId=new Map(pool.map(p=>[p.id,p])),out=[];
 function add(parts){try{const q=combine(parts),difficulty=rateDifficulty(q,parts);if(eligibleLevel(q,difficulty.level,parts))out.push({...q,difficulty});}catch{}}
 for(const p of pool){add([p]);for(const id of p.attributes?.approvedCombinationIds||[]){const other=byId.get(id);if(other&&p.id<id){add([p,other]);for(const third of other.attributes?.approvedCombinationIds||[])if(id<third&&byId.has(third))add([p,other,byId.get(third)]);}}}
 for(const ids of orderedCombinations){
 const parts=ids.map(id=>byId.get(id));if(parts.some(p=>!p))continue;
 const approved=parts.map(p=>({...p,attributes:{...p.attributes,approvedCombinationIds:[...new Set([...(p.attributes.approvedCombinationIds||[]),...ids.filter(id=>id!==p.id)])]}}));
 if(!out.some(q=>q.materialIds.length===ids.length&&ids.every(id=>q.materialIds.includes(id))))add(approved);
 }return out;
}
export function selectDaily(bank,{level=1,course=1,day=1,history={},overrides=[]}={}){
 const pool=buildQuestionPool(bank,overrides),used=new Set(),today=new Set(),result=[],audit=auditCoverage(bank,history,course);
 const all=[...new Set(bank.flatMap(p=>p.attributes.kanji))],goal=course<=20?1:course<=30?2:3,deadline=course<=20?20:course<=30?30:45;
 const stats=k=>history[k]||{},count=k=>matchedCount(stats(k).encounters||[]),deficit=all.reduce((s,k)=>s+Math.max(0,goal-count(k)),0),last={};
 for(const h of Object.values(history))for(const [id,d] of Object.entries(h.materialLast||{}))last[id]=Math.max(last[id]??-100,d);
 const roles=["warmup","ability","coverage","review","challenge"],offsets=[-1,0,0,-1,1],ranges=[[-3,-1],[-1,0],[-2,0],[-20,-1],[0,1]];
 for(let slot=0;slot<5;slot++){
 const targetLevel=Math.max(1,Math.min(20,level+offsets[slot])),lo=Math.max(1,level+ranges[slot][0]),hi=Math.max(1,Math.min(20,level+ranges[slot][1])),available=pool.filter(q=>q.materialIds.every(id=>!used.has(id))&&q.difficulty.level>=lo&&q.difficulty.level<=hi);
 if(!available.length)return {questions:[],materialIds:[],kanji:[],status:"insufficient_level_materials",missingLevel:targetLevel,missingRole:roles[slot],coverageGuarantee:false,coverageDeficit:deficit,deadline,impossible:audit.impossible};
 const score=q=>q.kanji.reduce((s,k)=>{const h=stats(k),fresh=q.materialIds.some(id=>!(h.materialIds||[]).includes(id)),due=[1,3,7].includes(day-(h.lastWrongDay??-100));return s+(fresh&&count(k)<goal&&!today.has(k)?(slot===2?110:45)+deficit/(deadline-course+1)*3:0)+(due?(slot===3?100:15):0)+(3-(h.stars??0))*(slot===3?12:3)+(fresh?12:-8)-(today.has(k)?100:0);},0);
 const gain=q=>q.kanji.reduce((s,k)=>{const n=count(k);return s+(!today.has(k)&&n<goal&&q.materialIds.some(id=>!(stats(k).materialIds||[]).includes(id))?1:0);},0);
 const candidates=slot===2&&deficit>0?pool.filter(q=>q.materialIds.every(id=>!used.has(id))):available;
 const maxGain=Math.max(0,...candidates.map(gain));
 const priority=slot===2&&maxGain>0?candidates.filter(q=>gain(q)===maxGain):available;
 const distance=q=>Math.abs(q.difficulty.level-targetLevel);
 const nearest=Math.min(...priority.map(distance));
 const close=slot===2?priority.filter(q=>distance(q)<=nearest+1):priority;
 const fresh=close.filter(q=>q.materialIds.every(id=>day-(last[id]??-100)>30)),list=fresh.length?fresh:close;
 list.sort((a,b)=>score(b)-score(a)||Math.abs(a.difficulty.level-targetLevel)-Math.abs(b.difficulty.level-targetLevel)||a.id.localeCompare(b.id));const q=list[0];q.materialIds.forEach(id=>used.add(id));q.kanji.forEach(k=>today.add(k));result.push({...q,role:roles[slot],targetLevel,allowedLevels:[lo,hi],coverageOverride:q.difficulty.level<lo||q.difficulty.level>hi});
 }return {questions:result,materialIds:[...used],kanji:[...today],status:"ok",coverageGuarantee:false,coverageDeficit:deficit,deadline,impossible:audit.impossible};
}