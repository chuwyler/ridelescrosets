import * as T from 'three';
import {hotels,cars,piers,depot,parked} from '../world/village.js';

const snow=0xf0f7ff,iron=0x292832,wood=0x502f24,glass=0x476071,cream=0xf4e8cd,concrete=0xaca899;
export function village(scene,land,replaced){
  for(const site of [...hotels,depot]){
    if(!land.roofs.some(r=>r.id===site.id))continue;
    const {x,z,a,y}=site,group=new T.Group(),parts=[],obj=new T.Object3D();
    replaced.add(site===depot?land.buildings[land.roofs.findIndex(r=>r.id===site.id)][0]:x);
    group.position.set(x,y,z);
    group.rotation.y=a;
    scene.add(group);
    function ground(u,v){
      return land.height(x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a))-y;
    }
    function box(u,h,v,w,b,d,color,roll=0,pitch=0){
      obj.position.set(u,h,v);obj.scale.set(w,b,d);obj.rotation.set(pitch,0,roll);
      obj.updateMatrix();parts.push([obj.matrix.clone(),color]);
    }
    function sign(text,u,h,v,w,b,bg,fg){
      const canvas=document.createElement('canvas');
      canvas.width=1024;canvas.height=Math.round(1024*b/w);
      const ctx=canvas.getContext('2d');
      ctx.fillStyle=bg;ctx.fillRect(0,0,1024,canvas.height);
      ctx.fillStyle=fg;ctx.font='bold '+canvas.height*.76+'px sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,canvas.height*.54,980);
      const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
      const plate=new T.Mesh(new T.PlaneGeometry(w,b),new T.MeshStandardMaterial({map}));
      plate.position.set(u,h,v);group.add(plate);
    }
    function windowBay(u,h,v,w=1.7,b=1.4,frame=cream){
      box(u,h,v,w+.16,b+.16,.14,frame);
      box(u,h,v+.08,w,b,.07,glass);
      box(u,h,v+.14,.065,b,.07,frame);
      box(u,h-b/2,v+.15,w+.28,.09,.28,snow);
    }
    function rail(u,h,v,w){
      for(let i=0;i<=Math.ceil(w/.65);i++)box(u-w/2+i*w/Math.ceil(w/.65),h+.53,v,.055,1.06,.055,iron);
      for(const j of [.2,1])box(u,h+j,v,w,.065,.08,iron);
    }
    function roof(side,half,depth,eave,slope,color){
      const run=half+1,rise=run*slope,len=Math.hypot(run,rise);
      for(let i=0;i<48;i++){
        const width=2*half*(1-i/48);
        box(0,eave+rise*(i+.5)/48,0,side?depth:width,rise/48+.01,side?width:depth,color);
      }
      for(const j of [-1,1]){
        const angle=j*Math.atan(slope);
        for(const [dy,b,c] of [[0,.4,iron],[.38,.42,snow]])
          box(side?0:j*run/2,eave+rise/2+dy,side?j*run/2:0,side?depth+2:len,b,side?len:depth+2,c,side?0:-angle,side?angle:0);
      }
    }
    if(site===hotels[0]){
      group.name='Hôtel Télécabine';
      const brick=0x603d37,gold=0xdcb666;
      box(0,4.3,0,30,18,24.4,brick);
      roof(true,12.2,30,13.3,.32,brick);
      for(const u of [-10,-8,4,9]){
        box(u,16.12,6,1,3,1,iron);
        box(u,17.68,6,1.2,.15,1.2,snow);
      }
      for(let i=-3;i<=3;i++)windowBay(i*4.3,11.65,12.24);
      for(const j of [-1,1]){
        for(let i=-3;i<=3;i++)for(const h of [4.7,8.2,11.65]){
          box(15.04*j,h,i*3, .14,1.65,1.54,cream);
          box(15.13*j,h,i*3,.08,1.53,1.42,glass);
        }
        for(const v of [-3,-1,1,3])box(j*15.05,14.52,v,.13,1.25,1.1,iron);
        box(j*11.15,6.55,12.4,7.2,6.9,.55,0x402f30);
        box(j*11.15,10,12.4,7.2,.16,.65,gold);
        for(const h of [4.7,8.35])windowBay(j*13,h,12.7);
        windowBay(j*8.2,6.45,12.7,.65,5.6);
      }
      for(let i=0;i<14;i++)box(0,3.25+i*.23,13,14,.22,1.7,i%2?0x955029:0x995831);
      box(0,8,13,15,4.4,2,brick);
      for(const u of [-3,0,3])windowBay(u,8,14.03,2.85,2.1);
      for(const u of [-3,3])windowBay(u,4.4,13.9,2.2,1.05,wood);
      box(0,10.95,13.8,14.8,1.5,.4,gold);
      sign('HÔTEL  ★★★',-4.8,11.24,14.04,4.2,.58,'#fff1cb','#782028');
      sign('RESTAURANT',-4.8,10.66,14.04,4.2,.58,'#fff1cb','#782028');
      sign('TÉLÉCABINE',2,10.95,14.04,9.4,1.16,'#fff1cb','#175284');
      sign('CHAMOIS SPORT',0,5.5,14,5,.85,'#182737','#ebb652');
      box(2,.6,13.6,34,4.5,2.8,wood);
      for(let i=-4;i<=5;i++){
        windowBay(i*3.4+1.7,1.46,15,3,2.35,wood);
        box(i*3.4,1.3,16,.22,3.35,.22,wood);
      }
      box(2,2.98,14,35,.24,5.2,iron);
      box(2,3.26,14,35,.35,5.3,snow);
      sign('École Suisse   •   Hôtel  →',16.7,4,16,5.5,1.05,'#233546','#ffffff');
      for(let i=0;i<16;i++)box(18,i*.21,20-i*.32,2,.22,.36,iron);
      for(let i=-5;i<=6;i++)for(let j=0;j<5;j++){
        const u=i*3+1.5,v=19+j;
        box(u,ground(u,v)+.04,v,.09,.045,1,0xe7ce8a);
      }
    }else if(site===depot){
      parkingDeck(group,box,sign,rail,ground);
    }else{
      group.name='Hôtel des Portes du Soleil';
      box(0,-.6,0,39.3,9.2,22,cream);
      roof(false,19.65,22,4,.79,0x874626);
      for(let i=-3;i<=3;i++)windowBay(i*4,1.85,11.03,3.38,1.8,wood);
      for(let row=0;row<4;row++){
        const n=7-row*2,h=5.45+row*3.68;
        box(0,h-1.47,11.12,n*4+.6,.32,.53,wood);
        for(let i=0;i<n;i++){
          const u=(i-(n-1)/2)*4;
          windowBay(u,h,11.06,3.22,1.65,wood);
          for(const j of [-1,1])box(u+j*1.99,h,11.21,.17,3.6,.3,wood);
        }
      }
      sign('HÔTEL    ☀    RESTAURANT',0,7.2,11.46,14,1.22,'#47251a','#fff2da');
      for(const j of [-1,1])for(const v of [-7,-2,3,8]){
        box(j*10,12.69,v,2.35,1.6,1.7,wood);
        box(j*10,13.55,v,2.5,.18,2,snow);
        box(j*11.2,12.85,v,.1,1,1.4,glass);
      }
      box(0,3.62,12.8,39,.42,4.6,wood);
      rail(0,3.83,15,39);
      for(let i=-4;i<=4;i++)box(i*4,1.65,14.8,.26,4,.26,wood);
      // Garage cut into the downhill edge of the apron.
      for(const [u,w] of piers)box(u,-4.75,38,w,8.7,9,concrete);
      box(2,-4.75,33.5,28,8.7,1,0x17191c);
      box(2,-.55,32,28,.85,22,concrete);
      box(2,-.06,32,28,.16,22,snow);
      rail(2,0,42.9,28);
      sign('PORTES DU SOLEIL   •   HÔTEL  RESTAURANT',2,-.52,43.04,17,.78,'#edeada','#27201f');
      for(const u of [-5,5]){
        for(const v of [35,38,41]){
          box(u,-1.05,v,6,.18,.26,iron);
          box(u,-1.16,v,1.75,.06,.2,0xffefb1);
        }
        for(const j of [-1,1])for(let i=0;i<6;i++)box(u+j*2.87,-5.9+i*.43,42.52,.24,.43,.1,i%2?iron:0xfacc45);
      }
    }
    if(site!==hotels[1]){
      const fleet=site===depot?parked:cars;
      const wheels=new T.InstancedMesh(new T.CylinderGeometry(.36,.36,.27,16),new T.MeshStandardMaterial({color:0x17191e}),fleet.length*4);
      let tire=0;
      group.add(wheels);
      for(const [u,v,color] of fleet){
        const h=ground(u,v);
        box(u,h+.63,v,1.85,.76,4.4,color);
        box(u,h+1.24,v+.16,1.64,.56,2.91,0x203342);
        box(u,h+1.56,v+.16,1.72,.13,2.98,color);
        box(u,h+.49,v+2.21,.53,.14,.04,cream);
        for(const j of [-1,1]){
          box(u+j*.68,h+.84,v+2.21,.4,.18,.05,0xe52d23);
          box(u+j*.82,h+1.22,v,.08,.62,.12,iron);
          for(const k of [-1,1]){
            obj.position.set(u+j*.86,h+.34,v+k*1.38);
            obj.scale.setScalar(1);obj.rotation.set(0,0,Math.PI/2);obj.updateMatrix();
            wheels.setMatrixAt(tire++,obj.matrix);
            box(u+j*1.005,h+.34,v+k*1.38,.035,.34,.34,concrete);
          }
        }
      }
    }
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),parts.length);
    parts.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color))});
    mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  }
}

