// Run from the repository root. No external dependencies or network at play time.
import fs from 'node:fs';
const read=path=>fs.readFileSync(path,'utf8');
const modules=['combine','coverage','difficulty','play','scenes','select'].map(name=>
 read('engine/'+name+'.mjs').replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n');
const bank=JSON.parse(read('questions/hybrid.classified.draft.json')).map(({id,source,targets,okurigana,attributes})=>{
 const {readings,contextDifficulty,reviewStatus}=attributes;
 return {id,source,targets,okurigana,attributes:{readings,contextDifficulty,reviewStatus}};
});
const offline=read('index.html').replace("import('./engine/select.mjs')",()=>`(()=>{\n${modules}\nreturn {buildQuestionPool,selectDaily,recordDaily};})()`)
 .replace("fetch('./questions/hybrid.classified.draft.json')",()=>`{ok:true,json:()=>${JSON.stringify(bank).replaceAll('<','\\u003c')}}`);
new Function(offline.split('<script>')[1].split('</script>')[0]);
fs.writeFileSync('kanji-detective.html',offline);
