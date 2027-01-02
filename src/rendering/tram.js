import {elapsed} from '../world/shared-lifts.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {railway} from './rail.js';
import * as T from 'three';
import {cabin,spans,exitPath} from '../world/tram.js';

const grey=0x88959c,iron=0x36424c,black=0x151c24,white=0xf6f8ff,red=0xc20b23,
  concrete=0x96958e,brown=0x50413d,amber=0xffb71a;
const roller=new T.CylinderGeometry(.2,.2,.13,12),wheelFinish=new T.MeshStandardMaterial({color:iron});
const cube=new T.BoxGeometry(),metal=new T.MeshStandardMaterial({roughness:.64});
const glass=new T.MeshStandardMaterial({color:0x32708c,transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false});
const V=(...a)=>new T.Vector3(...a);
function assembly(parent,x=0,y=0,z=0){
  const g=new T.Group(),pieces=[],o=new T.Object3D();
  parent.add(g);g.position.set(x,y,z);
  function box(c,x,y,z,w,h,d,r=0){
    o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(0,0,r);o.updateMatrix();
    pieces.push([o.matrix.clone(),new T.Color(c)]);
  }
  function beam(c,a,b,w,d=w){
    const u=V(...a),v=V(...b);
    o.position.lerpVectors(u,v,.5);o.scale.set(w,u.distanceTo(v),d);
    o.quaternion.setFromUnitVectors(V(0,1,0),v.sub(u).normalize());o.updateMatrix();
    pieces.push([o.matrix.clone(),new T.Color(c)]);
  }
  function label(text,x,y,z,w,h,angle,bg='#ae0b21'){
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=160;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle=bg;ctx.fillRect(0,0,1024,160);ctx.fillStyle='white';
    ctx.textAlign='center';ctx.font='bold 129px Arial';
    ctx.translate(512,0);ctx.scale(940/ctx.measureText(text).width,1);ctx.fillText(text,0,125);
    const map=new T.CanvasTexture(canvas);map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
    const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
    panel.position.set(x,y,z);panel.rotation.y=angle;g.add(panel);
  }
  function finish(){
    const mesh=new T.InstancedMesh(cube,metal,pieces.length);
    pieces.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
    mesh.computeBoundingSphere();g.add(mesh);
    return g;
  }
  return {box,beam,label,g,finish};
}

function tower(scene,land,[x,y,z]){
  const base=land.height(x,z)-1,H=y-base;
  const {box,beam,finish}=assembly(scene,x,base,z);
  const stages=Math.ceil(H/6),r=i=>1.22+H*.06*(1-i/stages);
  const point=(i,a,b)=>[a*r(i),i*(H-2)/stages,b*r(i)];
  for(const a of [-1,1])for(const b of [-1,1]){
    const [u,,v]=point(0,a,b);
    box(concrete,u,-6,v,2.1,16,2.1);
    box(iron,u,2,v,1.22,.22,1.22);
    beam(grey,point(0,a,b),point(stages,a,b),.32);
    for(let i=0;i<stages;i++){
      beam(iron,point(i,a,b),point(i+1,-a,b),.135);
      beam(grey,point(i,a,b),point(i+1,a,-b),.135);
      if(a>0)beam(grey,point(i,a,b),point(i,-a,b),.16);
      if(b>0)beam(grey,point(i,a,b),point(i,a,-b),.16);
    }
  }
  for(const a of [-1,1]){
    box(grey,a*.29,H/2,0,.075,H,.075);
    box(grey,a*1.2,H-1,0,.32,.32,7.6);
    box(grey,a*1.2,H-3,0,.26,.26,6);
    for(let i=-3;i<3;i++)beam(iron,[a*1.2,H-1,i],[a*1.2,H-3,i+1],.14);
    for(const b of [-1,1]){
      beam(grey,[a*1.2,H-7,b*1.6],[a*1.2,H-1,b*3.5],.24);
      beam(grey,[a*1.2,H-1,b*3.5],[a*1.2,H+.14,b*4.2],.2);
      if(a<0)continue;
      box(iron,0,H-.45,b*4.03,7,.42,.24,-.4);
      box(white,0,H-.21,b*4.03,7,.08,.25,-.4);
    }
  }
  for(let j=0;j<H;j+=.43)box(iron,0,j,0,.62,.06,.07);
  finish();
}

