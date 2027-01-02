import {snowboardHardware} from './board.js';
import * as T from 'three';
import {makeAthlete} from './rider.js';
import {fitHelmet} from '../rendering/helmet-fit.mjs';

export function makeWalker(mount,shadow,sun,land,gear){
  const {root,body,head,limbs,box,align,mesh,group}=makeAthlete(mount,shadow,sun,false,false,true);
  head.children.find(m=>m.material.color.getHex()===0xd84a04).material.userData.finish='visor';
  fitHelmet(mount);
  const v=(...args)=>new T.Vector3(...args);
  const board=gear==='board'?group(root):null;
  if(board){
    snowboardHardware(board,mesh,group,shadow);
  }
  const luggage=gear?null:group(root);
  let carriedBoard,carriedSkis;
  if(luggage){
    carriedBoard=group(luggage);carriedSkis=group(luggage);
    const boots=snowboardHardware(carriedBoard,mesh,group);
    for(const boot of boots.values())boot.visible=false;
    for(const d of [-1,1]){
      box(carriedSkis,0x17283b,d*.15,0,0,.12,.04,1.7);
      box(carriedSkis,0xff8400,d*.15,.025,-.86,.12,.05,.18).rotation.x=.32;
      for(const k of [-1,1])box(carriedSkis,0x485969,d*.15,.06,k*.16,.105,.07,.09);
    }
  }
  const sides=[-1,1].map(d=>{
    const l=limbs(d),boot=board?null:box(root,0x17212a,0,0,0,.17,.16,.31,.045);
    if(gear==='ski'){
      box(boot,0x17283b,0,-.086,0,.12,.035,1.71);
      box(boot,0xff8400,0,-.055,-.86,.12,.04,.18).rotation.x=.32;
    }
    for(const part of [l.shin,l.thigh,l.knee]){
      part.material=part.material.clone();part.material.color.setHex(0xff8400);part.material.name="pants";
    }
    return (s,w,t,stride,phase)=>{
      const z=d*.29*stride*Math.sin(phase),x=d*.15;
      const c=Math.cos(s.heading),a=Math.sin(s.heading);
      const y=gear||s.tram||s.cab||s.transfer?0:land.height(s.x+x*c-z*a,s.z+x*a+z*c)-s.y;
      boot?.position.set(x,.09+y+.14*stride*Math.max(0,d*Math.cos(phase)),z-.05);
      if(s.tram){
        const f=s.tram.fit||0,step=T.MathUtils.smoothstep(f,d<0?.24:.55,d<0?.48:.8);
        boot.position.y+=.14*Math.sin(step*Math.PI)+.04*step;
        if(s.sport==='board'){
          boot.position.lerp(v(0,boot.position.y,d*.28),step);
          boot.rotation.y=step*(-Math.PI/2-d*.265);
        }else boot.rotation.y=0;
      }else if(boot)boot.rotation.y=0;
      if(s.transfer){
        const {progress:t,side,cat}=s.transfer;
        const ease=(a,b)=>T.MathUtils.smoothstep(t,a,b);
        if(cat){
          const lift=d===side?.32:.45;
          boot.position.y+=.28*Math.sin(Math.PI*ease(lift,lift+.24));
          boot.position.x+=d*.13*Math.sin(Math.PI*ease(.24,.68));
        }else{
          const far=d!==side,f=ease(.12,.52);
          boot.position.x+=d*.17*(1-f);
          boot.position.z+=far?.38*Math.sin(Math.PI*f):0;
          boot.position.y+=far?.62*Math.sin(Math.PI*f):.09*Math.sin(Math.PI*ease(.46,.68));
        }
      }
      if(gear&&!board)boot.position.set(d*.16,.115,-.05-.42*s.seated);
      const hip=body.position.clone().add(v(.115*d,0,0));
      const ankle=board?board.position.clone().add(v(0,.157,d*.282)):boot.position.clone().add(v(0,.04,.05));
      l.knee.position.lerpVectors(ankle,hip,.5).z-=.105+.07*w;
      align(l.shin,ankle,l.knee.position);align(l.thigh,l.knee.position,hip);
      if(gear){
        l.knee.position.z=-.15-.29*s.seated+(board?d*.14:0);
        l.knee.position.y=.5+.11*s.seated;
        align(l.shin,ankle,l.knee.position);align(l.thigh,l.knee.position,hip);
      }
      const sh=v(.19*d,.42,0).applyQuaternion(body.quaternion).add(body.position);
      const hand=l.glove.position.copy(sh).add(v(.065*d,-.55,-.05-z));
      const elbow=v(.11*d,-.28,.04-z*.5).add(sh);
      if(s.transfer){
        const {progress:t,side,cat}=s.transfer;
        const grip=1-T.MathUtils.smoothstep(.32,.64,t);
        hand.lerp(v(d*.32,cat?1.02:.75,cat?-.31:-.46),grip);
        elbow.lerp(v(d*.347,cat?.82:.69,-.12),grip);
        if(cat&&d===side)hand.x+=.19*s.transfer.door;
      }
      if(gear)hand.lerp(v(.23*d,.72,-.34),s.seated);
      if(s.tram){
        const f=s.tram.fit||0;
        const reach=Math.sin(Math.PI*T.MathUtils.smoothstep(f,d<0?.13:.43,d<0?.66:.99));
        if(d>0)hand.lerp(v(.39,.83,-.1),1-T.MathUtils.smoothstep(f,0,.34));
        hand.lerp(boot.position.clone().add(v(.02,.08,0)),reach);
        elbow.lerp(sh.clone().lerp(hand,.48).add(v(.09*d,0,-.14)),reach);
      }
      const raise=w||(d>0?s.fist||0:0);
      hand.lerp(sh.clone().add(v(.2*d,.46+.09*Math.cos(t+d*.65),-.1)),raise);
      elbow.lerp(sh.clone().add(v(.28*d,.17,.04)),raise);
      align(l.upper,sh,elbow);align(l.sleeve,elbow,hand);
      l.cuff.position.lerpVectors(elbow,hand,.84);
    };
  });
  return s=>{
    const w=s.dance||0,t=s.beat||0,stride=gear?0:s.tram?s.tram.stride||0:s.transfer?.stride??(s.cab?0:Math.min(1,s.v)),phase=s.tram?(s.tram.exit||0)*9:s.transfer?.phase??s.travel*5;
    body.position.set(.065*w*Math.sin(t),.91-.09*w*Math.abs(Math.sin(t))+.036*stride*Math.cos(2*phase),0);
    body.rotation.set(-.1,.17*w*Math.sin(t),-.17*w*Math.cos(t));
    if(s.transfer){
      const {progress:t,cat,side}=s.transfer;
      const crouch=1-T.MathUtils.smoothstep(cat?.34:0,cat?.67:.22,t);
      body.position.y-=(cat?.29:.411)*crouch;
      body.rotation.x-=.34*(1-T.MathUtils.smoothstep(.31,.66,t));
      body.rotation.z=-side*.19*Math.sin(Math.PI*T.MathUtils.smoothstep(0,.64,t));
    }
    if(gear){
      body.position.y=.91-.285*s.seated;
      if(board)board.position.set(-.18*s.seated,.005,-.36*s.seated);
    }
    if(luggage){
      luggage.visible=!!s.tram;
      if(s.tram){
        const f=s.tram.fit||0,u=T.MathUtils.smoothstep(f,0,.28);
        carriedBoard.visible=s.sport==='board';carriedSkis.visible=!carriedBoard.visible;
        luggage.position.set(.4*(1-u),.99-.95*u,-.08*(1-u));
        luggage.rotation.x=(1-u)*1.48;
        const bend=T.MathUtils.smoothstep(f,0,.26)*(1-T.MathUtils.smoothstep(f,.82,1));
        body.position.y-=.36*bend;body.rotation.x-=1.05*bend;
      }
    }
    head.rotation.x=.12*w*Math.sin(t);
    for(const update of sides)update(s,w,t,stride,phase);
  };
}
