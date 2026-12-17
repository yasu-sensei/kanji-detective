// Retain all approved spans except where the corresponding wording is removed.
const cuts={898:['ちいさな '],900:['しろい '],945:['あおい たまを みっつ、'],949:['あかい '],998:['がっこうの ことを おしえる。'],999:['あかい たまが みっつと '],1000:['おおきな ']};
export function playable(p){
 let {source,targets,okurigana}=p;
 let readings=p.attributes.readings;
 for(const piece of cuts[p.id.slice(2)]||[]){
  const a=source.indexOf(piece),b=a+piece.length;
  if(a<0)throw Error(p.id);
  const keep=s=>s<a||s>=b,move=s=>s<a?s:s-piece.length;
  readings=readings.filter((_,i)=>keep(targets[i][0]));
  targets=targets.filter(([s])=>keep(s)).map(([s,e,k])=>[move(s),move(e),k]);
  okurigana=okurigana.filter(keep).map(move);
  source=source.slice(0,a)+source.slice(b);
 }
 const intro=({'H-892':'にわで ','H-898':'ちかくの ','H-930':'しずかな ','H-945':'はじめに '})[p.id];
 if(intro){
  source=intro+source;
  targets=targets.map(([s,e,k])=>[s+intro.length,e+intro.length,k]);
  okurigana=okurigana.map(s=>s+intro.length);
 }
 if(p.id==='H-581'){
  const a=source.indexOf('うせつ');
  targets=[[a,a+1,'右']];
 }
 if(p.id==='H-557'){
  source='かいだんを おりる。';
  targets=[[6,7,'下']];okurigana=[6];
 }
 if(p.id==='H-765'){
  source=source.replace('せきけん','せっけん');
  readings=readings.map(r=>r.kanji==='石'?{...r,text:'せっ'}:r);
 }
 const additions={'H-174':['はえ','生'],'H-410':['はえ','生'],'H-465':['はえ','生'],'H-879':['さき','先'],'H-978':['さき','先']}[p.id];
 const extra=p.id==='H-973'?[['つみき','木'],['あげ','上']]:p.id==='H-903'?[['つみき','木']]:[];
 for(const addition of additions?[additions]:extra){
  const [word,k]=addition,a=source.indexOf(word)+(k==='木'?2:0),text=k==='先'?word:source[a];
  const j=targets.filter(t=>t[0]<a).length;
  targets=targets.slice();targets.splice(j,0,[a,a+text.length,k]);
  readings=readings.slice();readings.splice(j,0,{text,kanji:k,difficulty:1});
  if(k==='生'||k==='上')okurigana=[...okurigana,a];
 }
 if(p.id==='H-867'){
  targets=targets.map(([s,e,k])=>[s,e,k==='小犬'?'子犬':k]);
  readings=readings.map(r=>r.kanji==='小犬'?{...r,kanji:'子犬'}:r);
 }
 okurigana=targets.filter(([a,b,k])=>{
  const pair=k+source[b];
  return ['正し','休み','見上げ'].includes(pair)||(okurigana.includes(a)&&!['赤ち','手つ'].includes(pair));
 }).map(t=>t[0]);
 return {...p,source,targets,okurigana,attributes:{...p.attributes,readings,kanji:[...new Set(targets.flatMap(t=>[...t[2]]))]}};
}