function station(scene,[x,y,z],top,land){
  const {box,beam,label,finish}=assembly(scene,x,y-8,z);
  const f=top?1:-1,L=top?13:16;
  // Split the slab around the sloping pedestrian aisle.
  const {run,dir,deck}=exitPath(top);
  const drop=deck-land.height(x+dir*run,z-(top?0:3));
  const walk=t=>[dir*t,.08-drop*Math.max(0,t-5)/(run-5),top?0:-3*T.MathUtils.smoothstep(t,8,16)];
  for(let i=5;i<run;i+=.25){
    const [u,h,v]=walk(i+.125);
    box(concrete,u,h-.04,v,.26,.23,3.16);
    for(const a of [-1,1]){
      if(i>=run-2)continue;
      if(i%1===0)box(grey,u,h+.55,v+1.49*a,.06,1,.06);
      box(iron,u,h+1.05,v+1.49*a,.28,.08,.08);
    }
  }
  for(let i=-L;i<5;i+=.5){
    box(concrete,dir*(i+.25),-.44,0,.5,.85,21);
    box(0x939da1,dir*(i+.25),.05,0,.49,.2,5.4);
  }
  for(const a of [-1,1]){
    box(concrete,dir*(L+5)/2,-.44,a*7.5,L-5,.85,6);
    box(iron,dir*(L-.2),6,a*7.5,.4,12,5);
    box(iron,dir*(L-.2),8,0,.4,8,10);
    for(let i=-L;i<5;i+=.5)box(amber,dir*i,.155,2.4*a,.32,.02,.13);
    for(let i=-L;i<4;i+=1.5){
      box(grey,dir*i,9.7,a*5.42,.06,1.1,.06);
      box(iron,dir*i,10.2,a*5.42,1.55,.06,.06);
    }
    for(let k=0;k<14;k++)box(0x8b9196,f*L,.7,a*(.08+k*.18),.045,1.25,.045);
    box(grey,f*L,1.36,a*1.25,.1,.1,2.56);
  }
  label('SORTIE   →',dir*(L-.44),3.6,top?0:-3,3.6,.66,f*Math.PI/2,'#126659');
  box(concrete,-f*6,-12,0,2*L-12,17,19);

  box(brown,0,12,0,2*L+1,.55,21.8);
  box(white,0,12.42,0,2*L+1.25,.42,22);

  for(const a of [-1,1]){
    const side=a*Math.PI/2;
    box(brown,0,7,a*10,2*L,10,.36);
    for(let j=-L;j<L;j+=4){
      box(grey,j,6,a*9.7,.19,12,.18);
      beam(iron,[j,2,a*9.6],[j+4,8,a*9.6],.13);
    }
    for(let h=2;h<11;h+=2)box(iron,0,h,a*9.62,L*2,.13,.14);
    for(let j=-L;j<=L;j+=.36)box(0x645550,j,7,a*10.22,.065,10,.12);
    box(concrete,0,1,a*10,2*L,2,.5);
    label(top?'CROIX DE CULET':'CHAMPÉRY',0,7,a*10.32,14,2.2,a>0?0:Math.PI,'#433933');
    beam(grey,[f*(L+2),-5,10*a],[f*(L-1),12,9.7*a],.56);
    box(concrete,f*(L-2),-10,a*9,2,20,2);
    beam(iron,[f*(L-2),-7,9*a],[f*L,-.4,a*2],.35);
    box(grey,0,9,a*4.6,L*2,.55,1.7);
    for(let j=-L;j<L;j+=.55)box(iron,j,8.65,a*4.6,.14,.2,1.74);
    for(let j=-L;j<=L;j+=5){
      box(iron,j,10.5,0,.37,.39,20);
      beam(grey,[j,11,9*a],[j,9,4.6*a],.2);
      box(white,j,10.24,a*7,1.5,.1,.38);
    }
    for(const b of [2.55,8.35]){
      for(let i=-L;i<=L;i+=1.25)if(Math.abs(i)>2&&i*dir<5)box(grey,i,.72,a*b,.07,1.3,.07);
      for(const h of [.55,1.35])for(const s of [-1,1])if(s!==dir)box(grey,s*(L+2)/2,h,a*b,L-2,.07,.07);
      box(amber,-dir*(L-5)/2,.2,a*b,L+5,.045,.12);
    }
    for(let j=3;j<5;j++)box(black,-f*(L-.46),1.6,a*(j*2+1),.1,2.9,1.9);
  }
  label(top?'CROIX DE CULET   1 937 m':'CHAMPÉRY    1 050 m',f*L,11.1,0,14,1.42,f*Math.PI/2,'#282930');
  label(top?'↓  CHAMPÉRY':'↑  CROIX DE CULET',f*3,4.3,0,5,1,f*Math.PI/2,'#172833');
  box(iron,f*3,7,0,.16,4,.16);
  if(!top){
    for(const a of [-1,1]){
      label('Téléphérique',0,9,a*10.34,10,1.4,a>0?0:Math.PI,'#433933');
      label('Croix-de-Culet',0,5,a*10.34,10,1.3,a>0?0:Math.PI,'#433933');
      if(a>0)box(0xe5b830,1,4,9.45,5,3,.13);
      beam(grey,[f*L,0,8*a],[f*L,3,5*a],.14);
      beam(grey,[f*L,0,2.7*a],[f*L,3,5*a],.14);
    }
    box(red,f*10,7,0,1.8,1.7,2);
    box(black,f*10,7.25,0,1.84,.73,2.04);
    for(const a of [-1,1])beam(grey,[f*10,7.8,a*.8],[f*10,11.7,0],.11);
    box(concrete,f*14,-2.8,0,4,5,4);
    box(brown,f*16.1,-3,0,.25,3,3);
    box(iron,f*16.3,-1.35,0,1.75,.22,5);
  }
  finish();
}

