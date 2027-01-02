import {move} from './physics.js';

// Sparse edits live with the loaded mountain, across restarts and equipment choices.
export function snowWorks(land){
  const tracks=[],snow=new Map(),dirty=new Set(),baseSnow=new Map();
  const original=land.packed,grid=land.expanded??land.dem;
  const side=Math.sqrt(grid.length),pad=side-3000;
  land.packed=(x,z)=>Math.max(original(x,z),snow.has(((z+pad)>>1)*side+((x+pad)>>1))?1:0);
  function patch(x,z,r,visit){
    x+=pad;z+=pad;
    for(let j=Math.max(0,Math.floor((z-r)/2));j<=Math.min(side-1,(z+r)>>1);j++)
      for(let i=Math.max(0,Math.floor((x-r)/2));i<=Math.min(side-1,(x+r)>>1);i++)
        visit(j*side+i,2*i+1-x,2*j+1-z);
  }
  function stamp(s){
    const {x,z,heading}=s,c=Math.cos(heading),d=Math.sin(heading);
    if(!s.pass)tracks.push(s.pass=[]);
    s.pass.push([x,z]);
    land.onGroom?.(s.pass);
    patch(x,z,5,(i,u,v)=>{
      if(u*u+v*v>22.5)return;
      snow.set(i,heading);
      land.printSnow?.(i,heading);
    });
    // Remove only the moving load. Released mounds remain in the DEM.
    if(!s.blade||s.reverse||!s.advance){s.load=0;s.pile=null;return}
    if(s.pile)for(const [i,n] of s.pile){grid[i]-=n;dirty.add(i)}
    s.load=Math.min(2.6,(s.load||0)+.13*s.advance);
    s.pile=[];
    // Distribute the extra half-load over the same footprint. Carry half
    // decimetres across cells so rounding affects the whole pile only once.
    let remainder=.5;
    patch(x+7.5*d,z-7.5*c,9,(i,u,v)=>{
      const cross=(u*c+v*d)/6.45,along=(u*d-v*c)/5.55;
      const n=Math.round(10*s.load*Math.max(0,1-cross*cross-along*along)**2);
      if(!n)return;
      const base=grid[i];
      if(!baseSnow.has(i))baseSnow.set(i,base);
      const desired=1.5*n+remainder;
      remainder=desired-Math.floor(desired);
      const added=Math.min(Math.floor(desired),baseSnow.get(i)+60-base);
      grid[i]+=added;s.pile.push([i,added]);dirty.add(i);
    });
  }
  function reset(){
    for(const [i,y] of baseSnow){grid[i]=y;dirty.add(i)}
    for(const i of snow.keys())land.printSnow?.(i,null);
    baseSnow.clear();tracks.length=0;snow.clear();land.clearGroom?.();
  }
  return {stamp,tracks,snow,dirty,reset};
}

export function stepRatrac(land,area,s,input,dt){
  const works=land.works??=snowWorks(land);
  s.t+=dt;
  if(s.toggleBlade||(input.jump&&!s.jumpHeld)){
    s.toggleBlade=false;
    s.blade=!s.blade;
    s.pile=null;s.load=0;s.advance=0;
  }
  s.jumpHeld=!!input.jump;
  s.lift=(s.lift||0)+(Number(!!s.blade)-(s.lift||0))*(1-Math.exp(-5*dt));
  const demand=input.brake?-1:input.tuck?1:0;
  const {gx,gz}=land.slope(s.x,s.z,2);
  const grade=gx*Math.sin(s.heading)-gz*Math.cos(s.heading);
  const speed=s.reverse?-s.v:s.v;
  const target=demand*(demand<0?3.4:s.blade?4.2:6.8)/(1+Math.max(0,grade*demand)*.65);
  const rate=dt*(speed*demand<=0?4.6:2.5);
  const next=s.recoil>0?0:speed+Math.max(-rate,Math.min(rate,target-speed));
  s.recoil=Math.max(0,(s.recoil||0)-dt);
  s.reverse=next<0;s.v=Math.abs(next);
  s.edge+=(input.turn-s.edge)*(1-Math.exp(-6*dt));
  const yaw=s.edge*(s.reverse?-1:1)*.85/(1+.12*s.v);
  s.heading+=yaw*dt;s.course=s.heading;
  s.throttle=Math.max(Math.abs(yaw),demand?.8:0);
  const distance=dt*next/Math.hypot(1,grade);
  const before=s.travel;
  move(land,area,s,distance*Math.sin(s.heading),-distance*Math.cos(s.heading),s.y,false);
  if(s.end&&s.end!=='Area boundary'){
    s.end='';s.objectHits=(s.objectHits||0)+1;s.v=0;s.recoil=.5;
  }
  const step=s.travel-before;
  s.trackTravel=(s.trackTravel||0)+(s.reverse?-step:step);
  s.advance=(s.advance||0)+step;
  if(s.advance>=.55){
    works.stamp(s);s.advance=0;
  }
}
