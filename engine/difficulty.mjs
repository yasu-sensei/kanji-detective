function rawDifficulty(q,parts=[q]){
 const readings=parts.flatMap(p=>p.attributes?.readings||[]);
 const spans=q.targets.length;
 const length=q.source.replace(/[\s、。！？]/g,"").length;
 const clamp=(v,max)=>Math.max(0,Math.min(max,v));
 const factors={
 spans:clamp((spans-1)*6,30),
 reading:clamp(readings.reduce((s,x)=>s+(Number.isFinite(x.difficulty)?clamp(x.difficulty,5):x.type==="音"?3:1),0),15),
 compound:clamp(q.targets.reduce((s,t)=>s+Math.max(0,t[2].length-1)*5,0),15),
 okurigana:clamp((q.okurigana||[]).length*5,15),
 context:clamp(parts.reduce((s,p)=>s+clamp(p.attributes?.contextDifficulty??0,5),0),15),
 length:clamp((length-8)*10/42,10)
 };
 const score=Object.values(factors).reduce((s,x)=>s+x,0);
 return {score,level:Math.min(20,1+Math.floor(score/5)),factors,provisional:parts.some(p=>p.attributes?.reviewStatus!=="approved"||!Number.isFinite(p.attributes?.contextDifficulty)||(p.attributes?.readings||[]).some(x=>!Number.isFinite(x.difficulty)))};
}

export const levelBands=[[1,1,4,20],[1,1,4,22],[1,2,4,24],[1,3,4,25],[1,2,10,26],[1,3,10,28],[2,3,12,30],[2,3,12,32],[2,4,14,34],[2,4,14,36],[3,4,16,38],[3,4,18,40],[3,5,20,42],[3,5,20,44],[4,5,22,46],[4,5,24,48],[4,6,26,50],[5,6,28,50],[5,7,30,50],[6,8,32,50]];

export function structuralLevels(q){
 const n=q.targets.length,len=q.source.replace(/[\s、。！？]/g,"").length;
 return levelBands.flatMap(([a,b,c,d],i)=>n>=a&&n<=b&&len>=c&&len<=d?[i+1]:[]);
}
const centers=[12,17,22,26,30,34,37,40,43,46,49,52,55,58,61,65,69,73,78,86];
export function rateDifficulty(q,parts=[q]){
 const raw=rawDifficulty(q,parts),levels=structuralLevels(q);
 const f=raw.factors, linguistic=(f.reading+f.compound+f.okurigana+f.context)/60;
 // Keep the original score for independent comparisons across releases.
 const length=q.source.replace(/[\s、。！？]/g,'').length;
 const workload=5*q.targets.length+3*q.targets.reduce((n,t)=>n+t[2].length,0)
  +f.reading+2*q.okurigana.length+0.35*length+f.context;
 const distance=l=>Math.abs(workload-centers[l-1]);
 const level=levels.reduce((best,l)=>best===null||distance(l)<distance(best)?l:best,null);
 return {...raw,workload,rawLevel:raw.level,level,structuralLevels:levels,linguisticScore:linguistic*100,provisional:true};
}
export function eligibleLevel(q,l,parts=[q]){return l!==null&&rateDifficulty(q,parts).level===l;}
