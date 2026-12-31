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
export function stepTram(land,s,dt){
  const ride=s.tram;
  s.t+=dt;
  s.tramOffset+=dt*(ride.speed-1);
  const t=s.t+s.tramOffset,p=cabin(t,ride.lane);
  s.x=p.x;s.z=p.z;s.y=land.height(p.x,p.z);s.air=p.y-7.9-s.y;
  s.heading=s.course=ride.up?-1.545:1.596;
  ride.remaining=Math.max(0,ride.arrival-t);
  if(t>=ride.arrival+2){
    const {x,z,heading}=ride.up?{x:3150,z:4067,heading:270}:{...valley,heading:270};
    Object.assign(s,{x,z,y:land.height(x,z),safeX:x,safeZ:z,air:0,heading:heading*Math.PI/180,course:heading*Math.PI/180,tram:null,jumpHeld:true});
  }
}