function vehicle(scene,lane){
  const {box,beam,label,g,finish}=assembly(scene);
  // The cabin ends lean in above the sill. Keep the flat centre door tracks.
  const enamel=new T.MeshStandardMaterial({color:0xb50c1f,roughness:.28,metalness:.17});
  function shell(w,h,d,r,y,color,shape){
    const geo=new RoundedBoxGeometry(w,h,d,5,r),pos=geo.attributes.position;
    if(shape)for(let i=0;i<pos.count;i++){
      const [x,z]=shape(pos.getX(i),pos.getY(i)+y,pos.getZ(i));
      pos.setX(i,x);pos.setZ(i,z);
    }
    if(shape)geo.computeVertexNormals();
    const part=new T.Mesh(geo,color.isMaterial?color:new T.MeshStandardMaterial({color}));
    part.position.y=y;g.add(part);
  }
  const inset=y=>.35*Math.pow(Math.max(0,(y-1)/1.73),1.8);
  shell(8.14,.24,3.38,.115,.04,black);
  shell(7.89,.08,3.34,.035,.155,grey);
  shell(7.84,.36,3.59,.17,2.67,enamel);
  shell(7.45,.17,3.33,.084,2.86,white);
  for(const a of [-1,1]){
    shell(.56,1.08,3.55,.235,.59,enamel,(x,y,z)=>[x+a*3.92,z]);
    for(const b of [-1,1]){
      shell(.29,1.97,.31,.144,1.81,enamel,(x,y,z)=>[x+a*(4.04-inset(y)),z+b*1.625]);
      shell(.115,2.57,.115,.056,1.43,white,(x,y,z)=>[x+a*(3.88-inset(y)),z+b*1.779]);
    }
    // Crown the three windshield panes horizontally and vertically.
    const geo=new T.PlaneGeometry(3.23,1.62,24,16),pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const z=pos.getX(i),y=1.8+pos.getY(i);
      pos.setXYZ(i,a*(4.17-inset(y)-.097*(z/1.62)**4),y,z);
    }
    geo.computeVertexNormals();g.add(new T.Mesh(geo,glass));
    for(const b of [-1,1])for(let i=0;i<10;i++){
      const mullion=y=>[a*(4.166-inset(y)),y,b*.57];
      beam(black,mullion(1+i*.16),mullion(1.16+i*.16),.067);
    }
  }
  box(iron,0,3,0,2,.2,1.35);
  function windowPane(parent,x,y,z,w,d){
    const pane=new T.Mesh(new T.BoxGeometry(w,1.55,d),glass);
    pane.position.set(x,y,z);parent.add(pane);
  }
  for(const a of [-1,1]){
    for(const b of [-1,1])windowPane(g,a*2.38,1.8,b*1.69,2.94,.03);
  }
  const doors=[];
  for(const a of [-1,1]){
    for(const b of [-1,1]){
      box(white,0,2.57,b*1.777,7.35,.135,.09);
      for(let k=-7;k<=7;k++)box(iron,k*.47,a>0?2.57:.17,b*1.83,.025,.025,.025);
    }
    box(white,0,.17,a*1.74,7.78,.13,.1);
    box(black,0,2.52,a*1.74,7.42,.09,.08);
    box(grey,0,1.31,a*1.56,8,.048,.05);
    box(grey,a*2.4,3.03,0,1.2,.15,1.04);
    for(let i=-4;i<=4;i++)box(iron,a*2.4+i*.11,3.12,0,.055,.05,.84);
    label('Champéry     1050 m',a*4.207,.77,0,3.03,.44,a*Math.PI/2);
    label('Planachaux  2000 m',a*4.207,.37,0,3.03,.35,a*Math.PI/2);
    for(const b of [-1,1]){
      box(red,a*2.43,.62,b*1.69,3.02,.84,.15);
      for(const u of [1,2,3])box(red,a*u,1.82,b*1.71,.09,1.64,.1);
      const door=assembly(g);
      windowPane(door.g,0,1.79,0,.92,.035);
      door.box(red,0,.6,0,.96,.9,.14);
      door.box(white,-a*.42,1.47,0,.09,2.47,.16);
      door.box(iron,0,2.54,0,.93,.12,.13);
      doors.push({door:door.finish(),a,b});
      if(a===1)label('Champéry',0,.62,b*1.91,6.87,.79,b>0?0:Math.PI);
      beam(grey,[a*2.9,2.94,b*.74],[a*2.9,3.46,b*.74],.12);
      box(grey,0,3.47,b*.74,6.12,.15,.15);
    }
  }
  beam(grey,[-.5,3.48,0],[.4,8,0],.59,.53);
  beam(iron,[-.18,3.48,0],[.65,8,0],.11,.56);
  box(grey,0,5.9,0,.92,.63,.62);
  for(let j=0;j<14;j++)box(iron,-.84+j*.059,3.55+j*.29,0,.08,.055,.6);
  for(const b of [-1,1]){
    beam(iron,[-.84,3.53,b*.27],[-.04,7.57,b*.27],.055);
    beam(grey,[0,3.54,0],[2.86,3.48,b*.74],.12);
    for(let i=-3;i<=3;i++)box(grey,i,2.45,0,.055,.06,3.3);
  }
  const truck=assembly(g,.4,8,0);
  truck.box(iron,0,.23,0,5.2,.21,.94);
  for(const b of [-1,1])for(let i=-4;i<=4;i++){
    const wheel=new T.Mesh(roller,wheelFinish);
    wheel.rotation.x=Math.PI/2;wheel.position.set(i*.54,.18,b*.32);truck.g.add(wheel);
    truck.box(black,i*.54,.18,b*.4,.13,.13,.05);
  }
  const signs=g.children.filter(c=>c.isMesh&&Math.abs(c.position.z)>1.9);
  truck.finish();finish();
  return t=>{
    g.visible=t!=null;
    if(!g.visible)return;
    const p=cabin(t,lane);
    for(const sign of signs)sign.visible=lane*sign.position.z>0||p.open<.01;
    g.position.set(p.x,p.y-8,p.z);truck.g.rotation.z=p.pitch;
    for(const {door,a,b} of doors)door.position.set(a*(.47+(lane===-b?p.open*.8:0)),0,b*1.81);
  };
}
export function tramScene(scene,land){
  railway(scene,land,assembly);
  station(scene,spans[0],false,land);station(scene,spans[3],true,land);
  for(const p of spans.slice(1,3))tower(scene,land,p);
  // A second party can call the next cabin while the first is still in transit.
  const cars=[[vehicle(scene,1)],[vehicle(scene,-1)]];
  return s=>{
    const local=(s.t||0)+(s.tramOffset||0);
    const trips=[new Map(),new Map()];
    for(const {to:{ticket}} of land.room?.players.values()??[]){
      if(ticket?.kind!=='up'&&ticket?.kind!=='down')continue;
      const lane=trips[ticket.kind==='up'?0:1];
      if((lane.get(ticket.trip)?.sample??0)<ticket.sample)lane.set(ticket.trip,ticket);
    }
    if(s.tram)trips[s.tram.lane===1?0:1].set(s.tram.ticket?.trip??'local',null);
    cars.forEach((pool,i)=>{
      const times=[];
      for(const ticket of trips[i].values()){
        const time=ticket?8+elapsed(ticket,land.room.clock()):local;
        if(!ticket||time<=309.5)times.push(Math.max(.1,time));
      }
      if(!times.length)times.push(local);
      while(pool.length<times.length)pool.push(vehicle(scene,i?-1:1));
      pool.forEach((update,j)=>update(times[j]));
    });
  };
}
