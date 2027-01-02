import {barDistance,elapsed} from '../world/shared-lifts.js';
import * as T from 'three';
import {tows} from '../world/ripaille.js';

export function surfaceLifts(scene,land){
  const steel=0x657685,black=0x212830,white=0xe4edf4;
  const up=new T.Vector3(0,1,0),obj=new T.Object3D(),dir=new T.Vector3();
  function batch(count){
    const mesh=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,12),new T.MeshStandardMaterial(),count);
    scene.add(mesh);mesh.count=0;
    function tube(a,b,r,color){
      dir.subVectors(b,a);
      obj.position.lerpVectors(a,b,.5);
      obj.scale.set(r,dir.length(),r);
      obj.quaternion.setFromUnitVectors(up,dir.normalize());
      obj.updateMatrix();
      mesh.setColorAt(mesh.count,new T.Color(color));
      mesh.setMatrixAt(mesh.count++,obj.matrix);
    }
    return {mesh,tube};
  }
  const fixed=batch(1300),moving=batch(900);
  moving.mesh.frustumCulled=false;
  const lines=tows.map(line=>{
    const {span,length,side,point,towers,heading,id}=line;
    const paint=id?0xe85321:0x087bad;
    const heights=towers.map((_,i)=>land.height(...point(i*span))+5.6);
    function at(d,l,y){
      const [x,z]=point(d,l);return new T.Vector3(x,y,z);
    }
    function cable(d,l=0){
      const i=Math.max(0,Math.min(heights.length-2,Math.floor(d/span)));
      const f=d/span-i;
      return at(d,l,heights[i]*(1-f)+heights[i+1]*f-.9*f*(1-f));
    }
    const {tube}=fixed;
    towers.forEach(([x,z],i)=>{
      const d=i*span,h=heights[i],y=land.height(x,z),l=side*2;
      tube(at(d,l,y-.3),at(d,l,h),.14,steel);
      tube(at(d,l,y),at(d,l,y+1.65),.32,paint);
      tube(at(d,l,y+1.44),at(d,l,y+1.55),.327,white);
      tube(at(d,-side*.22,h-.3),at(d,side*4.22,h-.3),.105,steel);
      if(!i||i===heights.length-1)tube(at(d,l,h-.2),at(d,l,h+.14),2,paint);
      for(const lane of [0,side*4]){
        tube(at(d,lane-.11,h-.18),at(d,lane+.11,h-.18),.19,black);
        if(i)for(let k=0;k<4;k++)tube(cable(d-span+k*span/4,lane),cable(d-span+(k+1)*span/4,lane),.036,black);
      }
    });
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=180;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#'+paint.toString(16).padStart(6,'0');ctx.fillRect(0,0,512,180);
    ctx.fillStyle='white';ctx.font='bold 52px sans-serif';ctx.textAlign='center';
    ctx.fillText(line.name.toUpperCase(),256,66);ctx.font='bold 70px sans-serif';
    ctx.fillText(line.type.toUpperCase(),256,150);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const sign=new T.Mesh(new T.BoxGeometry(2.45,.86,.09),new T.MeshBasicMaterial({map}));
    sign.position.copy(at(-.34,2*side,heights[0]-2.6));sign.rotation.y=-heading;scene.add(sign);
    function handle(d,l,anchor){
      const bar=moving.tube;
      const joint=at(d,l,anchor.y+.72);
      bar(cable(d,l),joint,.024,black);
      bar(joint,anchor,.038,paint);
      if(id)bar(at(d,l-.48,anchor.y),at(d,l+.48,anchor.y),.067,black);
      else bar(anchor,at(d,l,anchor.y+.065),.18,paint);
    }
    return s=>{
      const m=s.tow?.id===id?s.tow:null;
      const engaged=m&&m.time>=m.duration;
      const bars=new Map();
      if(engaged)bars.set(m.ticket?.trip??'local',m.d);
      if(id)for(const {to:{ticket}} of land.room?.players.values()??[]){
        if(ticket?.kind!=='bar'||bars.has(ticket.trip))continue;
        const age=elapsed(ticket,land.room.clock());
        if(age>=0)bars.set(ticket.trip,barDistance(land,age));
      }
      const spacing=length/38;
      for(let i=0;i<76;i++){
        const phase=(i*spacing+(engaged?m.d+3:(s.t||0)*3.6))%(2*length);
        const back=phase>length,d=back?2*length-phase:phase,l=back?side*4:0;
        if(!back&&[...bars.values()].some(pos=>Math.abs(d-pos)<9))continue;
        const anchor=cable(d,l);anchor.y-=2.15;
        if(Math.hypot(anchor.x-s.x,anchor.z-s.z)<360)handle(d,l,anchor);
      }
      for(const pos of bars.values()){
        if(pos>length-6)continue;
        const d=pos-.17,l=0,y=land.height(...point(pos));
        const seat=at(d,l,y+.76),grip=at(d+.54,l,y+1.12);
        moving.tube(cable(d+3),grip,.032,black);
        moving.tube(grip,seat,.043,paint);
        if(id)moving.tube(at(d,l-.53,seat.y),at(d,l+.53,seat.y),.067,black);
        else moving.tube(seat,at(d,l,seat.y+.075),.185,paint);
      }
    };
  });
  return s=>{
    moving.mesh.count=0;
    for(const draw of lines)draw(s);
    moving.mesh.instanceMatrix.needsUpdate=true;
    if(moving.mesh.instanceColor)moving.mesh.instanceColor.needsUpdate=true;
  };
}
