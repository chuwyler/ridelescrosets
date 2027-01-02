import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from 'three';
import {makeAthlete} from './rider.js';
import {fitHelmet} from '../rendering/helmet-fit.mjs';

export function makeSled(mount,shadow,sun,land){
  const {root,body,head,limbs,mesh,box,group,align,shaft}=makeAthlete(mount,shadow,sun,false,false,true);
  const black=0x161c24,steel=0x8191a2,ice=0xe5faff;
  const v=(...xyz)=>new T.Vector3(...xyz);
  const rod=(p,a,b,r,color)=>shaft(p,color,r)(v(...a),v(...b));
  const chassis=group(root);
  shadow(chassis,[0,.36,-.86],[0,.36,.94],.35);
  const orange=0xff6500,white=0xe4e9ed,carbon=0x101419,alloy=0xb1bcc3,slate=0x323942;
  const tube=(p,color,r,...points)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>v(...a))),24,r,8,false),color);
  // Faceted panels share seams along the longitudinal stations of the hood.
  function panel(parent,color,...points){
    const xyz=[];
    for(let i=2;i<points.length;i++)xyz.push(...points[0],...points[i-1],...points[i]);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(xyz.length/3*2),2));
    g.computeVertexNormals();
    const m=mesh(parent,g,color);
    m.material.side=T.DoubleSide;
    return m;
  }
  const hood=[
    [-1.37,.105,.41,.52,.55],[-1.24,.28,.33,.56,.64],
    [-1.03,.36,.28,.66,.78],[-.79,.414,.255,.735,.95],
    [-.54,.426,.26,.79,1.015],[-.33,.38,.29,.735,.93],[-.17,.245,.34,.61,.74]
  ];
  box(chassis,carbon,0,.423,.07,.52,.246,1.96,.08);
  box(chassis,slate,0,.495,.59,.62,.097,1.61,.032);
  box(chassis,black,0,.635,.263,.401,.245,1.016,.095);
  box(chassis,slate,0,.691,.62,.408,.172,.413,.06);
  box(chassis,carbon,0,.476,.54,.433,.15,1.51,.06);
  box(chassis,carbon,0,.229,.55,.426,.365,1.49,.18);
  const lugs=new T.InstancedMesh(new T.BoxGeometry(.49,.045,.055),new T.MeshStandardMaterial({color:black}),32);
  chassis.add(lugs);
  const lug=new T.Object3D();
  const brake=box(chassis,0xff1919,0,.484,1.402,.34,.055,.028);
  brake.material.emissive.setHex(0xfa0800);
  box(chassis,carbon,0,.322,1.38,.52,.276,.032).rotation.x=.17;
  box(chassis,0xef9908,0,.36,1.402,.166,.087,.014);
  for(let i=-2;i<=2;i++)box(chassis,black,i*.028,.36,1.412,.013,.048,.005);
  // Rear cargo tray, rubber floor strips and continuous grab rail.
  box(chassis,black,0,.572,1.087,.6,.06,.54,.022);
  for(let i=-4;i<=4;i++)box(chassis,slate,i*.059,.61,1.08,.029,.019,.43);
  tube(chassis,orange,.022,[-.312,.635,.716],[-.312,.696,.87],[-.312,.696,1.295],
    [-.266,.696,1.36],[0,.696,1.36],[.266,.696,1.36],[.312,.696,1.295],[.312,.696,.87],[.312,.635,.716]);
  for(let i=-2;i<=2;i++)rod(chassis,[i*.115,.55,1.34],[i*.115,.69,1.34],.011,steel);
  // Compound curved, smoke-tinted polycarbonate with a rubber edge seal.
  function shield(u,t){
    return [u*(.368-.115*t),.863+.606*t-.085*u*u,-.946+.48*t+.171*u*u];
  }
  const glass=0x8faaba;
  for(let i=-8;i<8;i++){
    const u=i/8,w=(i+1)/8;
    const screen=panel(chassis,glass,shield(u,0),shield(w,0),shield(w,1),shield(u,1));
    Object.assign(screen.material,{transparent:true,opacity:.29,depthWrite:false,roughness:.14});
  }
  tube(chassis,black,.009,...Array.from({length:17},(_,i)=>shield(i/8-1,1)));
  tube(chassis,orange,.024,[-.4,.53,-.68],[-.441,.63,-.85],[-.341,.57,-1.19],
    [-.18,.466,-1.396],[0,.448,-1.433],[.18,.466,-1.396],[.341,.57,-1.19],[.441,.63,-.85],[.4,.53,-.68]);
  tube(chassis,orange,.019,[-.24,.52,-1.33],[-.185,.338,-1.29],[0,.316,-1.306],[.185,.338,-1.29],[.24,.52,-1.33]);
  for(let i=0;i<4;i++)box(chassis,carbon,0,.392+i*.032,-1.353,.239,.019,.038);
  box(chassis,black,0,.594,.896,.513,.162,.446,.042);
  box(chassis,slate,0,.685,.896,.524,.048,.457,.021);
  for(const side of [-1,1]){
    box(chassis,alloy,side*.197,.621,1.125,.043,.069,.017);
    box(chassis,carbon,side*.197,.64,1.137,.03,.029,.013);
    box(chassis,0xff1919,side*.218,.467,1.392,.056,.042,.02);
    rod(chassis,[side*.271,.376,1.235],[side*.271,.524,1.368],.017,steel);
    for(let j=0;j<5;j++)box(chassis,carbon,side*(.04+j*.026),.484,1.417,.005,.044,.004);
  }
  const bars=group(chassis);
  bars.position.set(0,1.07,-.29);
  rod(chassis,[0,.64,-.43],[0,1.07,-.29],.036,steel);
  rod(bars,[-.405,0,0],[.405,0,0],.023,black);
  head.children.find(m=>m.material.color.getHex()===0xd84a04).material.userData.finish='visor';
  fitHelmet(mount);
  const sides=[-1,1].map(d=>{
    const point=(x,y,z)=>[d*x,y,z];
    const face=(color,...points)=>panel(chassis,color,...points.map(q=>point(...q)));
    const rows=hood.map(([z,w,base,hip,top])=>[
      point(0,base,z),point(w*.84,base,z),point(w,hip-.153,z),
      point(w*.945,hip,z),point(w*.51,top-.03,z),point(0,top,z)
    ]);
    for(let i=1;i<rows.length;i++)for(let k=0;k<5;k++){
      const color=k===3&&i<=3?white:[carbon,black,slate,black,carbon][k];
      panel(chassis,color,rows[i-1][k],rows[i][k],rows[i][k+1],rows[i-1][k+1]);
    }
    for(const row of [rows[0],rows.at(-1)])panel(chassis,black,...row);
    // Swept headlight surrounds, reflectors and lower LED strips.
    face(carbon,[.008,.747,-1.098],[.313,.76,-.913],[.327,.868,-.804],[.035,.862,-.947]);
    const lamp=face(0x8b9ca7,[.035,.764,-1.093],[.283,.781,-.942],[.306,.85,-.858],[.049,.838,-.99]);
    lamp.material.emissive.setHex(0x354554);
    rod(chassis,point(.033,.765,-1.095),point(.285,.78,-.943),.008,ice);
    for(let j=0;j<3;j++)rod(chassis,point(.09+.055*j,.768,-1.07+.035*j),point(.102+.055*j,.843,-.971+.03*j),.006,steel);
    rod(chassis,shield(d,0),shield(d,1),.009,black);
    face(black,shield(d,0),shield(d,.27),[.346,.818,-.434],[.369,.71,-.504]);
    face(black,[.424,.66,-.815],[.433,.662,-.537],[.395,.579,-.318],[.351,.303,-.262],[.411,.401,-.553]);
    face(slate,[.351,.303,-.262],[.395,.579,-.318],[.269,.608,-.163],[.246,.317,-.168]);
    face(orange,[.426,.658,-.816],[.435,.658,-.534],[.389,.551,-.315],[.344,.312,-.29],[.396,.498,-.456]);
    face(white,[.439,.611,-.698],[.437,.617,-.533],[.397,.537,-.355],[.365,.384,-.334],[.408,.52,-.493]);
    face(white,[.414,.703,-.846],[.423,.735,-.593],[.412,.706,-.447],[.435,.676,-.599]);
    for(let j=0;j<6;j++)box(chassis,carbon,d*.417,.752,-.727+j*.04,.021,.054,.019).rotation.x=-.57;
    for(let j=0;j<4;j++)box(chassis,alloy,d*.4,.49,-.56+j*.05,.024,.013,.013);
    // Tubular rear rack, side graphics, serrated foot plates and idler wheels.
    for(let j=0;j<4;j++){
      const z=.803+j*.142;
      rod(chassis,point(.303,.516,z),point(.31,.693,z+.063),.013,alloy);
      rod(chassis,point(.31,.693,z+.063),point(.303,.516,z+.138),.013,slate);
    }
    box(chassis,slate,d*.309,.592,1.068,.023,.103,.528,.01);
    for(let j=0;j<5;j++)box(chassis,carbon,d*.324,.594,.851+j*.105,.009,.052,.062).rotation.x=.42;
    box(chassis,orange,d*.31,.51,.874,.015,.037,.95);
    box(chassis,white,d*.31,.468,.742,.015,.032,.58);
    box(chassis,black,d*.35,.3,.26,.21,.05,1.08);
    for(let j=0;j<17;j++)box(chassis,steel,d*.358,.329,-.227+j*.059,.184,.014,.017);
    tube(chassis,orange,.015,point(.447,.31,-.224),point(.447,.323,.54),point(.326,.49,.81));
    rod(chassis,point(.232,.122,-.015),point(.232,.122,1.16),.029,steel);
    for(let j=0;j<4;j++){
      const z=.03+j*.36;
      for(const [x,r,c] of [[.226,.155,carbon],[.247,.111,steel],[.252,.081,black],[.258,.032,alloy]]){
        mesh(chassis,new T.CylinderGeometry(r,r,.032,24),c,d*x,.212,z).rotation.z=Math.PI/2;
      }
      for(let k=0;k<6;k++){
        const a=k*Math.PI/3;
        box(chassis,alloy,d*.266,.212+.065*Math.cos(a),z+.065*Math.sin(a),.009,.07,.012).rotation.x=a;
      }
    }
    const ski=group(chassis);
    ski.position.set(d*.56,.045,-.87);
    box(ski,black,0,0,.029,.17,.056,1.116,.023);
    for(let j=0;j<10;j++){
      const t=(j+.5)/10;
      box(ski,black,0,.174*t*t,-.521-.344*t,.17-.058*t*t,.056,.054).rotation.x=Math.atan(t);
    }
    tube(ski,orange,.022,[0,.031,-.31],[0,.088,-.446],[0,.229,-.58],[0,.256,-.725],[0,.174,-.854]);
    box(ski,slate,0,.06,.01,.098,.094,.31,.035);
    for(const z of [-1.06,-.51]){
      rod(chassis,point(.24,.33,z),point(.56,.13,-.87),.021,black);
      rod(chassis,point(.24,.43,z),point(.56,.212,-.87),.016,steel);
    }
    rod(chassis,point(.56,.092,-.87),point(.56,.257,-.87),.036,black);
    const low=v(...point(.551,.165,-.87)),high=v(...point(.326,.657,-.766));
    rod(chassis,low.toArray(),high.toArray(),.027,alloy);
    const spring=Array.from({length:121},(_,i)=>{
      const t=i/120,a=t*16*Math.PI;
      return low.clone().lerp(high,.118+.793*t).add(v(.059*Math.cos(a),d*.027*Math.cos(a),.059*Math.sin(a)));
    });
    mesh(chassis,new T.TubeGeometry(new T.CatmullRomCurve3(spring),128,.0105,6,false),0x555f69);
    for(let i=0;i<16;i++){
      const frost=mesh(chassis,new T.IcosahedronGeometry(1,0),0xe0e9f1,d*(.28+.078*Math.sin(i*27)),.341,.067+i*.043);
      frost.scale.set(.028,.012+.008*Math.sin(i),.042);
    }
    batch(ski);
    rod(bars,point(.253,0,0),point(.413,0,0),.032,carbon);
    rod(bars,point(.25,-.02,-.04),point(.391,-.04,-.08),.009,alloy);
    const l=limbs(d);
    for(const part of [l.shin,l.thigh,l.knee]){
      part.material=part.material.clone();part.material.color.setHex(0xff8400);part.material.name="pants";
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
      if(s.dance){
        hand.lerp(shoulder.clone().add(v(d*.22,.47+.09*Math.cos(s.beat+d*.65),-.13)),s.dance);
        elbow.lerp(shoulder.clone().add(v(d*.28,.18,.04)),s.dance);
      }
      align(l.upper,shoulder,elbow);align(l.sleeve,elbow,hand);
      l.glove.position.copy(hand);l.cuff.position.copy(hand).lerp(elbow,.24);
    };
  });
  // Combine fixed fittings per finish. Steering skis and track stay independent.
  function batch(parent){
    const groups=new Map();
    for(const obj of parent.children.slice()){
      if(!obj.isMesh||obj.isInstancedMesh)continue;
      obj.updateMatrix();
      const geo=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone();
      geo.applyMatrix4(obj.matrix);
      if(!groups.has(obj.material))groups.set(obj.material,[]);
      groups.get(obj.material).push(geo);
      parent.remove(obj);
    }
    for(const [mat,list] of groups){
      const combined=new T.Mesh(mergeGeometries(list),mat);
      combined.castShadow=combined.receiveShadow=true;
      parent.add(combined);
    }
  }
  batch(chassis);
  return s=>{
    const {gx,gz}=land.slope(s.x,s.z,1.45),a=Math.sin(s.heading),b=Math.cos(s.heading);
    for(const child of root.children)if(child!==chassis&&child.name!=='Rum')child.visible=!s.empty;
    root.rotation.x=Math.atan(s.air?s.vy/Math.max(6,s.flat):gx*a-gz*b);
    root.rotation.z=Math.atan(gx*b+gz*a)-.08*s.edge;
    chassis.position.y=-.045*s.landing;
    bars.rotation.y=-.32*s.edge;
    brake.material.emissiveIntensity=s.brake?3:.25;
    body.position.set(.085*s.edge,.815-.075*s.compress,.19);
    body.rotation.set(-.29-.12*(s.throttle||0),-.12*s.edge,-.16*s.edge);
    if(s.dance){
      body.position.y+=s.dance*.07*Math.abs(Math.sin(s.beat));
      body.rotation.z+=.24*s.dance*Math.sin(s.beat);
    }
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
