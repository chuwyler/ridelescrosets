import {move} from './physics.js';
import {clamp} from '../world/terrain.js';

// Keep speed unsigned for the camera and HUD. The track changes direction
// only after braking to rest and holding the reverse control.
export function stepSled(land,area,s,input,dt){
  s.t+=dt;
  s.trackTravel=(s.trackTravel||0)+(s.reverse?-1:1)*s.v*dt;
  const brake=!!input.brake,gas=!!input.tuck&&!brake,lock=!!(input.jump||input.descend);
  s.reverseTime=brake&&!s.air&&s.v<.1?(s.reverseTime||0)+dt:0;
  if(s.reverseTime>.36)s.reverse=true;
  if(!brake&&s.v<.1)s.reverse=false;
  const dir=s.reverse?-1:1;
  const drive=(s.reverse?brake:gas)&&!lock&&!s.recoil;
  s.throttle=drive?1:0;
  s.brake=Number(lock||(s.reverse?!brake:brake));
  s.edge+=(input.turn-s.edge)*(1-Math.exp(-10*dt));
  s.landing*=Math.exp(-6*dt);
  const {gx,gz}=land.slope(s.x,s.z,1.4);
  const pack=land.packed(s.x,s.z);
  const grade=gx*Math.sin(s.course)-gz*Math.cos(s.course);
  if(!s.air){
    const traction=.83+.17*pack;
    const torque=drive?(s.reverse?5:11)*traction:0;
    const drag=(drive?.65:2.9)+.011*s.v*s.v+10*s.brake;
    const gravity=9.81*grade*dir/Math.hypot(1,grade);
    s.v=clamp(s.v+dt*(torque-drag-gravity),0,s.reverse?5:38);
    if(!drive&&s.v<.12)s.v=0;
    const yaw=dir*s.edge*Math.min(s.v*.38,1.65,20/(s.v+1))*(lock?1.5:1);
    s.heading+=dt*yaw;
    s.slip=clamp((s.heading-s.course)*Math.exp(-dt*(lock?1.6:7*traction)),-.92,.92);
    s.course=s.heading-s.slip;
    s.flat=s.v/Math.hypot(1,grade);
    s.vy=dir*s.flat*grade;
  }
  s.skid=Math.abs(s.slip);
  s.compress=s.landing+.16*s.skid;
  const dx=dir*s.flat*dt*Math.sin(s.course),dz=-dir*s.flat*dt*Math.cos(s.course);
  const altitude=s.y+s.air+dt*(s.vy-4.905*dt);
  const airborne=s.air>0||s.flat>6&&altitude>land.height(s.x+dx,s.z+dz)+.014;
  move(land,area,s,dx,dz,altitude,airborne);
  s.vy-=9.81*dt;
  if(airborne&&!s.air)s.landing=clamp((dir*s.flat*grade-s.vy)/9,0,1);
  s.recoil=Math.max(0,(s.recoil||0)-dt);
  if(s.end&&s.end!=='Area boundary'){
    s.objectHits=(s.objectHits||0)+1;
    s.end='';s.v=s.flat=s.air=s.vy=0;
    s.recoil=.4;s.throttle=0;
    // Back out along the last clear segment, leaving room to steer.
    s.x=s.safeX;s.z=s.safeZ;s.y=land.height(s.x,s.z);
  }else if(!s.air&&Math.hypot(s.x-s.safeX,s.z-s.safeZ)>1.8){
    s.safeX=s.x;s.safeZ=s.z;
  }
}
