// Run from the repository root. No external dependencies or network at play time.
import fs from 'node:fs';
const read=path=>fs.readFileSync(path,'utf8');
const modules=['combine','coverage','difficulty','play','scenes','select'].map(name=>
 read('engine/'+name+'.mjs').replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n');
const bank=JSON.parse(read('questions/hybrid.classified.draft.json')).map(({id,source,targets,okurigana,attributes})=>{
 const {readings,contextDifficulty,reviewStatus}=attributes;
 return {id,source,targets,okurigana,attributes:{readings,contextDifficulty,reviewStatus}};
});
const faces=Object.fromEntries(fs.readdirSync('assets/nyarlock/home').filter(x=>x.endsWith('.webp')).sort().map(file=>[file.slice(0,-5),'data:image/webp;base64,'+fs.readFileSync('assets/nyarlock/home/'+file).toString('base64')]));
const homeAssets=JSON.stringify({faces,comments:JSON.parse(read('assets/nyarlock/comments.json'))}).replaceAll('<','\\u003c');
const offline=read('index.html')
 .replace('<link rel="stylesheet" href="./home-ui.css?v=20261218-svg2">',()=>'<style data-home-ui>'+read('home-ui.css')+'</style>')
 .replace('<script src="./home-ui.js?v=20261218-svg"></script>',()=>'<script data-home-assets>window.KanjiDetectiveHomeAssets='+homeAssets+';</script><script data-home-ui>'+read('home-ui.js')+'</script>').replace("import('./engine/select.mjs')",()=>`(()=>{\n${modules}\nreturn {buildQuestionPool,selectDaily,recordDaily};})()`)
 .replace("fetch('./questions/hybrid.classified.draft.json')",()=>`{ok:true,json:()=>${JSON.stringify(bank).replaceAll('<','\\u003c')}}`);
new Function(offline.split('<script>')[1].split('</script>')[0]);
fs.writeFileSync('kanji-detective.html',offline);
