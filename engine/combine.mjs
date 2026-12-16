export function combine(parts) {
 if (!Array.isArray(parts)||parts.length<1||parts.length>3) throw Error("parts");
 const ids=new Set(), chars=new Set(); let source="",targets=[],okurigana=[],sentences=0;
 for(const p of parts){
 if(ids.has(p.id)||p.attributes?.reviewStatus==="flagged") throw Error("ineligible");
 ids.add(p.id);
 for(const k of new Set(p.targets.flatMap(t=>[...t[2]]))){if(chars.has(k))throw Error("duplicate kanji");chars.add(k);}
 if(source)source+=" ";
 const offset=source.length;source+=p.source;
 targets.push(...p.targets.map(([a,b,k])=>[a+offset,b+offset,k]));
 okurigana.push(...(p.okurigana||[]).map(a=>a+offset));
 sentences+=p.source.split(/[。！？]/).filter(s=>s.trim()).length;
 }
 if(sentences>3||source.replace(/[\s、。！？]/g,"").length>50)throw Error("length");
 if(parts.length>1)for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++)if(!(parts[i].attributes?.approvedCombinationIds||[]).includes(parts[j].id)||!(parts[j].attributes?.approvedCombinationIds||[]).includes(parts[i].id))throw Error("unapproved combination");
 return {id:[...ids].join("+"),source,targets,okurigana,materialIds:[...ids],kanji:[...chars]};
}
