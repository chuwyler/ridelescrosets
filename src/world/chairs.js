import {chairOffset,elapsed} from './shared-lifts.js';
import {contains} from './footprint.js';

const speed=4.8, radius=2.7, arc=Math.PI*radius;
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};

// Replace closed terminal shells only where the open station needs clearance.
export function chairTerrain(features,height){
  const replaced=new Set(),chairs=[];
  const lifts=features.lifts.map(lift=>{
    if(lift.kind!=='chair_lift')return lift;
    const points=lift.points.map(p=>p.slice());
    for(const top of [false,true]){
      const p=points.at(top?-1:0),q=points.at(top?-2:1);
      const d=Math.hypot(q[0]-p[0],q[1]-p[1]);
      const shift=p[0]===0?20:top&&lift.name.startsWith('Cuboré')?13:0;
      for(let j=0;j<2;j++)p[j]=mix(p[j],q[j],shift/d);
      // Keep the small detached Cuboré hut beside the loading lane.
      features.roofs.forEach(({rings},i)=>{
        if(contains(rings,...p,5)&&features.roofs[i].id!==1022081670)replaced.add(i);
      });
    }
    const line=route(points,height,lift.name,chairs.length);
    chairs.push(line);
    return {...lift,points,chair:line};
  });
  const keep=(_,i)=>!replaced.has(i);
  return {lifts,chairs,buildings:features.buildings.filter(keep),roofs:features.roofs.filter(keep)};
}

function route(points,height,name,id){
  const nodes=[];
  let length=0;
  points.forEach(([x,z],i)=>{
    const prev=points[Math.max(0,i-1)],next=points[Math.min(i+1,points.length-1)];
    length+=Math.hypot(x-prev[0],z-prev[1]);
    const h=Math.atan2(next[0]-prev[0],prev[1]-next[1]);
    nodes.push({x,z,h,d:length,y:height(x,z)+11.25});
  });
  const loop=2*(length+arc),spacing=loop/Math.ceil(loop/38);
  function sample(d,side=1){
    let i=1;
    while(i<nodes.length-1&&nodes[i].d<d)i++;
    const a=nodes[i-1],b=nodes[i],t=(d-a.d)/(b.d-a.d);
    const h=a.h+t*Math.atan2(Math.sin(b.h-a.h),Math.cos(b.h-a.h));
    const x=mix(a.x,b.x,t)+side*radius*Math.cos(h),z=mix(a.z,b.z,t)+side*radius*Math.sin(h);
    const sag=Math.min(2.3,(b.d-a.d)*.012)*4*t*(1-t);
    return {x,z,h,y:mix(a.y,b.y,t)-sag};
  }
  for(const d of [0,length]){
    const n=d?nodes.at(-1):nodes[0],p=sample(d?length-4:4);
    n.y=height(p.x,p.z)+3.6;
  }
  // Level loading and exit lanes, then blend into the suspended spans.
  function path(d,side=1){
    const p=sample(d,side),edge=Math.min(d,length-d);
    const floor=height(p.x,p.z);
    p.y=mix(floor+3.6,Math.max(p.y,floor+6),ease((edge-5)/15));
    return p;
  }
  function carrier(phase){
    const d=((phase%loop)+loop)%loop;
    if(d<=length)return path(d);
    if(d>=length+arc&&d<=2*length+arc){
      const p=path(2*length+arc-d,-1);p.h+=Math.PI;return p;
    }
    const top=d<length+arc,n=top?nodes.at(-1):nodes[0];
    const angle=(d-(top?length:2*length+arc))/radius;
    const h=n.h+(top?0:Math.PI)-angle;
    const x=n.x+radius*Math.cos(h),z=n.z+radius*Math.sin(h);
    return {x,z,h,y:height(x,z)+3.6};
  }
  return {id,name,nodes,length,loop,spacing,path,carrier,load:path(4)};
}

export function boardChair(land,s){
  if(s.chair||s.air||s.fall||s.end||s.tow||!['ski','board'].includes(s.sport))return;
  for(const line of land.chairs){
    const {x,z,h}=line.load,dx=s.x-x,dz=s.z-z;
    if(Math.abs(dx)>6||Math.abs(dz)>6)continue;
    const along=dx*Math.sin(h)-dz*Math.cos(h),across=dx*Math.cos(h)+dz*Math.sin(h);
    if(Math.abs(across)>2.15||along>1.6||along< -4.7)continue;
    const ready=s.t+Math.max(.7,Math.hypot(dx,dz)/3);
    const index=Math.ceil((speed*ready-4)/line.spacing);
    s.chair={id:line.id,index,begin:s.t,ready,start:(4+index*line.spacing)/speed,x:s.x,z:s.z,h:s.heading};
    Object.assign(s,{v:0,edge:0,skid:0,slip:0,brake:0,tuck:0,spinAngle:0,spinTime:0,
      switched:false,landing:0,boardLean:0,flat:0,plant:0,stroke:0,thrust:0,jumpUntil:-1,
      stillTime:0,drinkTime:0,sip:0,sipReady:false,vy:0,compress:0});
    return true;
  }
}

export function stepChair(land,s,dt){
  const m=s.chair,line=land.chairs[m.id];
  s.t+=dt;
  if(m.ticket)m.start=s.t-elapsed(m.ticket,m.clock());
  const d=4+(s.t-m.start)*speed;
  const u=ease((s.t-m.begin)/(m.ready-m.begin));
  const p=d<4?line.load:line.path(Math.min(line.length,d));
  const off=m.ticket?chairOffset(line,m.ticket.seat)*ease((line.length-d-1)/4):0;
  s.x=mix(m.x,p.x+off*Math.cos(p.h),u);s.z=mix(m.z,p.z+off*Math.sin(p.h),u);
  s.heading=s.course=m.h+u*Math.atan2(Math.sin(p.h-m.h),Math.cos(p.h-m.h));
  s.y=land.height(s.x,s.z);
  s.air=Math.max(0,p.y-3.6-s.y)*(d<4?0:1);
  s.seated=ease((d-3.8)/1.6)*ease((line.length-d-2)/2.5);
  s.v=d<4?0:speed;
  if(d>=line.length-1){
    s.chair=null;s.air=s.seated=0;s.previousSpeed=s.v;
    s.safeX=s.x;s.safeZ=s.z;s.jumpHeld=true;
  }
}
export function chairPhase(t){return speed*t}
