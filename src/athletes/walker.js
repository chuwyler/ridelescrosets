import * as T from 'three';
import {makeAthlete} from './rider.js';
import {fitHelmet} from '../rendering/helmet-fit.mjs';

export function makeWalker(mount,shadow,sun,land){
  const {root,body,head,limbs,box,align}=makeAthlete(mount,shadow,sun,false,false,true);
  head.children.find(m=>m.material.color.getHex()===0xd84a04).material.userData.finish='visor';
  fitHelmet(mount);
  const v=(...args)=>new T.Vector3(...args);
  const sides=[-1,1].map(d=>{
    const l=limbs(d),boot=box(root,0x17212a,0,0,0,.17,.16,.31,.045);
    for(const part of [l.shin,l.thigh,l.knee]){
      part.material=part.material.clone();part.material.color.setHex(0xff8400);
    }
    return (s,w,t,stride,phase)=>{
      const z=d*.29*stride*Math.sin(phase),x=d*.15;
      const c=Math.cos(s.heading),a=Math.sin(s.heading);
      const y=s.cab?0:land.height(s.x+x*c-z*a,s.z+x*a+z*c)-s.y;
      boot.position.set(x,.09+y+.14*stride*Math.max(0,d*Math.cos(phase)),z-.05);
      const hip=body.position.clone().add(v(.115*d,0,0));
      const ankle=boot.position.clone().add(v(0,.04,.05));
      l.knee.position.lerpVectors(ankle,hip,.5).z-=.105+.07*w;
      align(l.shin,ankle,l.knee.position);align(l.thigh,l.knee.position,hip);
      const sh=v(.19*d,.42,0).applyQuaternion(body.quaternion).add(body.position);
      const hand=l.glove.position.copy(sh).add(v(.065*d,-.55,-.05-z));
      const elbow=v(.11*d,-.28,.04-z*.5).add(sh);
      const raise=w||(d>0?s.fist||0:0);
      hand.lerp(sh.clone().add(v(.2*d,.46+.09*Math.cos(t+d*.65),-.1)),raise);
      elbow.lerp(sh.clone().add(v(.28*d,.17,.04)),raise);
      align(l.upper,sh,elbow);align(l.sleeve,elbow,hand);
      l.cuff.position.lerpVectors(elbow,hand,.84);
    };
  });
  return s=>{
    const w=s.dance||0,t=s.beat||0,stride=s.cab?0:Math.min(1,s.v),phase=s.travel*5;
    body.position.set(.065*w*Math.sin(t),.91-.09*w*Math.abs(Math.sin(t))+.036*stride*Math.cos(2*phase),0);
    body.rotation.set(-.1,.17*w*Math.sin(t),-.17*w*Math.cos(t));
    head.rotation.x=.12*w*Math.sin(t);
    for(const update of sides)update(s,w,t,stride,phase);
  };
}
