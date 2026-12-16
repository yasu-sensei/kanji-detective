// Maximum matching of distinct materials to distinct completed days.
export function matchedCount(records){
 const byDay=new Map();for(const {day,id} of records){if(!byDay.has(day))byDay.set(day,new Set());byDay.get(day).add(id);}
 const owners=new Map();
 function visit(day,seen){for(const id of byDay.get(day)){if(seen.has(id))continue;seen.add(id);if(!owners.has(id)||visit(owners.get(id),seen)){owners.set(id,day);return true;}}return false;}
 let n=0;for(const day of byDay.keys())if(visit(day,new Set()))n++;return n;
}
export function auditCoverage(bank,history={},course=1){
 const all=[...new Set(bank.flatMap(p=>p.attributes.kanji))];
 const pool=bank.filter(p=>p.attributes.reviewStatus!=="flagged");
 const goal=course<=20?1:course<=30?2:3,deadline=course<=20?20:course<=30?30:45;
 const rows=all.map(k=>{
 const ids=new Set(pool.filter(p=>p.attributes.kanji.includes(k)).map(p=>p.id));
 const records=history[k]?.encounters||[];
 const done=matchedCount(records),missing=Math.max(0,goal-done);
 const futureDays=Math.max(0,deadline-course+1);
 const possible=matchedCount([...records,...Array.from({length:Math.min(3,futureDays)},(_,i)=>[...ids].map(id=>({day:'future-'+i,id}))).flat()]);
 return {kanji:k,available:ids.size,done,missing,possible,bankShortage:Math.max(0,3-ids.size),urgent:missing>0&&missing>=futureDays,impossible:possible<goal};
 });
 return {goal,deadline,rows,missing:rows.reduce((s,x)=>s+x.missing,0),bankShortage:rows.reduce((s,x)=>s+x.bankShortage,0),impossible:rows.filter(x=>x.impossible).map(x=>x.kanji),guaranteed:false};
}
