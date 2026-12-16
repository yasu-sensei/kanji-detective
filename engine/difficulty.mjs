export function rateDifficulty(q,parts=[q]){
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
