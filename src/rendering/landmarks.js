import {village} from "./village.js";
import * as T from 'three';
// OSM way, sign, outward bearing, floors, cladding, shutters, balcony count, roof pitch
const models=[
[274712301,'CHALET REY-BELLET',190,2,0x573a2d,0x986849,2,.44],
[274465802,'MOUNTAIN LODGE',185,4,0x905130,0,4,.45],
[554743400,'THE TÉLÉCABINE',210,3,0x83492b,0,0,0],
[824282437,'FREERIDE HOSTEL',215,3,0x442e24,0,2,.52],
[708069503,'REFUGE DE CHÉSERY',140,1,0xddd6b8,0x276153,0,.38],
[274572751,'LES MARMOTTES',185,2,0x805034,0x56351e,0,.47],
[274466103,'LE MARCHEUSON',125,2,0xf3efe2,0x304f46,1,.49],
[274465804,'LA CRÊPERIE',230,2,0x633920,0x528263,0,.48],
[1013876622,'LES CLAVETS',125,1,0x976241,0x794128,0,.49],
[274771937,'LAPISA',145,1,0xa3734b,0x5a4124,0,.39],
[275620521,'LE GUEULLHI',175,3,0xa86341,0x562f21,3,.48],
[1013876539,'LE WHITE',155,5,0xf7f2e8,0,4,.45],
[275619106,'BEAU-SÉJOUR',130,3,0x603826,0x683323,3,.53],
[242176055,'JOLIMONT',200,2,0xf6f2e9,0x633929,1,.61]
];
export function landmarks(scene,land){
 const replaced=new Set(),cube=new T.BoxGeometry(),mat=new T.MeshStandardMaterial({roughness:.82});
 village(scene,land,replaced);
 models.forEach(([id,name,deg,N,wood,shutter,bal,pitch],k)=>{
  if(id===554743400)return;
  const index=land.roofs.findIndex(r=>r.id===id);
  if(index<0)return;
  const [x,z,w,d,a]=land.buildings[index],angle=(180-deg)*Math.PI/180;
  const cross=Math.abs(Math.cos(a-angle))<.7,W=cross?d:w,D=cross?w:d;
  const front=D/2,H=N*2.94,half=W/2;
  replaced.add(x);
  const group=new T.Group();group.name=name;group.rotation.y=angle;
  const ground=(u,v)=>land.height(x+u*Math.cos(angle)+v*Math.sin(angle),z-u*Math.sin(angle)+v*Math.cos(angle));
  const base=ground(0,front);
  group.position.set(x,base+.14,z);scene.add(group);
  const oak=0x76442b,black=0x302824,ivory=0xf7f1e6,snow=0xe8f4ff,slate=0x343c46,stone=0xb7ada2;
  const trim=[0x956239,0xbe7840,0xe5aa50,0x432e25,0x477664,oak,0x524335,0x5b3924,oak,0xb18758,0x9c4b35,ivory,0x532b21,0x513125][k];
  const blocks=[],o=new T.Object3D();
  function box(u,y,v,b,h,t,c,rz=0,rx=0){
   o.position.set(u,y,v);o.scale.set(b,h,t);o.rotation.set(rx,0,rz);o.updateMatrix();
   blocks.push([o.matrix.clone(),c]);
  }
  function roof(u,y,v,b,t,slope,side=false){
   const run=(side?t:b)/2+.82,rise=run*slope,len=Math.hypot(run,rise);
   const roofColor=k===4?0x913c30:k===9?0x495968:slate;
   if(!slope){box(u,y,v,b+.6,.46,t+.6,slate);box(u,y+.28,v,b+.55,.18,t+.55,snow);return}
   for(let i=0;i<rise/.18;i++){
    const span=Math.max(.05,(side?t:b)-2*i*.18/slope);
    box(u,y+i*.18,v,side?b:span,.19,side?span:t,k===13?oak:wood);
   }
   for(const j of [-1,1]){
    for(const [dy,thick,color] of [[0,.3,roofColor],[k===9?.19:.29,k===9?.09:.31,snow]]){
     box(u+(side?0:j*run/2),y+rise/2-.21+dy,v+(side?j*run/2:0),side?b+1.75:len,thick,side?len:t+1.75,color,side?0:-j*Math.atan(slope),side?j*Math.atan(slope):0);
    }
    if(!side)for(let r=-t/2;r<=t/2;r+=1.45)box(u+j*b/2,y-.35,v+r,1.2,.19,.17,black,-j*Math.atan(slope));
   }
  }
  function rail(u,y,v,b,hue=trim){
   box(u,y,v,b,.17,1.47,hue);
   const n=Math.ceil(b/.28);
   for(let j=0;j<=n;j++)box(u-b/2+b*j/n,y+.51,v+.68,.139,.96,.09,hue);
   box(u,y+1,v+.68,b+.15,.1,.15,hue);box(u,y+1.08,v+.68,b+.16,.07,.16,snow);
   for(const j of [-1,1])box(u+j*b/2,y+.54,v,.09,.91,1.36,hue);
  }
  function pane(u,y,v,b,h,side=0,sh=false){
   const wall=(du,dy,q,width,height,depth,c)=>side?box(u+side*q,y+dy,v+du,depth,height,width,c):box(u+du,y+dy,v+q,width,height,depth,c);
   wall(0,0,.057,b+.21,h+.18,.14,black);
   wall(0,0,.14,b,h,.04,Math.sin(u*71+v+3*y)>.64?0xc79153:0x334957);
   wall(0,0,.18,.065,h,.04,trim);
   wall(0,-h/2,.13,b+.32,.1,.28,ivory);
   if(sh&&shutter)for(const j of [-1,1])wall(j*(b/2+.34),0,.08,.42,h+.14,.12,shutter);
  }
  const foundation=Math.max(6,base-Math.min(...[-1,1].flatMap(j=>[-1,1].map(l=>ground(j*half,l*front))))+1);
  box(0,-foundation/2,0,W,foundation,D,k===0?stone:ivory);
  box(0,H/2,0,W,H,D,wood);
  const modern=k===2||k===11,sideRoof=k===4||k===9;
  if(k===1||k===3||k===12)box(0,1.41,0,W+.06,2.82,D+.06,stone);
  if(k===2)box(-W*.34,H/2,0,W*.32,H,D+.1,0x49302a);
  for(let i=1;i<H/.22&&!modern;i++)box(0,i*.22,0,W+.026,.025,D+.026,black);
  const split=k===1||k===11||k===13;
  if(split){
   const frac=k===13?.59:.56;
   roof(-half*(1-frac),H,0,W*frac,D,pitch);
   roof(half*frac,H,0,W*(1-frac),D,pitch*.91);
  }else roof(0,H,0,W,D,pitch,sideRoof);
  if(pitch){
   const cx=sideRoof?-W*.13:-W*.21,cy=H+pitch*(sideRoof?D*.5:W*.3);
   box(cx,cy-.15,0,.73,2.64,.73,slate);box(cx,cy+1.2,0,.98,.17,.98,black);
   if(!sideRoof)for(const u of split?[-W*.22,W*.28]:[-.87,.87])pane(u,H+.61,front,1.04,1.04);
  }
  const bays=Math.max(3,Math.floor(W/3.12));
  for(let f=0;f<N;f++){
   const y=f*2.94;
   for(let i=0;i<bays;i++){
    const u=W*((i+.5)/bays-.5),door=f===0&&i===Math.floor(bays/2);
    pane(u,y+(door?1.09:1.42),front,f?1.33:W/bays*.69,door?2.23:f?1.46:1.79,0,f>0);
    box(u,y+1.39,-front-.05,1.38,1.47,.13,0x38454c);
   }
   for(let j=0;j<Math.floor(D/3.25);j++)for(const s of [-1,1])pane(s*half,y+1.49,D*((j+.5)/Math.floor(D/3.25)-.5),1.28,1.32,s,f>0);
   if(f>0&&f<=bal)rail(0,y,front+.67,W*(k===13?.53:.95));
   if(k===1&&f>0){
    box(half+.58,y,0,1.18,.22,D,oak);
    box(half+1.12,y+.55,0,.11,.89,D,trim);
   }
   if(f>0&&(k===10||k===12))for(let j=-2;j<=2;j++)box(j*W*.16,y+.54,front+1.47,1.33,.2,.27,0x922d2a);
  }
  if(k===0||k===3||k===10)rail(0,H,front+.65,W*.55);
  if(k===2||k===11){
   for(const u of [-half+.2,half-.2])box(u,H/2,front+.14,.35,H,.32,ivory);
   if(k===11){
    box(-W*.32,2.2,front+1,W*.31,4.4,2,ivory);
    roof(-W*.32,4.4,front+1,W*.31,2,.43);
    pane(-W*.32,1.24,front+2,2.2,2.5);
   }else for(let f=1;f<=2;f++)box(W*.16,2.94*f,front+.23,W*.6,.26,.49,0xf5cb80);
  }
  if(k===13){
   for(let i=0;i<16;i++)box(half-1.3-i*.32,.18*i,front+2.27,.34,.18,1.4,stone);
   box(half-3.7,2.5,front+2.99,5.9,.08,.09,black,-.511);
  }
  if(k===12)for(let i=0;i<24;i++)box(half-i*.18,1.5,front+.44,.09,3,.13,0xc69463);
  if([0,4,5,6,7,8,9].includes(k)){
   const span=k===4?W*.55:W*.9;
   box(0,-.18,front+1.9,span,.38,3.84,trim);
   for(let i=0;i<4;i++)for(const s of [-1,1])box(s*(span/2-.2),-2.2,front+.3+i*1.13,.24,4.45,.24,black);
   for(let i=0;i<Math.floor(span/2.6);i++){
    const u=-span/2+1.5+i*2.6;
    box(u,.82,front+2,1.84,.11,.76,oak);
    for(const j of [-1,1]){
     box(u+j*.67,.42,front+2,.12,.83,2.12,black);
     box(u,.5,front+2+j*.89,1.89,.12,.36,trim);
    }
    if((k===7||k===9||k===0)&&i%2===0){
     box(u,1.25,front+2,.05,2.5,.05,black);
     for(const j of [-1,1])box(u+j*.49,2.41,front+2,1.08,.085,1.94,k===9?0xbc2826:0xe4bb39,-j*.29);
    }
   }
   if(k===5||k===6||k===0)box(0,2.88,front+.84,W*.79,.21,2.16,slate,0,.14);
  }
  const mesh=new T.InstancedMesh(cube,mat,blocks.length);
  blocks.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))});
  mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;
  const ctx=canvas.getContext('2d');ctx.fillStyle=k===2?'#f3d08e':'#40291e';ctx.fillRect(0,0,1024,128);
  ctx.fillStyle=k===2?'#332b24':'#fff3d4';ctx.font='bold 88px Georgia';ctx.textAlign='center';ctx.fillText(name,512,95,962);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const b=Math.min(W*.6,8.4),plate=new T.Mesh(new T.PlaneGeometry(b,b/8),new T.MeshStandardMaterial({map}));
  plate.position.set(k===11?W*.1:0,N===1?2.51:k===2?7.55:2.87,front+(k===2?.17:k===5||k===6?1.94:bal?1.43:.18));group.add(plate);
 });
 return replaced;
}
