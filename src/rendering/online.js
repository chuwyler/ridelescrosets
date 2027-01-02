import {projectPassenger} from '../world/shared-lifts.js';
import * as T from 'three';
import {start} from '../physics/physics.js';
import {makeStance} from '../athletes/stance.js';
import {dress} from '../athletes/outfit.js';

function label(){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=80;
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const tag=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,depthTest:false,fog:false}));
  tag.renderOrder=1000;
  tag.write=name=>{
    const c=canvas.getContext('2d');
    c.clearRect(0,0,512,80);c.font='600 46px system-ui';c.textAlign='center';
    const width=Math.min(512,c.measureText(name).width+48);
    c.fillStyle='#10233ce0';c.beginPath();c.roundRect(256-width/2,0,width,80,34);c.fill();
    c.fillStyle='white';c.fillText(name,256,56,465);map.needsUpdate=true;
  };
  return tag;
}

// Build short snow ribbons only around the camera. The server journal stays
// compact even on long descents. Drape each metre over the local height field.
function history(scene,land){
  const geometry=new T.BufferGeometry();
  const material=new T.MeshBasicMaterial({color:0x7491ac,transparent:true,opacity:.43,
    side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const mesh=new T.Mesh(geometry,material);scene.add(mesh);mesh.frustumCulled=false;
  let x=Infinity,z=Infinity,count=0,revision=-1,last=-Infinity;
  return (s,room,now)=>{
    mesh.visible=!!room;
    if(!room)return;
    const rows=room.rows;
    if(now-last<500||revision===room.revision&&count===rows.length&&Math.hypot(s.x-x,s.z-z)<18)return;
    x=s.x;z=s.z;last=now;count=rows.length;revision=room.revision;
    const data=[];
    for(let i=count-1;i>=0&&data.length<540000;i--){
      const [,,id,sport,a,b,u,v]=rows[i];
      if(sport==='ratrac'||Math.abs(u-x)>145||Math.abs(v-z)>145)continue;
      const dx=u-a,dz=v-b,len=Math.hypot(dx,dz),steps=Math.ceil(len);
      const board=sport==='board',sled=sport==='sled',width=board?.105:sled?.23:.045;
      const point=(j,o)=>{
        const px=a+j*dx/steps+o*dz/len,pz=b+j*dz/steps-o*dx/len;
        return [px,land.height(px,pz)+.045,pz];
      };
      for(const off of board||sled?[0]:[-.18,.18]){
        let l=point(0,off-width),r=point(0,off+width);
        for(let j=1;j<=steps;j++){
          const p=point(j,off-width),q=point(j,off+width);
          data.push(...l,...r,...p,...p,...r,...q);l=p;r=q;
        }
      }
    }
    geometry.dispose();geometry.setAttribute('position',new T.Float32BufferAttribute(data,3));
  };
}

export function sharedScene(scene,land,createActor,size){
  const pool=new Map(),names=[],tracks=history(scene,land),origin=new T.Vector3();
  return (local,dt,preview)=>{
    const room=preview?null:land.room,now=performance.now();
    tracks(local,room,now);
    for(const list of pool.values())for(const a of list)a.mount.visible=false;
    for(const tag of names)tag.visible=false;
    if(!room)return;
    const used=new Map();
    let i=0;
    for(const {from,to,at} of room.players.values()){
      const sport=to.sport;
      if(!pool.has(sport))pool.set(sport,[]);
      const list=pool.get(sport),index=used.get(sport)||0;
      used.set(sport,index+1);
      if(!list[index]){
        const a=createActor(sport,true);a.stance=makeStance(land);
        scene.add(a.mount);list.push(a);
      }
      const a=list[index],m=a.mount;
      dress(a,to.look);
      const s={...start(land,to),...to};
      const t=from.sport===sport&&Math.hypot(from.x-to.x,from.z-to.z)<80?Math.min(1,(now-at)/250):1;
      for(const k of ['x','z','y','air','edge','t','v','fist','spinAngle','seated','beat'])s[k]=from[k]+(to[k]-from[k])*t;
      const delta=to.heading-from.heading;
      s.heading=from.heading+Math.atan2(Math.sin(delta),Math.cos(delta))*t;
      if(to.ticket)projectPassenger(land,s,to.ticket,room.clock());
      m.visible=true;m.position.set(s.x,s.y+s.air,s.z);
      m.scale.setScalar(['board','ski'].includes(sport)?size:1);
      m.rotation.y=-s.heading+s.spinAngle+(s.switched?Math.PI:0);
      if(sport==='ski'||sport==='speed'){
        const stance=a.stance(s,dt,s.v<2.8,land.packed(s.x,s.z),s);
        if(sport==='ski')a.animate(origin,0,stance.pitch,stance.roll,{...s,stance});
        else a.animate({...s,stance},dt);
      }else a.animate(s,dt,s,land.packed(s.x,s.z));
      a.fit?.(s,dt);a.binding.update(m);
      if(!names[i]){names[i]=label();scene.add(names[i])}
      const tag=names[i++];tag.visible=Math.hypot(s.x-local.x,s.z-local.z)<300;
      if(tag.name!==s.name){tag.name=s.name;tag.write(s.name)}
      tag.position.copy(m.position);tag.position.y+=sport==='ratrac'?5.5:3.1;
      const w=Math.max(3,Math.min(22,.16*Math.hypot(s.x-local.x,s.z-local.z)));
      tag.scale.set(w,w/6.4,1);
    }
  };
}
