import * as T from 'three';

// Local +Z points out of the window. The sill hides the seated figure's lap.
export function windowGuest(hut){
  const sphere=new T.SphereGeometry(1,16,12),cube=new T.BoxGeometry(),mats=new Map();
  function group(parent,x,y,z){
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
  }
  function part(parent,color,x,y,z,w,h,d,shape=cube){
    if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.23}));
    const m=new T.Mesh(shape,mats.get(color));parent.add(m);
    m.position.set(x,y,z);m.scale.set(w,h,d);return m;
  }
  const oval=(...args)=>part(...args,sphere);
  const frame=group(hut,4.39,1.19,3.57);frame.rotation.y=Math.PI/2;
  const cream=0xf5dfbf,white=0xfbfafa,skin=0xe5a782,hair=0x35241f,blue=0x137cd4,navy=0x233449;
  const sash=group(frame,.434,0,.07);
  part(sash,0x284054,-.434,0,0,.868,1.218,.035);
  for(const x of [-.85,-.434,-.018])part(sash,cream,x,0,0,.04,1.22,.062);
  for(const y of [-.59,-.21,.21,.59])part(sash,cream,-.434,y,0,.87,.042,.064);
  const room=group(frame,0,0,0);
  part(room,0x130e10,0,0,-1.13,.94,1.37,.04);
  // Porcelain cistern, bowl and paper roll with a loose sheet.
  part(room,white,0,-.49,-.79,.42,.38,.18);
  oval(room,white,0,-.79,-.47,.24,.21,.33);
  oval(room,navy,0,-.645,-.47,.24,.035,.32);
  const roll=part(room,white,.335,-.36,-.12,.09,.15,.09,new T.CylinderGeometry(1,1,1,20));
  roll.rotation.z=Math.PI/2;
  part(room,white,.335,-.465,-.03,.145,.21,.006);
  part(room,0x514233,.335,-.36,-.12,.17,.047,.047);
  const guest=group(room,-.045,-.56,-.4);
  oval(guest,navy,0,0,0,.21,.145,.18);
  oval(guest,blue,0,.278,0,.232,.35,.16);
  oval(guest,0x0c55a1,0,.534,-.05,.253,.14,.188);
  const head=group(guest,0,.717,.055);
  oval(head,skin,0,0,0,.149,.194,.15);
  oval(head,hair,0,.102,-.047,.163,.133,.136);
  oval(head,0x683e32,0,-.111,.044,.124,.092,.103);
  oval(head,skin,0,-.036,.147,.031,.038,.036);
  oval(head,0x481f25,0,-.105,.145,.076,.049,.016);
  oval(head,white,0,-.088,.16,.064,.014,.008);
  for(const d of [-1,1]){
    oval(head,skin,d*.146,0,0,.023,.042,.028);
    oval(head,white,d*.061,.018,.136,.033,.029,.012);
    oval(head,navy,d*.061,.018,.147,.014,.019,.007);
    oval(head,hair,d*.061,.067,.127,.044,.01,.012).rotation.z=-d*.16;
    oval(head,hair,d*.134,.077,-.012,.026,.101,.089);
    oval(guest,0x389ff0,d*.157,.48,.052,.094,.129,.119);
    part(guest,0xb8e43a,d*.111,.355,.152,.009,.204,.01);
    oval(guest,navy,d*.125,-.03,.143,.092,.098,.225);
  }
  oval(guest,blue,.207,.274,.055,.082,.202,.094);
  oval(guest,skin,.205,.118,.186,.068,.056,.066);
  oval(guest,blue,-.236,.371,.094,.086,.157,.103).rotation.z=-.54;
  const arm=group(guest,-.288,.294,.167);
  oval(arm,blue,0,.152,0,.069,.184,.071);
  oval(arm,navy,0,.287,0,.063,.037,.066);
  oval(arm,skin,0,.356,0,.061,.073,.03);
  for(let i=0;i<4;i++)oval(arm,skin,(i-1.5)*.027,.43,0,.014,.054-.006*Math.abs(i-1),.015).rotation.z=(1.5-i)*.14;
  oval(arm,skin,-.062,.372,0,.019,.046,.019).rotation.z=.65;
  const smooth=T.MathUtils.smoothstep;
  let start=-Infinity,last=0,armed=true;
  room.visible=false;
  return (s,preview)=>{
    const dx=s.x-hut.position.x,dz=s.z-hut.position.z;
    const front=(dx-dz)*Math.SQRT1_2-4.39,side=(dx+dz)*Math.SQRT1_2-3.57;
    const range=Math.hypot(front,side,(s.air||0));
    if(preview||s.t<last){armed=true;start=-Infinity}
    last=s.t;
    if(range>25)armed=true;
    if(!preview&&armed&&front>0&&range<18&&s.t-start>4.8){
      start=s.t;armed=false;
    }
    const t=s.t-start;
    const open=smooth(t,0,.4)*(1-smooth(t,4.4,4.8));
    sash.rotation.y=open*1.66;
    room.visible=open>0;
    if(!room.visible)return;
    const wave=Math.sin(T.MathUtils.clamp(t-.4,0,4)*Math.PI*4);
    guest.rotation.x=.23*open;
    arm.rotation.z=-.16+.31*wave;
    arm.rotation.x=.31;
    head.rotation.y=T.MathUtils.clamp(Math.atan2(side,front),-.68,.68);
    head.rotation.z=.08+.038*wave;
  };
}
