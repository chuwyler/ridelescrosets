// Run only against a disposable local Apache instance. Never touch production.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
const root='http://127.0.0.1:8282/';
async function request(data,status=200){
  const res=await fetch(root+'api/',{method:'POST',headers:{'Content-Type':'application/json','X-Ride':'1'},body:JSON.stringify(data)});
  assert.equal(res.status,status);
  return res.json();
}
import {chairTerrain,stepChair,boardChair} from '../src/world/chairs.js';
import {hook,stepTow,tows} from '../src/world/ripaille.js';
import {stepTram,boardTram,valley} from '../src/world/tram.js';
import {syncTicket,projectPassenger,boarding} from '../src/world/shared-lifts.js';
const height=()=>1000;
const land={height,...chairTerrain({lifts:[{kind:'chair_lift',name:'Crosets',points:[[100,100],[100,500]]}],roofs:[],buildings:[]},height)};
async function poll(p){
  const r=await request(p);
  return r.online.find(peer=>peer.id===r.id).ticket;
}
for(const [carrier,count,capacity] of [['chair0',9,8],['chair1',6,5],['bar',3,2],['down',3,16],['up',10,16]]){
  const users=Array.from({length:count},(_,i)=>({token:randomBytes(24).toString('hex'),name:'Lift'+i,sport:'board',v:0,x:100,z:100,y:1700,heading:0,nonce:1,carrier,lift:0}));
  try{
    const tickets=[];
    for(const u of users)tickets.push(await poll(u));
    const first=tickets[0];
    for(const [i,t] of tickets.entries()){
      assert.equal(t.seat,i%capacity);
      assert.equal(t.trip===first.trip,i<capacity);
      if(i<capacity)assert.equal(t.depart,first.depart);
      else assert(t.depart>first.depart);
    }
    if(['chair0','bar','up'].includes(carrier)){
      const points=new Set();
      for(const ticket of tickets.slice(0,capacity)){
        const s={air:0,sport:ticket.seat%2?'ski':'board',heading:0,t:100*ticket.seat,...land.chairs[0].load};
        if(carrier==='chair0')boardChair(land,s);
        if(carrier==='bar')hook(s,tows[1]);
        if(carrier==='up')boardTram(land,Object.assign(s,valley));
        const [kind,ride]=boarding(s);
        assert.equal(kind,carrier);
        const now=first.depart+10;
        syncTicket(ride,ticket,{clock:()=>now},ticket.sample);
        ({chair0:stepChair,bar:stepTow,up:stepTram})[carrier](land,s,20);
        const peer={};
        projectPassenger(land,peer,ticket,now);
        assert(Math.hypot(peer.x-s.x,peer.z-s.z,peer.y-s.y-s.air)<.01);
        points.add([s.x,s.z].join());
      }
      assert.equal(points.size,Math.min(count,capacity));
    }
    if(carrier==='up'){
      await new Promise(r=>setTimeout(r,8100));
      assert.equal((await poll({...users[1],fast:true})).rate,1);
      const fast=await poll({...users[0],fast:true});
      assert.equal(fast.rate,10);
      const follower=await poll(users[2]);
      assert.equal(follower.rate,10);
      assert(Math.abs(follower.progress-fast.progress-10*(follower.sample-fast.sample))<.001);
    }
    await request({op:'leave',token:users[0].token});
    await new Promise(r=>setTimeout(r,130));
    const next=await poll(users[1]);
    assert(next.leader&&next.seat===1&&next.trip===first.trip);
    console.log(carrier,count,'riders passed');
  }finally{
    for(const {token} of users)await request({op:'leave',token});
  }
}
