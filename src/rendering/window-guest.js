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
  const head=group(guest,0,.728,.076);
  // Horizontal sections from chin to crown, with a projected nose and cheekbones.
  const sections=[[-.219,.025,.038,.063],[-.205,.068,.076,.045],[-.167,.102,.108,.024],
    [-.115,.123,.134,.008],[-.048,.141,.15,0],[.018,.146,.152,-.004],
    [.094,.148,.156,-.009],[.159,.136,.148,-.015],[.207,.101,.111,-.024],[.23,.025,.04,-.03]];
  const shape=new T.PlaneGeometry(1,1,96,96),pos=shape.attributes.position;
  for(let i=0;i<pos.count;i++){
    const y=.006+pos.getY(i)*.446,a=pos.getX(i)*Math.PI*2;
    const j=sections.findIndex(r=>r[0]>=y),lo=sections[j-1],hi=sections[j];
    const at=k=>T.MathUtils.lerp(lo[k],hi[k],(y-lo[0])/(hi[0]-lo[0]));
    const x=at(1)*Math.sin(a);
    const bump=(u,v,w,h)=>Math.exp(-(((Math.abs(x)-u)/w)**2+((y-v)/h)**2));
    const relief=.032*bump(0,-.014,.021,.07)+.027*bump(0,-.045,.027,.022)
      +.015*bump(.078,-.04,.045,.036)-.011*bump(.057,.013,.039,.021);
    pos.setXYZ(i,x,y,at(3)+at(2)*Math.cos(a)+(Math.abs(a)<1.5?relief:0));
  }
  shape.computeVertexNormals();
  // Hand-drawn facial details wrap around the sculpt rather than facing the camera.
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const c=canvas.getContext('2d');c.translate(512,256);c.scale(1.13,-1.13);
  c.fillStyle='#e5ae99';c.fillRect(-460,-230,920,460);
  function fill(color,path){c.fillStyle=color;c.fill(new Path2D(path))}
  function dot(color,x,y,w,h){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.fill()}
  fill('#b68778','M-260 50 Q-130 20 -103 -63 Q-76 -102 0 -80 Q76 -102 103 -63 Q130 20 260 50 L260 -230 H-260Z');
  let seed=97;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<5400;i++){
    const x=rand()*400-200,y=rand()*175-212;
    if(y< -96+Math.max(0,Math.abs(x)-80)*.65)dot('#432f304f',x,y,.8,1.7);
  }
  for(const d of [-1,1]){
    c.save();c.scale(d,1);
    const blush=c.createRadialGradient(90,-49,1,90,-49,47);
    blush.addColorStop(0,'#e978706e');blush.addColorStop(1,'#e9787000');dot(blush,90,-49,48,44);
    fill('#432f2b','M21 47 Q54 95 102 53 Q60 79 24 38Z');
    dot('#b6796b',58,9,32,20);
    fill('#fff7f1','M29 7 Q52 41 88 12 Q63 -10 29 7');
    dot('#405564',57,12,12,14);dot('#151721',57,12,6,10);dot('white',54,18,3,3);
    fill('#73483e','M29 7 Q53 46 88 12 Q54 39 29 7');
    dot('#82504a',16,-56,7,3);
    fill('#b87968','M31 -53 Q66 -62 83 -101 Q61 -63 31 -53');
    c.restore();
  }
  fill('#914f50','M-78 -78 Q0 -113 78 -78 Q0 -265 -78 -78');
  fill('#411c26','M-73 -82 Q0 -112 73 -82 Q0 -250 -73 -82');
  fill('#fffaf0','M-68 -83 Q0 -108 68 -83 L51 -107 Q0 -131 -51 -107Z');
  fill('#d47f80','M-31 -134 Q0 -120 31 -134 Q0 -181 -31 -134');
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  head.add(new T.Mesh(shape,new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0x858585,roughness:.86})));
  oval(head,hair,0,.127,-.066,.154,.127,.139);
  for(let i=-6;i<=6;i++){
    const t=i/6;
    oval(head,i%3?hair:0x4c3731,t*.112,.202-.052*t*t,.049-.06*t*t,.041,.042+rand()*.02,.06).rotation.z=-.42;
  }
  oval(guest,0x171f29,0,.484,.12,.124,.105,.05);
  oval(guest,0x566279,.095,.226,.04,.136,.248,.116);
  part(guest,0xbac5ce,0,.204,.162,.009,.36,.01);
  for(const d of [-1,1]){
    oval(head,skin,d*.141,-.02,-.005,.023,.045,.03);
    oval(head,hair,d*.136,.083,-.035,.023,.089,.084);
    oval(guest,0x389ff0,d*.176,.486,.045,.102,.142,.129).rotation.z=d*.38;
    oval(guest,0x1252a3,d*.17,.496,.12,.078,.108,.066).rotation.z=d*.38;
    part(guest,0xb8e43a,d*.112,.289,.166,.009,.25,.01).rotation.z=-d*.09;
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
    head.rotation.x=-.235;
    head.rotation.z=-.14+.038*wave;
  };
}
