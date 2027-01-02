import {barDistance,barOffset,elapsed} from './shared-lifts.js';
// OpenSkiMap / OpenStreetMap ways 8215630 and 8216568 (ODbL).
// LV95 metres relative to E2551000, N1118000, positive z south.
export const tows=[
  {name:'Ripaille 1',type:'Platter',points:[[1700.66,4248.06],[578.90,4605.67]]},
  {name:'Ripaille 2',type:'T-bar',points:[[1698,4243.39],[576.69,4599.84]]}
].map((line,id)=>{
  const [[x,z],[endX,endZ]]=line.points;
  const length=Math.hypot(endX-x,endZ-z),dx=(endX-x)/length,dz=(endZ-z)/length;
  const side=id?1:-1;
  function point(d,lateral=0){
    return [x+dx*d-dz*lateral,z+dz*d+dx*lateral];
  }
  const spans=Math.ceil(length/36),span=length/spans;
  const towers=Array.from({length:spans+1},(_,i)=>point(span*i,side*2));
  return {...line,id,length,point,side,span,towers,heading:Math.atan2(dx,-dz)};
});

export function pickup(s){
  if(s.chair||!['ski','board'].includes(s.sport)||s.air||s.fall||s.end||s.tow)return;
  let best=14,choice;
  for(const line of tows){
    const [x,z]=line.point(2),distance=Math.hypot(s.x-x,s.z-z);
    if(distance<best){best=distance;choice=line}
  }
  return choice;
}

export function hook(s,line){
  const [x,z]=line.point(3);
  const duration=Math.max(.75,Math.hypot(s.x-x,s.z-z)/4);
  s.tow={id:line.id,x:s.x,z:s.z,heading:s.heading,duration,time:0,d:3};
  Object.assign(s,{edge:0,skid:0,slip:0,brake:0,tuck:0,spinAngle:0,spinTime:0,
    switched:false,landing:0,boardLean:0,flat:0,plant:0,stroke:0,thrust:0,jumpUntil:-1});
}
export function unhook(s){
  s.tow=null;s.v=3.6;s.jumpHeld=true;
}
export function stepTow(land,s,dt){
  const m=s.tow,line=tows[m.id];
  m.time+=dt;s.t+=dt;
  const u=Math.min(1,m.time/m.duration),w=u*u*(3-2*u);
  const angle=line.heading-m.heading;
  s.heading=s.course=m.heading+w*Math.atan2(Math.sin(angle),Math.cos(angle));
  const [ax,az]=line.point(m.d),speed=3.6;
  if(m.ticket)m.d=barDistance(land,elapsed(m.ticket,m.clock()));
  else if(u===1){
    const y=land.height(...line.point(m.d+1));
    m.d+=speed*dt/Math.hypot(1,y-land.height(ax,az));
  }
  const [x,z]=line.point(m.d,m.ticket?barOffset(m.ticket.seat):0);
  s.x=s.safeX=m.x+(x-m.x)*w;s.z=s.safeZ=m.z+(z-m.z)*w;
  s.y=land.height(s.x,s.z);s.v=s.previousSpeed=speed;
  if(m.d>=line.length-6)unhook(s);
}
