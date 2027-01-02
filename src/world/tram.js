import {elapsed,cabinSpot} from './shared-lifts.js';
// LV95 station centres and two supports on OSM way 8216335.
// Heights are cable saddles. Sag and clearances are game approximations.
export const spans=[[5172,1046,4124,17],[3963,1528,4095,13],[3265,1936,4077,.5],[3217,1950,4075,0]];
export const length=1955, duration=300, dwell=8, half=duration+dwell;
export const valley={name:'Champéry',x:5148,z:4124,heading:90};
export function cable(d,lane){
  const x=5172-d;
  let i=0;
  while(i<2&&x<spans[i+1][0])i++;
  const [a,h,z,sag]=spans[i],[b,k,w]=spans[i+1],u=(a-x)/(a-b);
  return {x,y:h+(k-h)*u-4*sag*u*(1-u),z:z+(w-z)*u+4.6*lane,
    pitch:Math.atan((h-k+4*sag*(1-2*u))/(a-b))};
}
const clamp=u=>Math.min(1,Math.max(0,u));
export function cabin(t,lane){
  const phase=((t%half)+half)%half;
  const up=(Math.floor(t/half)%2===0)===(lane===1);
  const a=clamp((phase-dwell)/duration)*duration;
  const ramp=8,b=Math.min(a,duration-a);
  const u=(b<ramp?b*b/(2*ramp):b-ramp/2)/(duration-ramp);
  const d=length*((a<duration/2)===up?u:1-u);
  const p=cable(d,lane);
  return {...p,d,open:clamp(Math.min(phase,dwell-phase)/1.4)};
}
export function platform(s){
  if(s.tram||s.tow||s.chair||s.end||s.fall||s.air||!['ski','board'].includes(s.sport))return;
  if(Math.hypot(s.x-5172,s.z-4124)<34)return 'up';
  if(Math.hypot(s.x-3217,s.z-4075)<73)return 'down';
}
export function boardTram(land,s){
  const stop=platform(s);
  if(!stop)return false;
  const up=stop==='up',time=s.t+(s.tramOffset||0);
  // Calling a cabin skips the wait for the next docking.
  const n=Math.round(time/half);
  s.tramOffset=n*half+.1-s.t;
  s.tram={up,lane:(n%2===0)===up?1:-1,arrival:(n+1)*half,speed:1};
  Object.assign(s,{v:0,vy:0,slip:0,edge:0,skid:0,tuck:0,sip:0,drinkTime:0,spinAngle:0});
  stepTram(land,s,0);
  return true;
}
// The centre aisle leads through the back wall and down to the snow.
export function exitPath(up){
  const x=up?3217:5172,z=up?4075:4124,dir=up?-1:1;
  return {x,z,dir,deck:up?1942.15:1038.15,run:up?16:20};
}
export function stepTram(land,s,dt){
  const ride=s.tram;
  const before=[s.x,s.y+s.air,s.z];
  s.t+=dt;
  if(ride.exit!=null){
    ride.exit+=dt;
    const {x,z,dir,deck,run}=exitPath(ride.up);
    const dist=ride.exit*2.25,along=Math.min(run,Math.max(0,dist-4.6));
    const turn=clamp((dist-3.8)/1.6);
    s.heading=s.course=(ride.lane>0?0:-Math.PI)*(1-turn)+dir*Math.PI/2*turn;
    if(ride.lane<0&&!ride.up)s.heading=s.course=Math.PI*(1-turn)+Math.PI/2*turn;
    s.x=x+dir*along;
    const bend=clamp((along-8)/8);
    s.z=z+ride.lane*Math.max(0,4.6-dist)-(ride.up?0:3*bend*bend*(3-2*bend));
    if(ride.ticket)s.z+=clamp(along/4)*((ride.ticket.seat%5)-2)*.62;
    const ground=land.height(s.x,s.z);
    const end=land.height(x+dir*run,z-(ride.up?0:3));
    const floor=deck+(end-deck)*clamp((along-5)/(run-5));
    s.y=ground;s.air=Math.max(0,floor-ground);
    ride.velocity=Math.hypot(s.x-before[0],s.y+s.air-before[1],s.z-before[2])/dt;
    ride.stride=clamp((run-along)*2);
    ride.fit=clamp((dist-run-4.6)/7);
    if(ride.fit===1){
      Object.assign(s,{safeX:s.x,safeZ:s.z,air:0,tram:null,jumpHeld:true,v:0,previousSpeed:0});
    }
    return;
  }
  if(ride.ticket)s.tramOffset=Math.max(.1,dwell+elapsed(ride.ticket,ride.clock()))-s.t;
  else s.tramOffset+=dt*(ride.speed-1);
  const t=s.t+s.tramOffset,p=cabin(t,ride.lane);
  const [dx,dz]=ride.ticket?cabinSpot(ride.ticket.seat):[0,0];
  const settle=clamp((ride.arrival+1.5-t)/2);
  s.x=p.x+dx*settle;s.z=p.z+dz*settle;s.y=land.height(s.x,s.z);s.air=p.y-7.85-s.y;
  s.heading=s.course=ride.up?-1.545:1.596;
  ride.velocity=dt?Math.hypot(s.x-before[0],s.y+s.air-before[1],s.z-before[2])/(dt*ride.speed):0;
  ride.remaining=Math.max(0,ride.arrival-t);
  if(t>=ride.arrival+1.5){ride.exit=0;ride.speed=1}
}
