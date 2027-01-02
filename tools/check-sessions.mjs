// Run only against a disposable local Apache instance. Never touch production.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
const root='http://127.0.0.1:8282/';
async function request(data,status=200){
  const res=await fetch(root+'api/',{method:'POST',headers:{'Content-Type':'application/json','X-Ride':'1'},body:JSON.stringify(data)});
  assert.equal(res.status,status);
  return res.json();
}
import {chromium} from 'playwright';
const password=process.env.TEST_ADMIN;
assert(password);
const name='Visit'+randomBytes(4).toString('hex');
const p={token:randomBytes(24).toString('hex'),name,sport:'board',x:100,y:1500,z:200,v:0,heading:0};
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const list=async()=> (await request({op:'list',password})).sessions.filter(v=>v.name===name);
const a=await request(p);
assert(!('sessions' in a));
await delay(1100);
await request({...p,sport:'seat-board'});
await delay(150);
await request({...p,sport:'foot'});
await delay(150);
await request({...p,sport:'sled'});
const active=await list();
assert.equal(active.length,2);
assert.equal(active[0].mode,'sled');
assert.equal(active[1].mode,'board');
assert(active[1].end-active[1].start>=1);
await request({op:'kick',password,id:a.id});
assert.equal((await list())[0].status,'Kicked');
p.token=randomBytes(24).toString('hex');
await request(p);
await request({op:'leave',token:p.token});
p.token=randomBytes(24).toString('hex');
await request(p);
assert.equal((await fetch(root+'data/sessions.json')).status,403);
await delay(12100);
const visits=await list();
assert.deepEqual(visits.map(v=>v.status),['Timed out','Left','Kicked','Changed']);
assert.equal(visits[0].end,visits[0].start);
const browser=await chromium.launch({executablePath:'/usr/bin/chromium'});
try{
  const page=await browser.newPage();
  await page.goto(root+'admin/');
  await page.fill('#login input',password);
  await page.click('#login button');
  await page.fill('#find',name.toLowerCase());
  assert.equal(await page.locator('#visits tr').count(),4);
  assert.match(await page.innerText('#visits'),/Snowboard/);
  assert.match(await page.innerText('#visits'),/Snowmobile/);
  console.log(await page.innerText('#summary'));
}finally{await browser.close()}
