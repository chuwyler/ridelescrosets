import {detailedCarriers} from "./carrier.js";
import * as T from 'three';
import {chairPhase} from '../world/chairs.js';

export function chairScene(scene,land){
  const steel=0x647685,dark=0x192b3c,blue=0x176897,snow=0xeaf4ff,green=0x3ddb95;
  const wideScale=new T.Vector3(1.6,1,1);
  const frame=new T.Object3D(),part=new T.Object3D();
  function batch(limit){
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),limit);
    mesh.count=0;mesh.frustumCulled=false;scene.add(mesh);
    function box(color,x,y,z,w,h,d,tilt=0,roll=0){
      part.position.set(x,y,z);part.rotation.set(tilt,0,roll);part.scale.set(w,h,d);part.updateMatrix();
      mesh.setMatrixAt(mesh.count,part.matrix.premultiply(frame.matrix));
      mesh.setColorAt(mesh.count++,new T.Color(color));
    }
    return {mesh,box};
  }
  const fixed=batch(land.chairs.length*448),{box}=fixed;
  const close=detailedCarriers(scene,land.chairs.reduce((n,l)=>n+Math.round(l.loop/l.spacing),0));
  const eight=detailedCarriers(scene,land.chairs.filter(l=>l.name==="Crosets").reduce((n,l)=>n+Math.round(l.loop/l.spacing),0),8);
  const seats=batch(land.chairs.reduce((n,l)=>n+Math.round(l.loop/l.spacing)*16,0));
  function place({x,y,z,h}){
    frame.position.set(x,y,z);frame.rotation.y=-h;frame.updateMatrix();
  }
  for(const line of land.chairs)for(const top of [false,true]){
    const n=top?line.nodes.at(-1):line.nodes[0];
    place(n);
    const sign=top?-1:1;
    const extra=line.name==="Crosets"?1.2:0;
    // Curved blue glazing wraps over both shoulders of the white terminal.
    const half=5.45+extra/2,radius=1.94,core=half-radius;
    box(snow,0,.32,0,half*2,.61,15);
    box(blue,0,.68,0,half*2+.04,.15,15.05);
    box(dark,0,1.61,0,core*2,1.84,14.84);
    box(snow,0,2.69,0,core*2+.1,.19,15);
    for(const side of [-1,1]){
      box(snow,0,1.6,side*7.46,core*2,1.95,.16);
      for(let i=0;i<8;i++){
        const t=(i+.5)*Math.PI/16;
        const x=side*(core+radius*Math.cos(t)),y=.74+radius*Math.sin(t);
        box(i<4?0x162c53:0x28497a,x,y,0,.13,.4,14.6,0,side*t);
        for(const end of [-1,1]){
          box(snow,x,y,end*7.31,.22,.41,.48,0,side*t);
          const width=radius*Math.cos(t);
          box(snow,side*(core+width/2),y,end*7.43,width,.39,.14);
        }
      }
      for(let k=-6;k<=6;k++){
        for(let i=0;i<4;i++){
          const t=(i+.5)*Math.PI/8;
          box(steel,side*(core+2*Math.cos(t)),.74+2*Math.sin(t),k,.07,.81,.066,0,side*t);
        }
      }
    }
    box(steel,0,-.05,0,5.6,.2,5.6);
    for(const side of [-1,1]){
      const x=side*(5.04+extra/2);
      for(const z of [-3.7,3.7]){
        box(steel,x,-3,z,.34,6,.34);
        box(blue,x,-3.5,z,.55,2.7,.55);
      }
      box(0x345367,x,-1,0,.2,2,7.6);
      box(snow,x,-2,0,.28,.14,7.7);
      box(side===1?green:0xea4933,side*2.7,-.07,sign*7.55,3.8,.15,.16);
    }
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#132a40';ctx.fillRect(0,0,1024,128);
    ctx.font='bold 64px sans-serif';ctx.fillStyle='white';ctx.textAlign='center';
    ctx.fillText(line.name.toUpperCase(),312,86,590);
    ctx.fillStyle='#51eba4';ctx.fillText(top?'EXIT ↑':'BOARD ↑',790,86);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const label=new T.Mesh(new T.BoxGeometry(6.9,1.48,.08),new T.MeshBasicMaterial({map}));
    label.position.set(0,1.61,7.59).applyMatrix4(frame.matrix);label.rotation.y=-n.h;scene.add(label);
    const back=label.clone();
    back.position.set(0,1.61,-7.59).applyMatrix4(frame.matrix);back.rotation.y+=Math.PI;scene.add(back);
    if(!top){
      for(const offset of [-1.65,1.65]){
        for(let j=0;j<8;j++){
          const p=line.path(3.8-j*1.2,1+offset/2.7);
          place({...p,y:land.height(p.x,p.z)});
          box(green,0,0,0,.12,.13,1.24);
        }
      }
    }
  }
  return s=>{
    const mesh=seats.mesh;mesh.count=0;
    for(const line of land.chairs){
      const count=Math.round(line.loop/line.spacing);
      const local=s.chair?.id===line.id?s.chair:null;
      const ticket=local?.ticket??[...land.room?.players.values()??[]].find(r=>r.to.ticket?.kind==='chair'+line.id)?.to.ticket;
      const anchor=ticket?4+chairPhase(land.room.clock()-ticket.depart):chairPhase(s.t||0);
      const shift=((anchor%line.spacing)+line.spacing)%line.spacing;
      for(let i=0;i<count;i++){
        const phase=i*line.spacing+shift;
        const p=line.carrier(phase);
        if((p.x-s.x)**2+(p.z-s.z)**2>550**2)continue;
        place(p);
        const wide=line.name==="Crosets";
        if((p.x-s.x)**2+(p.z-s.z)**2<65**2){
          const clearance=Math.min(phase,line.length-phase);
          (wide?eight:close).place(frame.matrix,1-T.MathUtils.smoothstep(clearance,8,18));
          continue;
        }
        if(wide)frame.matrix.scale(wideScale);
        const b=seats.box;
        b(steel,0,-.04,0,.21,.16,.54);
        b(steel,0,-.54,.18,.085,1.1,.085,-.33);
        b(steel,0,-1.03,.35,2.96,.09,.09);
        for(const x of [-1.44,1.44])b(steel,x,-2.07,.35,.082,2.14,.082);
        b(dark,0,-3.14,.02,2.98,.14,.61);
        b(0x242b33,0,-2.78,.29,2.92,.61,.13,.11);
        b(steel,0,-2.51,.36,2.86,.055,.036);
        if(wide)for(let k=0;k<8;k++)b(dark,(k-3.5)*.35,-2.79,.205,.336,.49,.08,.11);
        else for(const x of [-1.08,-.36,.36,1.08])b(dark,x,-2.79,.205,.68,.49,.08,.11);
      }
    }
    close.finish();eight.finish();
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  };
}
