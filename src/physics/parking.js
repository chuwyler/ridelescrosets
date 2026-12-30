import {start,move} from './physics.js';

export function vehicleClearance(p,x,z){
  const c=Math.cos(p.heading),d=Math.sin(p.heading),dx=x-p.x,dz=z-p.z;
  const u=Math.abs(c*dx+d*dz),v=Math.abs(d*dx-c*dz);
  const cat=p.sport==='ratrac';
  return Math.hypot(Math.max(0,u-(cat?2.94:.7)),Math.max(0,v-(cat?3.6:1.7)));
}

export function toggleVehicle(land,s){
  const p=s.parked;
  if(p){
    if(vehicleClearance(p,s.x,s.z)>2)return 'Move closer to the vehicle';
    return {...p,t:s.t,travel:s.travel,descent:s.descent,top:s.top,dance:s.dance,beat:s.beat};
  }
  if(s.air||s.v>.55)return 'Stop on the snow to get off';
  for(const angle of [Math.PI/2,-Math.PI/2,Math.PI,0]){
    const r=s.sport==='ratrac'?4.7:2.4;
    const x=s.x+r*Math.sin(s.heading+angle),z=s.z-r*Math.cos(s.heading+angle);
    if(x<1||z<1||x>5999||z>5999||land.obstacle(x,z)||land.sweep(s.x,s.z,x-s.x,z-s.z,0,0,true))continue;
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
