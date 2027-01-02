import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try{
 const p=await b.newPage();
 const html=readFileSync('docs/index.html','utf8').split('<script')[0];
 await p.route('https://ride.test/ride/',r=>r.fulfill({contentType:'text/html',body:html}));
 const load=async()=>{
   await p.goto('https://ride.test/ride/');
   await p.evaluate(source=>{
     document.body.dataset.mode='map';
     document.querySelector('#planner').inert=false;
     window.land={};
     Function(source.replace('export function','function')+';wardrobe(window.land,()=>{})')();
   },readFileSync('src/app/wardrobe.js','utf8'));
 };
 await load();
 const first=await p.evaluate(()=>land.look);
 await load();assert.deepEqual(await p.evaluate(()=>land.look),first);
 await p.context().clearCookies();await load();
 assert.notDeepEqual(await p.evaluate(()=>land.look),first);
 await p.fill('#nickname','Mélanie');
 await p.click('#jackets [value=Cobalt]');
 assert.equal(await p.inputValue('#coat'),'#406fae');
 await p.fill('#pants','#113355');await p.fill('#helmetColor','#99ff33');await p.check('#redHat');
 await load();
 assert.equal(await p.inputValue('#nickname'),'Mélanie');
 assert.deepEqual(await p.evaluate(()=>land.look),{coat:'#406fae',pants:'#113355',helmetColor:'#99ff33',hat:true});
 for(const width of [1440,390,320]){
   await p.setViewportSize({width,height:830});
   assert(await p.evaluate(()=>planner.scrollWidth<=planner.clientWidth), "Overflow at "+width);
 }
}finally{await b.close()}