function parkingDeck(group,box,sign,rail,ground){
  group.name='Télé Champéry Les Crosets';
  const metal=0xc7d0d6,black=0x171d29,yellow=0xf7bd26;
  box(0,5.92,2,74,1.32,5,concrete);
  box(0,6.69,2,74,.23,5.2,snow);
  rail(13,6.79,4.35,48);
  rail(-32,6.79,4.35,10);
  // Ribbed workshop doors, open parking bays and the Route des Crosets portal.
  for(const u of [-35,-30,-8,-3]){
    box(u,2.2,3,5,6,1,concrete);
    for(let i=0;i<10;i++)box(u,i*.5+.22,3.54,4.58,.47,.12,i===6?glass:metal);
  }
  box(12,2.35,2.8,23,6,.45,black);
  box(30,2.35,2,13,6,.45,0x11151e);
  for(const u of [0,6,12,18,24,36]){
    box(u,2.15,4,.84,6.2,4.8,concrete);
    for(let i=0;i<7;i++)box(u,.48+i*.46,6.42,.85,.46,.08,i%2?black:yellow);
  }
  for(const v of [3,4.4,5.8]){
    box(30,5.35,v,12,.55,1.42,concrete);
    box(30,5,v,3,.12,.25,cream);
  }
  sign('P    PARKING COUVERT    ↓',30,5.94,6.55,9,1.06,'#174387','white');
  sign('2,10 m',35.25,5.9,6.55,1.45,.68,'#ba2429','white');
  sign('Partagé sur le réseau   •   fait pour la Suisse.',12,4.42,6.54,21,2.8,'#273551','white');
  // Panoramic curtain wall. Reflected snowline and rows of parked cars
  // are painted once across all panes to avoid per-frame mirror renders.
  box(-19,4.6,1.8,16,11,6,metal);
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=960;
  const ctx=canvas.getContext('2d'),sky=ctx.createLinearGradient(0,0,0,960);
  for(const [p,c] of [[0,'#305da1'],[.47,'#c6e4ff'],[.74,'#f3faff'],[1,'#7890a6']])sky.addColorStop(p,c);
  ctx.fillStyle=sky;ctx.fillRect(0,0,1536,960);
  for(let k=0;k<2;k++){
    ctx.fillStyle=k?'#f3f8ff':'#85a5c7';ctx.beginPath();ctx.moveTo(0,960);
    for(let x=0;x<=1540;x+=5)ctx.lineTo(x,605+64*k+70*Math.sin(x*.008)+24*Math.sin(x*.027)+8*Math.cos(x*.21));
    ctx.lineTo(1540,960);ctx.fill();
  }
  for(let i=0;i<17;i++){
    ctx.fillStyle=i%3?'#324457':'#70849b';ctx.fillRect(i*96,811,89,52);ctx.fillRect(i*96+13,784,65,35);
    ctx.fillStyle='#afc6da';ctx.fillRect(i*96+18,789,54,22);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const mirror=new T.Mesh(new T.PlaneGeometry(15.8,10),new T.MeshStandardMaterial({map,roughness:.18}));
  mirror.position.set(-19,5,4.83);group.add(mirror);
  for(let i=0;i<=12;i++)box(-27+i*4/3,5,4.89,.07,10,.1,metal);
  for(let i=0;i<=4;i++)box(-19,i*2.5,4.9,16,.08,.12,metal);
  sign('Télé  Champéry  Les  Crosets',-19,6.6,4.99,11,.99,'#a9c9ed','#132e64');
  sign('Portes du Soleil',-19,5.55,5,4,.66,'#dfedfa','#16478b');
  box(-16,1.42,5,3.6,3,.25,iron);
  for(const j of [-1,1]){
    box(-16+j*.86,1.43,5.16,1.6,2.8,.09,glass);
    box(-16+j*.16,1.42,5.23,.05,.64,.07,metal);
    box(-16+j*2.6,1.76,7,.1,3.52,.1,metal);
  }
  box(-16,3.6,6.2,6,.28,3,metal);
  box(-16,3.81,6.2,6.1,.16,3.1,snow);
  for(let i=0;i<6;i++){
    const u=-26+i*1.35;
    for(const j of [-1,1])box(u+j*.47,.44,6,.055,.92,.055,metal);
    box(u,.9,6,1,.06,.06,metal);
  }
  for(let i=0;i<21;i++){
    const h=.32*i;
    box(-9,h,11-i*.33,2.3,.17,.36,metal);
    for(const j of [-1,1]){
      if(i%4===0)box(-9+j*1.1,h+.5,11-i*.33,.06,1,.06,iron);
      box(-9+j*1.1,h+1,11-i*.33,.075,.075,.49,iron,0,.77);
    }
  }
  // Red maintenance loader beside the booth.
  const red=0xc43227;
  box(18,1,14.8,2.3,1,4,red);
  box(18,2,14.8,1.87,1.43,2,black);
  box(18,2.22,14.8,1.91,1,2.04,glass);
  box(18,2.83,14.8,2.12,.18,2.3,red);
  box(18,3.05,14.8,.23,.28,.23,yellow);
  for(const j of [-1,1]){
    box(18+j*1.07,2.18,15.15,.18,.23,4.4,red,0,.38);
    for(const k of [-1,1]){
      box(18+j*.92,2.2,14.8+k*.98,.1,1.2,.1,red);
      box(18+j*1.11,.7,14.8+k*1.3,.49,1.1,1.12,black);
    }
  }
  box(18,.84,17.32,2.55,1,.21,iron,0,-.34);
  // Attendant kiosk, crash barrier and approach markings.
  box(22,1.35,13,4,3.5,4,concrete);
  box(22,2,13,4.09,1.15,4.09,glass);
  box(22,3.17,13,4.55,.32,4.55,metal);
  box(22,3.41,13,4.62,.22,4.62,snow);
  sign('P   •   CAISSE',22,3.05,15.34,3.2,.52,'#164983','white');
  for(let i=0;i<18;i++){
    const v=16+i,h=ground(22,v);
    if(i%2===0)box(22,h+.41,v,.12,.96,.12,iron);
    box(22,h+.78,v,.16,.3,1.03,metal);
    for(const u of [23,36])box(u,ground(u,v)+.035,v,.14,.035,1,cream);
  }
}
