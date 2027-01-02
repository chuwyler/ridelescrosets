import {tows} from './ripaille.js';
import {cabin,dwell} from './tram.js';

// Each trip has a server departure time. The client advances it between
// snapshots, independently of when the rider started the game.
export function boarding(s){
  if(s.chair)return ['chair'+s.chair.id,s.chair];
  if(s.tow?.id===1)return ['bar',s.tow];
  if(s.tram&&s.tram.exit==null)return [s.tram.up?'up':'down',s.tram];
  return [];
}
export function syncTicket(ride,ticket,room,at){
  ride.ticket=ticket;
  ride.clock=room.clock;
  if(ticket.kind==='bar')ride.duration=Math.max(.1,ride.time+ticket.depart-at);
  if(ticket.kind==='up'||ticket.kind==='down'){
    ride.lane=ticket.kind==='up'?1:-1;
    ride.arrival=308;
    ride.speed=ticket.rate;
  }
}
export function elapsed(ticket,now){
  return ticket.progress+(now-ticket.sample)*ticket.rate;
}
export function chairOffset(line,seat){
  return (line.name==='Crosets'?[.5,-.5,1.5,-1.5,2.5,-2.5,3.5,-3.5]:[0,1,-1,2,-2])[seat]*.56;
}
export function cabinSpot(seat){
  return [((seat%8)-3.5)*.83,seat<8?-.58:.58];
}
export function barOffset(seat){return seat===0?-.4:.4}

// Convert elapsed cable travel into horizontal distance along the surveyed slope.
export function barDistance(land,seconds){
  const line=tows[1];
  if(!land.barProfile){
    const times=[0];
    let last=land.height(...line.point(3));
    for(let i=4;i<=line.length;i++){
      const y=land.height(...line.point(i));
      times.push(times.at(-1)+Math.hypot(1,y-last)/3.6);last=y;
    }
    land.barProfile=times;
  }
  const times=land.barProfile;
  let lo=0,hi=times.length-1;
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(times[mid]<=seconds)lo=mid;else hi=mid;
  }
  return 3+lo+Math.max(0,(seconds-times[lo])/(times[hi]-times[lo]));
}

export function projectPassenger(land,s,ticket,now){
  const time=elapsed(ticket,now);
  if(time<0&&!['up','down'].includes(ticket.kind))return;
  if(ticket.kind==='bar'){
    const d=barDistance(land,time);
    if(d>=tows[1].length-6)return;
    [s.x,s.z]=tows[1].point(d,barOffset(ticket.seat));
    s.y=land.height(s.x,s.z);s.air=0;s.heading=tows[1].heading;
  }else if(ticket.kind.startsWith('chair')){
    const line=land.chairs[Number(ticket.kind.slice(5))],d=4+4.8*time;
    if(d>=line.length-1)return;
    const p=line.path(d),off=chairOffset(line,ticket.seat);
    s.x=p.x+off*Math.cos(p.h);s.z=p.z+off*Math.sin(p.h);
    s.y=p.y-3.6;s.air=0;s.heading=p.h;
  }else{
    if(time>301.5)return;
    const up=ticket.kind==='up',p=cabin(Math.max(.1,dwell+time),up?1:-1);
    const [x,z]=cabinSpot(ticket.seat);
    s.x=p.x+x;s.z=p.z+z;s.y=p.y-7.85;s.air=0;s.heading=up?-1.545:1.596;
  }
}
