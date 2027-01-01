import {villageObstacles} from "./village.js";
import {spans} from './tram.js';
import {shapeMur} from "./mur-suisse.js";
import {chairTerrain} from "./chairs.js";
import {tows} from "./ripaille.js";
import {courseGuides} from './guides.js';
import {mountain} from './region.js';
import {roadField} from './roads.js';
import {contains} from './footprint.js';
import {pistes,pisteField,clearPistes,packedAt} from './pistes.js';
import {collider,hutIndex} from '../physics/collision.js';

// LV95 metres, x east and z south from the northwest corner of the pack.
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const rad=Math.PI/180;
export const full=[-500,-500,6500,6500];
export function inside([l,t,r,b],x,z){return x>=l&&x<=r&&z>=t&&z<=b}
export function decodeHeights(deltas,heightOffset=0){
  // Read signed deltas and reuse their storage for absolute decimetres.
  // Only high-altitude packs need the unsigned range.
  const dem=heightOffset?new Uint16Array(deltas.buffer,deltas.byteOffset,deltas.length):deltas;
  for(let row=0;row<dem.length;row+=3000){
    let height=heightOffset*10;
    for(let i=row;i<row+3000;i++){
      height+=deltas[i];
      dem[i]=height;
    }
  }
  return dem;
}
export function terrain(deltas,horizon,water,canopy,features,prepare,border){
  let expanded;
  const dem=decodeHeights(deltas,mountain.heightOffset);
  shapeMur(dem,pistes);
  // Shape the snow in the same 2 m mesh used by rendering and collision.
  for(let x=1983;x<=1999;x+=2)for(let z=4019;z<=4119;z+=2){
    const i=((z-1)/2)*3000+(x-1)/2;
    const blend=clamp((8-Math.abs(x-1991))/4,0,1)*clamp((z-4019)/8,0,1)*clamp((4119-z)/6,0,1);
    const ramp=1741.5-.18*(z-4027)-.041*Math.max(0,z-4073)+.0405*Math.max(0,Math.min(z,4113)-4101)**2;
    dem[i]=Math.round(dem[i]*(1-blend)+10*ramp*blend);
  }
  function far(x,z){
    const a=clamp((x+27000)/50,0,1199.999),b=clamp((z+27000)/50,0,1199.999);
    const col=Math.floor(a),row=Math.floor(b);
    const i=row*1201+col,u=a-col,v=b-row;
    return (horizon[i]*(1-u)+horizon[i+1]*u)*(1-v)+(horizon[i+1201]*(1-u)+horizon[i+1202]*u)*v;
  }
  function height(x,z){
    const data=expanded??dem;
    const stride=expanded?3500:3000,pad=expanded?250:0;
    const a=clamp((x-1)*.5+pad,0,stride-1.00001),b=clamp((z-1)*.5+pad,0,stride-1.00001);
    const col=Math.floor(a),row=Math.floor(b);
    const i=row*stride+col,u=a-col,v=b-row;
    // Full-detail tiles sample the survey grid at exact vertices.
    if(u===0&&v===0)return .1*data[i];
    // Same diagonal as the near terrain mesh.
    return .1*(u+v<1?data[i]*(1-u-v)+data[i+1]*u+data[i+stride]*v:
      data[i+stride+1]*(u+v-1)+data[i+1]*(1-v)+data[i+stride]*(1-u));
  }
  function slope(x,z,d=4){
    const gx=(height(x+d,z)-height(x-d,z))/(2*d),gz=(height(x,z+d)-height(x,z-d))/(2*d);
    return {gx,gz,bearing:Math.atan2(-gx,gz),degrees:Math.atan(Math.hypot(gx,gz))/rad};
  }
  const lake=(x,z)=>x>=0&&z>=0&&x<6000&&z<6000&&water[clamp(z>>1,0,2999)*3000+clamp(x>>1,0,2999)];
  const {buildings,lifts,roofs,chairs}=chairTerrain(features,height);
  const groom=pisteField();
  const huts=buildings.map(([x,z,w,d,a,y],i)=>({x,z,w,d,a,y,rings:roofs[i].rings,c:Math.cos(a),s:Math.sin(a)}));
  // LV95 2553779, 1113549. Preserve the original wall bases and
  // let the snow follow each surveyed 0.48-pitch roof out into the field.
  const wallBases=new Map();
  for(const [i,h] of huts.entries()){
    if(![274467268,274467274].includes(roofs[i].id))continue;
    h.drift=true;
    wallBases.set(i,height(h.x,h.z));
    for(let x=2741;x<=2835;x+=2)for(let z=4413;z<=4495;z+=2){
      const u=Math.abs((x-h.x)*h.c-(z-h.z)*h.s);
      const v=Math.abs((x-h.x)*h.s+(z-h.z)*h.c);
      const fade=clamp((h.w/2+.5-u)/3,0,1);
      const j=(z-1)/2*3000+(x-1)/2;
      const snow=h.y+.65-.48*Math.hypot(v,.7);
      dem[j]+=Math.round(fade*Math.max(0,10*snow-dem[j]));
    }
  }
  // Preserve the original grid for the precomputed lighting and forest layers.
  // Border deltas form one continuous stream, north, south, west, east.
  if(border){
    if(border.length!==3250000)throw Error('Invalid terrain border');
    expanded=new Int16Array(3500*3500);
    for(let i=1;i<border.length;i++)border[i]+=border[i-1];
    expanded.set(border.subarray(0,875000));
    expanded.set(border.subarray(875000,1750000),3250*3500);
    for(let j=0;j<3000;j++){
      const row=(j+250)*3500,w=1750000+j*250,e=w+750000;
      expanded.set(border.subarray(w,w+250),row);
      expanded.set(dem.subarray(j*3000,j*3000+3000),row+250);
      expanded.set(border.subarray(e,e+250),row+3250);
    }
  }
  const c=Math.SQRT1_2;
  for(const [offset,d,y] of [[0,12,1838],[9,6,1829.6]]){
    const x=2348-offset*c,z=3818+offset*c;
    const rings=[[[-13,-d/2],[13,-d/2],[13,d/2],[-13,d/2]].map(([u,v])=>[x+c*(u-v),z+c*(u+v),y])];
    huts.push({x,z,w:26,d,y,a:-Math.PI/4,c,s:-c,rings});
  }
  // Stationary metre-gauge railcar beside the Champéry platform.
  const train={x:5197.46,z:4115,w:2.74,d:18.2,a:0,c:1,s:0,y:height(5197.46,4115)+4};
  train.rings=[[[-1.37,-9.1],[1.37,-9.1],[1.37,9.1],[-1.37,9.1]].map(([a,b])=>[train.x+a,train.z+b,train.y])];
  let hutsAt=hutIndex([...huts,train]);
  function building(x,z,clearance=false){
    return hutsAt(x,z).some(b=>{
      const u=x-b.x,v=z-b.z;
      if(b.drift&&!clearance&&Math.abs(u*b.c-v*b.s)<b.w/2-2)return false;
      return Math.abs(u*b.c-v*b.s)<b.w/2+.5&&Math.abs(u*b.s+v*b.c)<b.d/2+.5&&(clearance||contains(b.rings,x,z,.5));
    });
  }
  // Deterministic scatter within canopy cells. The rendered trunks and
  // collision checks share the same coordinates.
  let seed=44;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  const trees=new Array(250000);
  for(let i=0;i<trees.length;i++){
    const x=12*(i%500)+2+random()*8,z=12*Math.floor(i/500)+2+random()*8;
    const h=canopy[Math.floor(z/6)*1000+Math.floor(x/6)];
    if(h>=4&&!building(x,z,true)&&!lake(x,z)){
      const size=Math.min(32,h*1.15+random()*4);
      trees[i]={x,z,h:size,y:height(x,z)};
    }
  }
  // Retain the original scatter exclusions so the seeded forest stays identical.
  const scatterPoles=lifts.flatMap(l=>l.chair?l.points.slice(1,-1):l.points).concat(tows.flatMap(l=>l.towers));
  const poles=lifts.flatMap(l=>l.id===8216335?
    spans.slice(1,3).map(([x,y,z])=>[x,z,y-height(x,z)]):l.chair?l.points.slice(1,-1):l.points).concat(tows.flatMap(l=>l.towers.map(([x,z])=>[x,z,5.6])));
  // The original 12 m sample may miss a stand in the other three 6 m
  // cells. Only fill such gaps where several neighbouring canopy samples
  // agree. Keep the original stream and every established stem unchanged.
  for(let i=0;i<trees.length;i++){
    if(trees[i])continue;
    const left=2*(i%500),top=2*Math.floor(i/500);
    const k=left+1000*top;
    const nw=canopy[k],ne=canopy[k+1],sw=canopy[k+1000],se=canopy[k+1001];
    const support=(nw>=4)+(ne>=4)+(sw>=4)+(se>=4);
    const h=Math.max(nw,ne,sw,se);
    // Keep the first cell on ties, in survey order.
    const peak=h===nw?k:h===ne?k+1:h===sw?k+1000:k+1001;
    if(support<2||h<6)continue;
    const x=6*(peak%1000)+2+random()*2,z=6*Math.floor(peak/1000)+2+random()*2;
    if(lake(x,z)||building(x,z,true)||scatterPoles.some(([a,b])=>(a-x)**2+(b-z)**2<4))continue;
    const size=Math.min(32,h*1.15+random()*4);
    trees[i]={x,z,h:size,y:height(x,z),infill:true};
  }
  // Preserve the uncut scatter order for cosmetic seeds. A new piste
  // should never rotate or rescale the remaining forest.
  const scatter=trees.filter(Boolean);
  clearPistes(trees);
  const streets=roadField(trees);
  for(const [i,t] of trees.entries())if(t && Math.hypot(t.x-2349,t.z-3815)<10)trees[i]=undefined;
  // Preserve the seeded scatter sequence before clearing new footprints.
  huts.push(...villageObstacles(height));
  hutsAt=hutIndex([...huts,train]);
  trees.forEach((t,i)=>{if(t&&Math.abs(t.x-2350)<100&&Math.abs(t.z-3117)<80&&building(t.x,t.z))trees[i]=undefined});
  function obstacle(x,z){
    if(building(x,z))return 'Building';
    if(poles.some(([a,b])=>(a-x)**2+(b-z)**2<.72**2))return 'Lift tower';
    const tree=trees[Math.floor(z/12)*500+Math.floor(x/12)];
    if(tree&&Math.hypot(x-tree.x,z-tree.z)<.78)return 'Tree';
    return '';
  }
  // All water cells are solid in winter. Retain the mask for
  // shading, tree exclusion and firmer contact underfoot.
  // Keep the surveyed line on maps but use only real supports for contact.
  for(const lift of lifts)if(lift.id===8216335)Object.defineProperty(lift,'supports',{
    value:spans.slice(1,3).map(([x,y,z])=>[x,z,y-height(x,z)]),configurable:true
  });
  const sweep=collider([...huts,train],poles,trees,null,height,hutsAt);
  const land={expanded,chairs,wallBases,streets,packed:(x,z)=>lake(x,z)?1:packedAt(groom,x,z),height,far,horizon,slope,lake,trees,scatter,canopy,obstacle,buildings,lifts,roofs,groom,dem,water,sweep};
  land.planachaux=buildings[roofs.findIndex(r=>r.id===274573448)];
  if(features.woodland50)land.woodland50=features.woodland50;
  prepare?.(land);
  // Keep the loading lanes and both suspended chair paths clear of crowns.
  for(const line of chairs){
    for(let d=0;d<=line.length;d+=3){
      const p=line.path(d,0),end=Math.min(d,line.length-d)<10;
      const col=Math.floor(p.x/12),row=Math.floor(p.z/12);
      for(let j=row-1;j<=row+1;j++)for(let k=col-1;k<=col+1;k++){
        const i=j*500+k,t=trees[i];
        if(!t||(!end&&t.y+t.h<p.y-4))continue;
        if(Math.hypot(t.x-p.x,t.z-p.z)<(end?11:7))trees[i]=undefined;
      }
    }
  }
  // Remove the spruce rooted in the southeast terrace of Cabane de Planachaux.
  const terraceCell=167+500*340;
  const spruce=trees[terraceCell];
  if(spruce && Math.hypot(spruce.x-2013.81,spruce.z-4085.15)<1)trees[terraceCell]=undefined;
  for(const [i,t] of trees.entries())if(t&&Math.hypot(t.x-2348,t.z-3818)<19)trees[i]=undefined;
  // The surveyed switch approach runs through one generated spruce.
  const trackCell=334*500+430;
  if(trees[trackCell]&&Math.hypot(trees[trackCell].x-5168.15,trees[trackCell].z-4013.95)<2)trees[trackCell]=undefined;
  land.guides=courseGuides(land);
  return land;
}
