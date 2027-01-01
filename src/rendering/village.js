import * as T from 'three';
import {hotels,cars,piers} from '../world/village.js';

const snow=0xf0f7ff,iron=0x292832,wood=0x502f24,glass=0x476071,cream=0xf4e8cd,concrete=0xaca899;
export function village(scene,land,replaced){
  for(const site of hotels){
    if(!land.roofs.some(r=>r.id===site.id))continue;
    const {x,z,a,y}=site,group=new T.Group(),parts=[],obj=new T.Object3D();
    replaced.add(x);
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
      const wheels=new T.InstancedMesh(new T.CylinderGeometry(.36,.36,.27,16),new T.MeshStandardMaterial({color:0x17191e}),cars.length*4);
      let tire=0;
      group.add(wheels);
      for(const [u,v,color] of cars){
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
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),parts.length);
    parts.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color))});
    mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  }
}
