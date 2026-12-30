import * as T from 'three';
import {makeAthlete} from './rider.js';
import {fitHelmet} from '../rendering/helmet-fit.mjs';

export function makeSled(mount,shadow,sun,land){
  const {root,body,head,limbs,mesh,box,group,align,shaft}=makeAthlete(mount,shadow,sun,false,false,true);
  const black=0x161c24,steel=0x8191a2,red=0xf03216,ice=0xe5faff;
  const v=(...xyz)=>new T.Vector3(...xyz);
  const rod=(p,a,b,r,color)=>shaft(p,color,r)(v(...a),v(...b));
  const chassis=group(root);
  shadow(chassis,[0,.36,-.86],[0,.36,.94],.35);
  box(chassis,black,0,.43,.02,.63,.28,2.15,.08);
  box(chassis,steel,0,.49,.56,.68,.085,1.58);
  box(chassis,red,0,.56,.33,.56,.14,1.45,.05);
  box(chassis,black,0,.68,.33,.4,.18,1.18,.08);
  box(chassis,black,0,.32,.54,.455,.43,1.56,.17);
  const lugs=new T.InstancedMesh(new T.BoxGeometry(.49,.045,.055),new T.MeshStandardMaterial({color:black}),32);
  chassis.add(lugs);
  const lug=new T.Object3D();
  const brake=box(chassis,0xff1919,0,.49,1.363,.38,.057,.03);
  brake.material.emissive.setHex(0xfa0800);
  box(chassis,black,0,.34,1.36,.51,.25,.035).rotation.x=.18;
  const hood=box(chassis,red,0,.64,-.71,.81,.52,1.12,.14);
  hood.rotation.x=-.25;
  box(chassis,black,0,.86,-.64,.51,.12,.79,.055).rotation.x=-.26;
  box(chassis,0x233847,0,1.04,-.57,.58,.36,.054,.02).rotation.x=.62;
  box(chassis,black,0,.48,-1.266,.56,.18,.045);
  box(chassis,steel,0,.37,-1.31,.66,.065,.065);
  const bars=group(chassis);
  bars.position.set(0,1.07,-.29);
  rod(chassis,[0,.64,-.43],[0,1.07,-.29],.036,steel);
  rod(bars,[-.405,0,0],[.405,0,0],.023,black);
  head.children.find(m=>m.material.color.getHex()===0xd84a04).material.userData.finish='visor';
  fitHelmet(mount);
  const sides=[-1,1].map(d=>{
    const lamp=box(chassis,0xecffff,d*.21,.677,-1.222,.23,.08,.065);
    lamp.material.emissive.setHex(0xc5ebff);
    box(chassis,ice,d*.397,.68,-.71,.025,.079,.77).rotation.x=-.34;
    for(let j=0;j<4;j++)box(chassis,black,d*.407,.66,-.73+j*.065,.018,.16,.031).rotation.x=.4;
    box(chassis,black,d*.35,.3,.26,.21,.05,1.08);
    for(let j=0;j<4;j++){
      const z=.03+j*.36;
      mesh(chassis,new T.CylinderGeometry(.15,.15,.05,20),black,d*.232,.207,z).rotation.z=Math.PI/2;
      mesh(chassis,new T.CylinderGeometry(.09,.09,.06,16),steel,d*.235,.207,z).rotation.z=Math.PI/2;
    }
    const ski=group(chassis);
    ski.position.set(d*.56,.045,-.87);
    box(ski,black,0,0,0,.17,.072,1.18,.03);
    box(ski,black,0,.064,-.69,.17,.069,.285,.03).rotation.x=.5;
    rod(ski,[0,.03,-.31],[0,.22,-.69],.027,red);
    rod(ski,[0,.22,-.69],[0,.14,-.81],.027,red);
    for(const z of [-1.06,-.51])rod(chassis,[d*.24,.33,z],[d*.56,.13,-.87],.026,steel);
    rod(chassis,[d*.38,.58,-.81],[d*.56,.05,-.87],.044,red);
    const l=limbs(d);
    for(const part of [l.shin,l.thigh,l.knee]){
      part.material=part.material.clone();part.material.color.setHex(0xff8400);
    }
    const knee=v(d*.32,.655,-.21);
    l.knee.position.copy(knee);
    align(l.shin,v(d*.32,.405,.04),knee);
    align(l.thigh,knee,v(d*.13,.81,.19));
    box(root,black,d*.32,.4,-.03,.18,.16,.32,.06);
    return s=>{
      ski.rotation.y=-.38*s.edge;
      const hand=v(d*.33,0,0).applyQuaternion(bars.quaternion).add(bars.position);
      const shoulder=v(d*.19,.42,0).applyQuaternion(body.quaternion).add(body.position);
      const elbow=v(d*.37-.065*s.edge,1.04,.01);
      align(l.upper,shoulder,elbow);align(l.sleeve,elbow,hand);
      l.glove.position.copy(hand);l.cuff.position.copy(hand).lerp(elbow,.24);
    };
  });
  return s=>{
    const {gx,gz}=land.slope(s.x,s.z,1.45),a=Math.sin(s.heading),b=Math.cos(s.heading);
    root.rotation.x=Math.atan(s.air?s.vy/Math.max(6,s.flat):gx*a-gz*b);
    root.rotation.z=Math.atan(gx*b+gz*a)-.08*s.edge;
    chassis.position.y=-.045*s.landing;
    bars.rotation.y=-.32*s.edge;
    brake.material.emissiveIntensity=s.brake?3:.25;
    body.position.set(.085*s.edge,.815-.075*s.compress,.19);
    body.rotation.set(-.29-.12*(s.throttle||0),-.12*s.edge,-.16*s.edge);
    head.rotation.x=-body.rotation.x*.77;
    sides.forEach(update=>update(s));
    for(let i=0;i<32;i++){
      // A straight contact patch wraps around two semicircular ends.
      const span=1.12,r=.19,half=span+Math.PI*r;
      const offset=(i/32*2*half+(s.trackTravel||0))%(2*half);
      const u=offset<0?offset+2*half:offset;
      const side=u<half?1:-1,t=u%half;
      const angle=Math.max(0,t-span)/r;
      lug.position.set(0,.237-side*r*Math.cos(angle),.55+side*(Math.min(span,t)-span/2+r*Math.sin(angle)));
      lug.rotation.x=-angle;
      lug.updateMatrix();lugs.setMatrixAt(i,lug.matrix);
    }
    lugs.instanceMatrix.needsUpdate=true;
  };
}
