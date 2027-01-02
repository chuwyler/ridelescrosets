// Run only against a disposable local Apache instance. Never touch production.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
const root='http://127.0.0.1:8282/';
async function request(data,status=200){
  const res=await fetch(root+'api/',{method:'POST',headers:{'Content-Type':'application/json','X-Ride':'1'},body:JSON.stringify(data)});
  assert.equal(res.status,status);
  return res.json();
}
for(const file of ['admin.hash','world.json','snow0.json','.htaccess'])
  assert.equal((await fetch(root+'data/'+file)).status,403);
const look={coat:'#336699',pants:'#00aa00',helmetColor:'#a0b0c0',hat:true};
const p={look,name:'Check',sport:'board',v:4,x:2100,z:2400,y:1820,heading:0,ground:true,token:randomBytes(24).toString('hex')};
for(const name of ['', '<b>', ' ', 'a'.repeat(21)])await request({...p,name},422);
await request({...p,x:9000},422);
await request({...p,look:{coat:'bad'}},422);
await request({...p,name:'a'.repeat(5000)},413);
await request({op:'list',password:'invalid'},403);
const a=await request(p);
await new Promise(r=>setTimeout(r,200));
await request({...p,z:2399,sounds:{KeyH:true,rustle:true,ouch:true,untrusted:true}});
const q={...p,name:'Check two',token:randomBytes(24).toString('hex'),cursor:a.cursor,epoch:a.epoch};
const b=await request(q);
assert.deepEqual(Object.keys(b.online.find(r=>r.id===a.id).sounds).sort(),['KeyH','ouch','rustle']);
assert.deepEqual(b.online.find(r=>r.id===a.id).look,look);
assert(b.online.some(r=>r.id===a.id&&r.voice==='KeyH'));
assert(b.rows.some(r=>r[2]===a.id&&r[7]===2399));
assert(!JSON.stringify(b).includes(p.token));
await request({op:'leave',token:p.token});
const left=await request({op:'leave',token:q.token});
assert(!left.online.some(r=>r.id===a.id||r.id===b.id));
console.log('Two clients, persistence, shouts, leave, input limits and data isolation passed.');
