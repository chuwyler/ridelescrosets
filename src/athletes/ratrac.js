import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export function makeRatrac(mount,shadow,sun,land){
  const root=new T.Group(),blade=new T.Group(),mill=new T.Group();
  mount.add(root);root.add(blade,mill);
  const red=0xe62516,black=0x20252b,steel=0x8596a4,gold=0xffae08,glass=0x214357;
  const mats=new Map();
  function material(color){
    if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:color===glass?.15:.54,metalness:color===steel?.54:.12}));
    return mats.get(color);
  }
  function part(parent,geo,color,x,y,z){
    const m=new T.Mesh(geo,material(color));
    m.position.set(x,y,z);parent.add(m);return m;
  }
  function box(parent,color,x,y,z,w,h,d,r=0){
    return part(parent,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),color,x,y,z);
  }
  function rod(parent,color,r,a,b){
    const u=new T.Vector3(...a),v=new T.Vector3(...b);
    const m=part(parent,new T.CylinderGeometry(r,r,u.distanceTo(v),10),color,...u.clone().lerp(v,.5).toArray());
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());
  }
  shadow(root,[0,1,-1.7],[0,1,1.7],1.05);
  box(root,black,0,.83,0,2.3,.78,4.65,.16);
  box(root,red,0,1.22,-.15,2.76,.38,4.58,.12);
  box(root,steel,0,1.45,1.33,2.52,.12,1.87);
  box(root,red,0,1.74,.33,2.18,.66,1.24,.14);
  box(root,black,0,1.69,.98,1.7,.45,.09);
  for(let j=0;j<5;j++)box(root,steel,0,1.53+.08*j,1.04,1.64,.024,.04);
  box(root,red,0,1.6,-1.33,2.37,.61,2.22,.13);
  box(root,glass,0,2.35,-1.27,2.26,1.22,2.02,.16);
  box(root,glass,0,2.34,-2.27,2.1,1.13,.14,.05).rotation.x=.14;
  box(root,red,0,2.99,-1.22,2.53,.21,2.35,.09);
  box(root,0xf1f6ff,0,3.1,-1.22,2.34,.083,2.17,.04);
  box(root,black,0,2.38,-.25,.06,1.1,.06);
  blade.position.z=-3.28;mill.position.z=3.06;
  for(let j=-2;j<=2;j++){
    const face=box(blade,steel,0,.72+j*.286,-.043*j*j,5.46,.32,.115);
    face.rotation.x=-.27*j;
  }
  box(blade,black,0,.075,-.21,5.6,.14,.17);
  box(blade,red,0,.86,.16,5.25,.25,.28);
  box(mill,black,0,.36,0,5.68,.36,.99,.12);
  box(mill,gold,0,.52,.1,5.58,.16,.78,.07);
  box(mill,steel,0,.12,.54,5.84,.16,.19);
  const belts=[];
  for(const side of [-1,1]){
    const x=side*1.36;
    box(root,black,x,.58,0,1.02,1.08,4.72,.48);
    shadow(root,[x,.5,-1.8],[x,.5,1.8],.56);
    for(let j=-2;j<=2;j++){
      for(const [offset,r,color] of [[.51,.4,steel],[.54,.175,black],[.57,.097,red]]){
        part(root,new T.CylinderGeometry(r,r,.064,20),color,x+side*offset,.56,j*.88).rotation.z=Math.PI/2;
      }
    }
    const belt=new T.InstancedMesh(new T.BoxGeometry(1.18,.094,.126),material(0x50585d),44);
    root.add(belt);belts.push(belt);
    for(const z of [-2.21,-1.01,-.32])box(root,red,side*1.108,2.39,z,.11,1.15,.1);
    box(root,black,side*1.14,1.95,-1.28,.1,.12,1.96);
    rod(root,black,.03,[x*.79,2.83,-2.1],[x*1.14,2.62,-2.19]);
    box(root,black,x*1.14,2.5,-2.19,.19,.38,.12,.05);
    for(const z of [-2.38,-.06]){
      box(root,black,.83*side,2.94,z,.58,.18,.12);
      box(root,0xfff5d3,.83*side,2.94,z+Math.sign(z+1)*.07,.48,.107,.055);
    }
    box(root,0xff2010,side*.97,1.27,2.1,.39,.13,.11);
    box(mill,gold,side*2.86,.44,.08,.09,.77,1.2,.045);
    box(blade,black,side*2.74,.69,-.17,.106,1.35,.46);
    rod(root,steel,.09,[side*.62,.82,1.8],[side*1.4,.45,3.13]);
    rod(root,black,.12,[side*.73,.69,-1.9],[side*1.58,.9,-3.16]);
    rod(root,black,.047,[side*1.14,1.55,1.04],[side*1.14,1.55,2.13]);
  }
  material(0xfff5d3).emissive.setHex(0xffefc4);
  material(0xff2010).emissive.setHex(0xe20a04);
  const beacon=part(root,new T.CylinderGeometry(.105,.133,.194,14),0xff8900,.88,3.23,-.78);
  const cleat=new T.Object3D();
  return s=>{
    const a=Math.sin(s.heading),b=Math.cos(s.heading);
    const {gx,gz}=land.slope(s.x,s.z,2.4);
    root.rotation.set(Math.atan(gx*a-gz*b),0,Math.atan(gx*b+gz*a));
    const ground=offset=>land.height(s.x-offset*a,s.z+offset*b)-s.y+offset*Math.sin(root.rotation.x);
    blade.position.y=ground(-3.28)+.68*(1-(s.lift||0));
    mill.position.y=ground(3.06);
    beacon.material.emissive.setHex(0xff7200);
    beacon.material.emissiveIntensity=.3+2*Math.max(0,Math.sin(10*s.t))**5;
    const half=3.6+.53*Math.PI;
    belts.forEach((belt,j)=>{
      for(let i=0;i<44;i++){
        const u=T.MathUtils.euclideanModulo(2*half*i/44+(s.trackTravel||0)+(2*j-1)*s.heading*1.36,2*half);
        const t=u%half,side=u<half?1:-1,angle=Math.max(0,t-3.6)/.53;
        cleat.position.set((2*j-1)*1.36,.58-side*.53*Math.cos(angle),side*(Math.min(t,3.6)-1.8+.53*Math.sin(angle)));
        cleat.rotation.x=-angle;cleat.updateMatrix();belt.setMatrixAt(i,cleat.matrix);
      }
      belt.instanceMatrix.needsUpdate=true;
    });
  };
}
