import {start,move} from './physics.js';

export function vehicleClearance(p,x,z){
  const c=Math.cos(p.heading),d=Math.sin(p.heading),dx=x-p.x,dz=z-p.z;
  const u=Math.abs(c*dx+d*dz),v=Math.abs(d*dx-c*dz);
  const cat=p.sport==='ratrac';
  return Math.hypot(Math.max(0,u-(cat?4.41:.7)),Math.max(0,v-(cat?5.4:1.7)));
}

export function toggleVehicle(land,s){
  const p=s.parked;
  if(p){
    if(vehicleClearance(p,s.x,s.z)>2)return 'Move closer to the vehicle';
    return {...p,t:s.t,travel:s.travel,descent:s.descent,top:s.top,dance:s.dance,beat:s.beat};
  }
  if(s.air||s.v>.55)return 'Stop on the snow to get off';
  for(const angle of [Math.PI/2,-Math.PI/2]){
    const r=s.sport==='ratrac'?6:2.4;
    const x=s.x+r*Math.sin(s.heading+angle),z=s.z-r*Math.cos(s.heading+angle);
    if(x< -499||z< -499||x>6499||z>6499||land.obstacle(x,z)||land.sweep(s.x,s.z,x-s.x,z-s.z,0,0,true))continue;
    const parked={...s,v:0,flat:0,throttle:0,edge:0,reverse:false,dance:0,empty:true};
    return {...start(land,{x,z,heading:s.heading}),sport:'foot',parked,
      t:s.t,travel:s.travel,descent:s.descent,top:s.top,hour:s.hour,date:s.date,jacket:s.jacket,dance:s.dance,beat:s.beat};
  }
  return 'Find a clear spot to get off';
}

export function walk(land,area,s,input,dt){
  s.t+=dt;
  s.heading+=input.turn*2.35*dt;s.course=s.heading;
  const speed=input.tuck?2.4:input.brake?-1.5:0;
  const dx=speed*dt*Math.sin(s.heading),dz=-speed*dt*Math.cos(s.heading);
  s.v=0;
  if(!speed||vehicleClearance(s.parked,s.x+dx,s.z+dz)<.32)return;
  const before=s.travel;
  move(land,area,s,dx,dz,s.y,false);
  s.end='';s.v=(s.travel-before)/dt;
}

// Both directions follow the same path. Keep the vehicle stationary and
// the pedestrian rig active until both boots have reached their destination.
export function beginTransfer(land,s){
  const next=toggleVehicle(land,s);
  if(typeof next==='string')return next;
  const foot=s.parked?s:next,p=foot.parked;
  const a=Math.sin(p.heading),c=Math.cos(p.heading);
  const x=(foot.x-p.x)*c+(foot.z-p.z)*a,z=-(foot.x-p.x)*a+(foot.z-p.z)*c;
  const cat=p.sport==='ratrac',side=x<0?-1:1;
  if(Math.abs(x)<(cat?4.5:1)||Math.abs(z)>(cat?3.9:1.4))return 'Stand beside the vehicle';
  const transfer={cat,side,x,z,heading:foot.heading,age:0,duration:cat?3.8:2.7,enter:!!s.parked,next};
  const state={...foot,transfer,v:0,dance:0,fist:0};
  advanceTransfer(land,state,0);
  return state;
}

export function advanceTransfer(land,s,dt){
  const m=s.transfer,p=s.parked;
  m.age+=dt;
  if(m.age>=m.duration)return {...m.next,empty:false,t:s.t+dt,dance:0};
  s.t+=dt;
  const t=m.progress=m.enter?1-m.age/m.duration:m.age/m.duration;
  const smooth=(a,b)=>{const f=Math.max(0,Math.min(1,(t-a)/(b-a)));return f*f*(3-2*f)};
  const {side,cat}=m,a=Math.sin(p.heading),c=Math.cos(p.heading);
  m.door=smooth(.04,.26)*(1-smooth(.61,.9));
  const walk=smooth(cat?.65:.59,1);
  const u=side*(cat?1.5*(.53+.93*smooth(.18,.42)+.95*smooth(.41,.68)):.32*smooth(0,.25)+.6*smooth(.35,.65));
  const x=u+(m.x-u)*walk,z=cat?-1.605+(m.z+1.605)*walk:.19*(1-smooth(.28,.66))+m.z*walk;
  s.x=p.x+c*x-a*z;s.z=p.z+a*x+c*z;
  const {gx,gz}=land.slope(p.x,p.z,cat?3.6:1.45);
  const deck=p.y+gx*(s.x-p.x)+gz*(s.z-p.z);
  const ground=land.height(s.x,s.z);
  const height=cat?1.5*(1.42-.22*smooth(.26,.43)-.58*smooth(.43,.55)):.32;
  s.y=deck+height+(ground-deck-height)*smooth(cat?.54:.39,cat?.68:.64);
  const turn=Math.atan2(Math.sin(m.heading-p.heading),Math.cos(m.heading-p.heading));
  s.heading=p.heading+side*1.45*smooth(cat?.16:.36,.66)*(1-smooth(.84,1))+turn*smooth(.84,1);
  s.course=s.heading;
  m.stride=Math.sin(Math.PI*walk);m.phase=walk*4*Math.PI;
  return s;
}
