import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Coordinates relative to the cable grip, with passengers facing -Z.
export function detailedCarriers(scene,capacity,seats=5){
  const zinc=0xa1acb5,bright=0xcbd4db,iron=0x465462,rubber=0x161c23,vinyl=0x2c333d;
  const metal=[],pads=[],rail=[],trim=[];
  const pivot=new T.Vector3(0,-2.48,.28);
  const vec=a=>new T.Vector3(...a);
  function add(list,g,color){
    if(g.index)g=g.toNonIndexed();
    g.deleteAttribute('uv');
    const c=new T.Color(color),rgb=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
    g.setAttribute('color',new T.BufferAttribute(rgb,3));
    if(list===rail||list===trim)g.translate(0,-pivot.y,-pivot.z);
    list.push(g);
  }
  function box(list,c,x,y,z,w,h,d,r=0,tilt=0){
    const g=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d);
    add(list,g.rotateX(tilt).translate(x,y,z),c);
  }
  function rod(list,c,a,b,r,n=10){
    const start=vec(a),axis=vec(b).sub(start),mid=start.clone().addScaledVector(axis,.5);
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
    add(list,new T.CylinderGeometry(r,r,start.distanceTo(vec(b)),n).applyQuaternion(q).translate(...mid.toArray()),c);
  }
  function bend(list,c,points,r,steps=20){
    add(list,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(vec)),steps,r,10),c);
  }
  // Detachable grip, curved hanger and paired bolted spreader plates.
  box(metal,iron,0,.012,0,.19,.135,.56,.025);
  for(const z of [-.19,.19]){
    rod(metal,zinc,[-.135,.018,z],[.135,.018,z],.067);
    rod(metal,iron,[-.147,.018,z],[.147,.018,z],.032,6);
  }
  bend(metal,zinc,[[0,0,0],[-.35,-.16,.12],[-.45,-.48,.29],[-.32,-.77,.34],[0,-.94,.34]],.068);
  for(const z of [.29,.39]){
    const profile=new T.Shape();
    profile.moveTo(-1.1,-1.17);
    for(const [x,y] of [[-1.1,-1.09],[-.87,-1.08],[-.09,-.87],[.09,-.87],[.87,-1.08],[1.1,-1.09],[1.1,-1.17]])profile.lineTo(x,y);
    const hole=new T.Path();hole.absellipse(0,-1.07,.13,.039,0,Math.PI*2,true);profile.holes.push(hole);
    add(metal,new T.ExtrudeGeometry(profile,{depth:.022,bevelEnabled:false}).translate(0,0,z),zinc);
  }
  rod(metal,iron,[0,-.95,.25],[0,-.95,.46],.063);
  rod(metal,bright,[0,-.95,.24],[0,-.95,.47],.041,6);
  rod(metal,zinc,[-1.23,-1.215,.34],[1.23,-1.215,.34],.044);
  for(const side of [-1,1]){
    const x=side*1.48;
    bend(metal,zinc,[[side*1.23,-1.215,.34],[side*1.39,-1.27,.34],[x,-1.44,.34],[x,-1.75,.34],[x,-2.48,.28],[side*1.4,-3.14,.09]],.044);
    box(metal,zinc,side*.95,-1.17,.34,.142,.24,.21,.015);
    for(const dx of [-.045,.045])rod(metal,iron,[side*.95+dx,-1.027,.34],[side*.95+dx,-1.32,.34],.021,6);
    for(const u of [.33,.79,1.05])rod(metal,bright,[side*u,-1.125,.26],[side*u,-1.125,.44],.022,6);
    rod(metal,bright,[x,-2.29,.297],[x,-2.53,.276],.056);
    rod(metal,iron,[side*1.39,-2.48,.28],[side*1.56,-2.48,.28],.074);
    rod(metal,bright,[side*1.55,-2.48,.28],[side*1.58,-2.48,.28],.041,6);
    rod(metal,zinc,[side*1.39,-3.17,.31],[side*1.39,-3.17,-.29],.036);
  }
  for(const z of [-.235,.245])rod(metal,iron,[-1.42,-3.17,z],[1.42,-3.17,z],.034);
  for(const y of [-2.61,-3])rod(metal,iron,[-1.47,y,.37],[1.47,y,.37],.027);
  const stretch=seats/5;
  for(let i=0;i<seats;i++){
    const x=(i-(seats-1)/2)*.56;
    box(pads,rubber,x,-3.115,0,.556,.095,.585,.035);
    box(pads,vinyl,x,-3.07,-.03,.547,.088,.555,.04);
    box(pads,rubber,x,-2.75,.279,.554,.65,.124,.046,.12);
    box(pads,vinyl,x,-2.75,.219,.541,.62,.09,.042,.12);
    box(pads,0x424952,x,-2.474,.178,.475,.009,.013,0,.12);
    for(const y of [-2.61,-3])rod(metal,bright,[x,y,.37],[x,y,.412],.015,6);
  }
  // Hinged restraint with rubber hand grips and paired ski rests.
  rod(rail,zinc,[-1.42,-2.735,-.59],[1.42,-2.735,-.59],.024);
  for(const side of [-1,1]){
    const x=1.52*side;
    bend(rail,zinc,[[x,-2.48,.28],[x,-2.69,.09],[x,-2.735,-.43],[side*1.49,-2.735,-.56],[side*1.42,-2.735,-.59]],.026);
    for(const u of seats===8?[.175,.525,.875,1.225]:[.41,1.14]){
      const a=side*u;
      rod(trim,rubber,[a-.115,-2.735,-.59],[a+.115,-2.735,-.59],.034);
      bend(trim,rubber,[[a-.066,-2.74,-.59],[a-.05,-2.88,-.59],[a,-2.9,-.59],[a+.05,-2.88,-.59],[a+.066,-2.74,-.59]],.013,12);
    }
    for(const rest of seats===8?[.35,1.05]:[.56]){
    const a=rest*side,r=seats===8?.33:.54;
    rod(rail,zinc,[a,-2.74,-.59],[a,-3.625,-.56],.022);
    rod(trim,0x0b0c0e,[a-r,-3.625,-.56],[a+r,-3.625,-.56],.03,16);
    }
  }
  box(trim,iron,0,-2.734,-.59,.54,.053,.185,.02);
  box(trim,0x729db0,0,-2.703,-.59,.49,.009,.156);
  // Widen the steel frame while retaining the original cushion pitch.
  for(const part of [...metal,...rail,...trim])part.scale(stretch,1,1);
  const batches=[metal,pads,rail,trim].map((parts,i)=>{
    const shiny=i%2===0;
    const mesh=new T.InstancedMesh(mergeGeometries(parts),new T.MeshStandardMaterial({
      vertexColors:true,metalness:shiny?.36:.03,roughness:shiny?.43:.78
    }),capacity);
    mesh.frustumCulled=false;scene.add(mesh);return mesh;
  });
  const hinge=new T.Matrix4(),offset=new T.Matrix4().makeTranslation(...pivot.toArray());
  let count=0;
  return {
    place(matrix,open){
      hinge.makeRotationX(open*2.28).premultiply(offset).premultiply(matrix);
      batches.forEach((m,i)=>m.setMatrixAt(count,i<2?matrix:hinge));
      count++;
    },
    finish(){
      for(const m of batches){m.count=count;m.instanceMatrix.needsUpdate=true}
      count=0;
    }
  };
}
