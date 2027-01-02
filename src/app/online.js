import {boarding,syncTicket} from '../world/shared-lifts.js';
import {snowWorks} from '../physics/ratrac.js';

export function multiplayer(land,fx,getState){
  const input=document.getElementById('nickname');
  const room=land.room={players:new Map(),rows:[],revision:0,status:'Solo',sounds:{}};
  let token='',cursor=0,epoch='',busy=false,failed=0,last=0,active=false;
  const cats=new Map();
  const fields='x z y v air t travel trackTravel beat spinAngle course vy edge tuck skid fist dance bank pitch swing inflation lift seated compress brake throttle plant slip sip flare descend'.split(' ');
  function clearSnow(s){
    room.rows=[];room.revision++;cats.clear();
    land.works?.reset();
    s.load=0;s.pile=s.pass=null;
  }
  function groom(row){
    const [,time,id,,x,z,u,v,heading,blade]=row;
    let cat=cats.get(id);
    if(!cat||time-cat.time>3||Math.hypot(cat.x-x,cat.z-z)>2){
      cats.set(id,cat={});
    }
    const length=Math.hypot(u-x,v-z);
    if(length>12||!length)return;
    const steps=Math.ceil(length/.8);
    const works=land.works??=snowWorks(land);
    for(let i=1;i<=steps;i++){
      Object.assign(cat,{time,x:x+(u-x)*i/steps,z:z+(v-z)*i/steps,heading,blade,advance:length/steps});
      works.stamp(cat);
    }
  }
  async function poll(){
    const s=getState();
    if(!active||!s||busy||performance.now()<last||!token)return;
    busy=true;
    const data={token,look:land.look,name:input.value.trim(),sounds:room.sounds,epoch,cursor,
      sport:s.chair?'seat-'+s.sport:s.tram||s.walk?.onFoot?'foot':s.sport,
      heading:s.heading%(Math.PI*2),ground:!s.tram&&!s.chair&&!s.tow&&!s.fall&&s.air<.12};
    for(const k of fields)data[k]=Math.round((s[k]||0)*1000)/1000;
    for(const k of ['blade','reverse','switched','launched'])data[k]=!!s[k];
    const [lift,ride]=boarding(s);
    const sent=performance.now();
    if(ride)ride.requestedAt??=sent;
    // Finish a disconnected trip locally instead of teleporting to a new pickup.
    if(ride&&!ride.solo&&(ride.ticket||sent-ride.requestedAt<4000)){
      ride.nonce??=Math.floor(Math.random()*2147483647);
      Object.assign(data,{carrier:lift,nonce:ride.nonce,fast:ride.fast??ride.speed===10});
    }
    room.sounds={};
    try{
      const res=await fetch('./api/',{method:'POST',headers:{'Content-Type':'application/json','X-Ride':'1'},
        body:JSON.stringify(data),signal:AbortSignal.timeout(4200),redirect:'error'});
      if(!res.ok)throw Error();
      const reply=await res.json();
      if(!active||data.token!==token||s!==getState())return;
      const {online,now,id}=reply;
      if(!Array.isArray(online)||!Array.isArray(reply.rows))throw Error();
      const seen=new Set(),at=performance.now();
      const offset=now-(at+sent)/2000;
      room.offset=room.offset==null?offset:room.offset+.2*(offset-room.offset);
      room.clock??=()=>performance.now()/1000+room.offset;
      const ticket=online.find(p=>p.id===id)?.ticket;
      if(ticket&&ride&&boarding(s)[1]===ride&&ticket.nonce===ride.nonce){
        if(ride.ticket&&ride.ticket.trip!==ticket.trip)ride.solo=true;
        else syncTicket(ride,ticket,room,room.clock());
        if(!ticket.leader)delete ride.fast;
      }
      for(const p of online){
        if(p.id===id)continue;
        seen.add(p.id);
        const old=room.players.get(p.id);
        if(old?.to.seen===p.seen)continue;
        for(const [key,time] of Object.entries(p.sounds??{})){
          if(time!==old?.to.sounds?.[key]&&now-time<1.2)fx.nearby(key,p,s);
        }
        room.players.set(p.id,{from:old?.to??p,to:p,at});
      }
      for(const key of room.players.keys())if(!seen.has(key))room.players.delete(key);
      if(epoch&&epoch!==reply.epoch)clearSnow(s);
      epoch=reply.epoch;cursor=reply.cursor;
      for(const r of reply.rows){
        if(r[3]==='ratrac'&&r[2]!==id)groom(r);
        room.rows.push(r);
      }
      if(room.rows.length>65536||room.rows[0]?.[1]<now-172800){
        const kept=room.rows.slice(-61440).filter(r=>r[1]>=now-172800);
        clearSnow(s);room.rows=kept;
        for(const r of kept)if(r[3]==='ratrac')groom(r);
      }
      room.status=online.length+' online';failed=0;
    }catch{
      room.status='Solo · reconnecting';room.players.clear();
      last=performance.now()+Math.min(30000,1000*2**failed++);
    }finally{busy=false}
  }
  function leave(){
    if(active&&token)fetch('./api/',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json','X-Ride':'1'},
      body:JSON.stringify({op:'leave',token})}).catch(()=>{});
    active=false;room.players.clear();
  }
  window.addEventListener('pagehide',leave);
  setInterval(poll,250);
  return {
    valid(){
      input.value=input.value.trim();
      input.setCustomValidity(/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]{0,19}$/u.test(input.value)?'':'Enter a nickname beginning with a letter or number (1–20 characters).');
      if(!input.reportValidity())return false;
      return true;
    },
    join(){
      if(!/^https?:$/.test(location.protocol)||location.hostname.endsWith('.github.io'))return;
      token||=Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('');
      active=true;poll();
    },leave
  };
}
