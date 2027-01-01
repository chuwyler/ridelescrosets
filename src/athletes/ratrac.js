import {makeWalker} from './walker.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export function makeRatrac(mount,shadow,sun,land){
  const root=new T.Group(),blade=new T.Group(),mill=new T.Group();
  root.scale.setScalar(1.5);mount.add(root);root.add(blade,mill);
  const red=0xb91412,black=0x20252b,steel=0x8596a4,gold=0xe69912,glass=0x22363e;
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
  const doors=[];
  box(root,red,0,1.61,-2.28,2.37,.6,.31,.08);
  box(root,red,0,1.61,-.42,2.37,.6,.39,.07);
  box(root,black,0,1.43,-1.3,2.28,.09,1.57);
  box(root,black,0,1.86,-1.15,.62,.16,.65,.07);
  box(root,glass,0,2.35,-.31,2.26,1.22,.12,.04);
  box(root,glass,0,2.34,-2.27,2.1,1.13,.14,.05).rotation.x=-.14;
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
    for(const z of [-2.21,-.32])box(root,red,side*1.108,2.39,z,.11,1.15,.1);
    const door=new T.Group();root.add(door);doors.push({side,door});
    door.position.set(side*1.13,1.42,-2.14);
    box(door,red,0,.262,.775,.105,.525,1.55,.036);
    box(door,glass,0,.986,.775,.069,.944,1.55,.03);
    for(const z of [.04,1.13,1.52])box(door,red,0,1,z,.089,.99,.054);
    for(const y of [.526,1.45])box(door,black,0,y,.775,.097,.058,1.55);
    box(door,steel,.059*side,.105,.775,.02,.047,1.5);
    box(door,0x373f43,.064*side,.27,1.31,.06,.075,.27,.025);
    for(const y of [.18,1.28])rod(door,steel,.03,[0,y,0],[0,y+.13,0]);
    box(root,steel,side*2.01,.63,-1.08,.28,.065,.67);
    for(const z of [-1.37,-.79])rod(root,black,.033,[side*1.85,1.16,z],[side*2.04,.63,z]);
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
  // Keep the cab, blade and tiller independent for suspension travel.
  const rubber=0x11171c,chrome=0xc4ccd0,snow=0xe4edf2,graphite=0x373f43;
  material(chrome).metalness=.7;
  material(chrome).roughness=.29;
  function hose(parent,r,color,...points){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    part(parent,new T.TubeGeometry(curve,16,r,6,false),color,0,0,0);
  }
  // Slatted engine deck, winch drum and exhaust with a rain cap.
  for(let i=-9;i<=9;i++)box(root,graphite,i*.115,1.522,1.61,.074,.024,1.04);
  rod(root,black,.275,[-.54,1.82,1.53],[.54,1.82,1.53]);
  for(let i=-8;i<=8;i++)rod(root,steel,.28,[i*.052,1.82,1.53],[i*.052+.036,1.82,1.53]);
  rod(root,graphite,.085,[-.96,1.5,.56],[-.96,2.62,.56]);
  rod(root,chrome,.067,[-.96,2.6,.56],[-.96,2.88,.56]);
  box(root,black,-.96,2.9,.56,.18,.024,.19).rotation.x=-.28;
  rod(root,black,.012,[-.87,3.09,-.6],[-.88,3.78,-.44]);
  box(root,black,0,3.14,-1.25,.9,.082,.64,.04);
  box(root,snow,0,3.185,-1.23,.82,.038,.56,.018);
  box(root,black,0,2.38,-2.36,.045,1.07,.056).rotation.x=-.14;
  box(root,black,0,2.37,-.24,2.18,.046,.04);
  for(const d of [-1,1]){
    box(root,graphite,d*.76,1.62,-2.44,.62,.195,.066,.03);
    box(root,0xfff5d3,d*.82,1.62,-2.478,.35,.12,.03);
    box(root,gold,d*1.012,1.62,-2.48,.063,.12,.029);
    box(root,black,d*.89,1.72,1.043,.39,.19,.03);
    for(let j=0;j<3;j++){
      box(root,0xf6f5ed,d*(.76+j*.12),1.72,1.067,.077,.168,.02).rotation.z=-d*.42;
    }
    // Window seals, wipers, grab handles, steps and work lights.
    for(const y of [1.96,2.86]){
      box(root,rubber,0,y,-.242,2.19,.057,.046);
    }
    rod(root,black,.019,[.87*d,1.91,-2.433],[.46*d,2.42,-2.362]);
    rod(root,rubber,.027,[.17*d,2.24,-2.389],[.79*d,2.59,-2.34]);
    rod(root,black,.018,[.95*d,1.97,-.187],[.39*d,2.55,-.185]);
    rod(root,rubber,.022,[.14*d,2.36,-.186],[.65*d,2.73,-.186]);
    box(root,steel,1.44*d,1.23,-1.21,.29,.06,1.84);
    for(let j=0;j<13;j++)box(root,rubber,1.46*d,1.267,-2+j*.13,.2,.018,.04);
    hose(root,.032,chrome,[d*1.13,2.52,-.42],[d*1.24,2.47,-.42],[d*1.24,1.72,-.42],[d*1.16,1.62,-.42]);
    box(root,black,d*.92,2.7,-.14,.29,.22,.22,.04);
    box(root,0xfff5d3,d*.92,2.7,-.023,.22,.145,.028);
    for(let j=0;j<5;j++){
      const z=-1.76+j*.88;
      for(let k=0;k<8;k++){
        const a=k*Math.PI/4,y=.56+.244*Math.cos(a),u=z+.244*Math.sin(a);
        rod(root,black,.055,[1.923*d,y,u],[1.94*d,y,u]);
        rod(root,chrome,.026,[1.94*d,y,u],[1.955*d,y,u]);
      }
    }
    // Paired hydraulic cylinders, chrome pistons and flexible return lines.
    rod(root,red,.106,[d*.62,1.37,1.78],[d*1.04,.94,2.54]);
    rod(root,chrome,.06,[d*1.04,.94,2.54],[d*1.43,.58,3.06]);
    rod(root,steel,.32,[d*.47,1.82,1.53],[d*.52,1.82,1.53]);
    for(const off of [0,.085]){
      hose(root,.032,rubber,[d*(.68+off),1.65,.88],[d*(.75+off),2.05,1.32],[d*(.78+off),1.67,2.21],[d*(1.23+off),.71,2.81],[d*(1.68+off),.58,3.14]);
    }
    box(mill,black,d*2.34,.5,.11,.085,.23,.84);
    box(mill,red,d*2.55,.51,.52,.4,.1,.045);
    for(let j=0;j<4;j++){
      box(mill,black,d*(2.03+j*.19),.605,.11,.084,.019,.64).rotation.y=d*.38;
      box(blade,steel,d*(.36+j*.65),.73,.099,.062,1.11,.12);
    }
    rod(blade,red,.023,[d*2.63,1.2,0],[d*2.63,1.94,0]);
    rod(blade,gold,.036,[d*2.63,1.76,0],[d*2.63,1.96,0]);
  }
  for(let j=-36;j<=36;j++)box(mill,graphite,j*.078,.088,.63,.047,.128,.105);
  for(let j=-13;j<=13;j++)box(blade,chrome,j*.201,.092,-.304,.038,.038,.021);
  // Break up the snow line on the cowl and along the tiller.
  for(let j=0;j<42;j++){
    const u=Math.sin(37*j),v=Math.cos(19*j);
    const drift=part(j<22?mill:root,new T.IcosahedronGeometry(1,0),snow,
      j<22?u*2.61:u*1.13,j<22?.605:1.517,j<22?-.2+.16*v:1.99+.16*v);
    drift.scale.set(.12+.064*v,.046+.023*u,.102+.03*u);
  }
  // Batch rigid fittings by finish so individual teeth and bolts cost no extra draws.
  for(const parent of [root,blade,mill]){
    const batches=new Map();
    for(const obj of parent.children.slice()){
      if(!obj.isMesh||obj.isInstancedMesh)continue;
      obj.updateMatrix();
      const g=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry;
      g.applyMatrix4(obj.matrix);
      if(!batches.has(obj.material))batches.set(obj.material,[]);
      batches.get(obj.material).push(g);
      parent.remove(obj);
    }
    for(const [mat,parts] of batches)parent.add(new T.Mesh(mergeGeometries(parts),mat));
  }
  const driver=new T.Group();
  root.add(driver);driver.scale.setScalar(1/1.5);
  const poseDriver=makeWalker(driver,null,sun,land);
  const cleat=new T.Object3D();
  return s=>{
    const a=Math.sin(s.heading),b=Math.cos(s.heading);
    const {gx,gz}=land.slope(s.x,s.z,3.6);
    for(const {side,door} of doors)door.rotation.y=s.transfer?.side===side?side*s.transfer.door*1.48:0;
    driver.visible=!!s.dance&&!s.empty;
    if(driver.visible){
      driver.position.set(0,1.25+.96*s.dance,-1.22);
      poseDriver({...s,cab:true});
    }
    root.rotation.set(Math.atan(gx*a-gz*b),0,Math.atan(gx*b+gz*a));
    const ground=offset=>(land.height(s.x-offset*a*1.5,s.z+offset*b*1.5)-s.y)/1.5+offset*Math.sin(root.rotation.x);
    blade.position.y=ground(-3.28)+.68*(1-(s.lift||0));
    mill.position.y=ground(3.06);
    beacon.material.emissive.setHex(0xff7200);
    beacon.material.emissiveIntensity=.3+2*Math.max(0,Math.sin(10*s.t))**5;
    const half=3.6+.53*Math.PI;
    belts.forEach((belt,j)=>{
      for(let i=0;i<44;i++){
        const u=T.MathUtils.euclideanModulo(2*half*i/44+(s.trackTravel||0)/1.5+(2*j-1)*s.heading*1.36,2*half);
        const t=u%half,side=u<half?1:-1,angle=Math.max(0,t-3.6)/.53;
        cleat.position.set((2*j-1)*1.36,.58-side*.53*Math.cos(angle),side*(Math.min(t,3.6)-1.8+.53*Math.sin(angle)));
        cleat.rotation.x=-angle;cleat.updateMatrix();belt.setMatrixAt(i,cleat.matrix);
      }
      belt.instanceMatrix.needsUpdate=true;
    });
  };
}
