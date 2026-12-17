// Retain all approved spans except where the corresponding wording is removed.
const cuts={898:['ちいさな '],900:['しろい '],945:['あおい たまを みっつ、'],949:['あかい '],998:['がっこうの ことを おしえる。'],999:['あかい たまが みっつと '],1000:['おおきな ']};
export function playable(p){
 const line=revisions[Number(p.id.slice(2))];if(line)return revised(p,line);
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
 const additions={'H-174':['はえ','生'],'H-410':['はえ','生'],'H-465':['はえ','生'],'H-879':['さき','先']}[p.id];
 const extra=p.id==='H-903'?[['つみき','木']]:[];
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
  return ['正し','休み','見上げ'].includes(pair)||(okurigana.includes(a)&&!['赤ち','手つ','早お'].includes(pair));
 }).map(t=>t[0]);
 return {...p,source,targets,okurigana,attributes:{...p.attributes,readings,kanji:[...new Set(targets.flatMap(t=>[...t[2]]))]}};
}

// Explicit readings avoid homophone and repeated-kana index errors.
// A trailing * marks an inflected stem. The source bank is never mutated.
const revisions={
 181:'[田:た]んぼで カエルが なく。',
 291:'うさぎの [耳:みみ]を よく [見:み*]る。',
 353:'おとうさんが マッチで [火:ひ]を つける。',
 399:'シールを [百:ひゃく]まい あつめた。',
 421:'[金:きん]ぎょが [水:すい]そうの [中:なか]で およぐ。',
 442:'[力:ちから]もちの おにいさんが にもつを はこぶ。',
 488:'[人力:じんりき]で うごく ふねを [見:み*]る。',
 528:'たん[生:じょう][日:び]に プレゼントを もらう。',
 580:'なわとびが [上手:じょうず]に なった。',
 663:'かぜが ふくと [青空:あおぞら]の [下:した]で かざ[車:ぐるま]が まわる。',
 681:'ぜんぶ [正:せい]かいして [百:ひゃく]てんを とる。',
 696:'[六百円:ろっぴゃくえん]の [本:ほん]を [二:に]さつ えらぶ。',
 762:'[校:こう]ちょう[先生:せんせい]の ほうを [見:み*]る。せすじを のばして [立:た*]ち、[大:おお*]きな こえで あいさつを する。',
 763:'[三:さん]かくに おった かみを [二:に]まい よういする。[上:うえ]と [下:した]を [糸:いと]で つないで かざる。',
 767:'[九:く]じに えきで まちあわせる。でん[車:しゃ]から おじいさんが おりてきたので、[手:て]を ふる。',
 774:'[一年生:いちねんせい]が [入:にゅう]じょうする。[先生:せんせい]たちは [手:て]を たたいて えがおで むかえる。',
 783:'[車:くるま]いすを おす [人:ひと]が きた。[入口:いりぐち]の ドアを あけて、とおりおわるまで おさえる。',
 799:'[川:かわ]の [水:みず]の [力:ちから]で [水車:すいしゃ]が まわる。[大:おお*]きな わが ゆっくり まわる ようすを [見:み*]る。',
 800:'おかあさんと [二人:ふたり]で [町:まち]の おまつりへ いく。[人:ひと]が おおいので、[手:て]を つないで あるく。',
 873:'[王:おう]さまが [金:きん]いろの [玉:たま]を [手:て]に のせる。[青:あお*]い ひかりが ひろがる。',
 881:'おとうさんと [二人:ふたり]で [町:まち]へ いく。[車:くるま]に [気:き]を つけて あるく。',
 882:'[火:ひ]を つかわずに おやつを つくる。バナナを [七:なな]つに きって さらに のせる。',
 887:'[貝:かい]がらを [手:て]に とる。[耳:みみ]に あてると なみの ような [音:おと]が する。',
 907:'お[正月:しょうがつ]に おじいさんの いえへ いく。おみやげに [百円:ひゃくえん]の おかしを [二:ふた]つ かって いく。',
 919:'[女:おんな]の [子:こ]が はさみで [白:しろ*]い ぬのを きる。[赤:あか*]い [糸:いと]で ふちを ぬう。',
 929:'[四人:よにん]で [円:えん]に なって すわる。[一人:ひとり]ずつ すきな あそびを しょうかいする。',
 957:'[四人:よにん]で おにごっこを する。[一人:ひとり]が おにに なり、のこりの [三人:さんにん]が にげる。',
 973:'[八:やっ]つの つみ[木:き]を [二人:ふたり]で わける。[一人:ひとり]ずつ [四:よっ]つの つみ[木:き]を つみ[上:あ*]げる。',
 978:'[男:おとこ]の [子:こ]が [木:き]の えだに [糸:いと]を むすぶ。[糸:いと]の [先:さき]に [小:ちい*]さな すずを つける。',
 982:'[千:せん]まで かぞえるのは たいへんだ。[百:ひゃく]ずつ くぎると、まとまりが [十:じゅっ]こ できる。'
};
function revised(p,line){
 const targets=[],okurigana=[],readings=[];
 let source='',offset=0;
 for(const m of line.matchAll(/\[([一-龥]+):([ぁ-ん]+)(\*?)\]/g)){
  const [,kanji,text,stem]=m;
  source+=line.slice(offset,m.index);
  if(stem)okurigana.push(source.length);
  targets.push([source.length,source.length+text.length,kanji]);
  readings.push({text,kanji,difficulty:kanji.length>1?4:1});
  source+=text;offset=m.index+m[0].length;
 }
 source+=line.slice(offset);
 if(/[\[\]一-龥]/.test(source))throw Error(p.id);
 return {...p,source,targets,okurigana,attributes:{...p.attributes,readings,kanji:[...new Set(targets.flatMap(t=>[...t[2]]))]}};
}
