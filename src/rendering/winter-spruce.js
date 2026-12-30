import * as T from 'three';
import {staticTexture} from './static-texture.js';
const width=2400,height=2400;
let high,low,atlas;

// Four byte lengths precede interleaved Int16 vertices and Uint16
// indices for the two crown meshes. The final plane is a 6-bit atlas.
export function setSpruce(bytes){
  const sizes=new DataView(bytes.buffer,bytes.byteOffset,16);
  let offset=16;
  function mesh(first){
    const v=sizes.getUint32(first,true),f=sizes.getUint32(first+4,true);
    if(!v||!f||v%14||f%6||offset+v+f>bytes.length)throw Error('Unexpected spruce mesh');
    const points=new Int16Array(bytes.buffer,bytes.byteOffset+offset,v/2).slice();
    const faces=new Uint16Array(bytes.buffer,bytes.byteOffset+offset+v,f/2).slice();
    offset+=v+f;
    if(faces.some(i=>i>=points.length/7))throw Error('Invalid spruce index');
    return [points,faces];
  }
  const detailed=mesh(0),distant=mesh(8);
  const data=bytes.subarray(offset);
  if(data.length!==width*height)throw Error('Unexpected spruce atlas size');
  for(let i=0;i<data.length;i++)if(data[i]>63)throw Error("Invalid spruce palette index");
  high=detailed;
  low=distant;
  // Keep the compact palette indices for subsequent uploads.
  atlas=data.slice();
}
function expandAtlas(data){
  // One linear luminance channel and one mask. Keeping the material
  // neutral lets each time of day tint the needles and snow separately.
  const levels=new Uint8Array(128);
  for(let i=1;i<64;i++){
    const tone=i*4;
    const g=tone+T.MathUtils.smoothstep(tone,91,140)*(67-.335*tone);
    levels[2*i+1]=255;
    levels[2*i]=Math.round(255*((g/255+.055)/1.055)**2.4);
  }
  // Expand each luminance and alpha pair with a single word store.
  const pairs=new Uint16Array(levels.buffer),pixels=new Uint16Array(data.length);
  for(let i=0;i<data.length;i++)pixels[i]=pairs[data[i]];
  return new Uint8Array(pixels.buffer);
}
export function winterTexture(){
  const source=atlas;
  const t=staticTexture(width,height,T.RGFormat,()=>expandAtlas(source));
  t.unpackAlignment=1;
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;
  t.anisotropy=1;t.needsUpdate=true;
  return t;
}

export function winterCrown(detail){
  const [raw,faces]=detail?high:low;
  const n=raw.length/7;
  const xyz=new Float32Array(3*n),uv=new Float32Array(2*n),axis=new Float32Array(4*n);
  const g=new T.BufferGeometry();
  for(let i=0;i<n;i++){
    const a=raw[i*7+5],component=[2,0,1][a];
    for(let j=0;j<3;j++)xyz[3*i+j]=raw[i*7+j]/30000;
    const u=raw[i*7+3]/30000,v=raw[i*7+4]/30000;
    uv[i*2]=u;uv[i*2+1]=v;
    const slab=raw[i*7+6]/30000;
    // The atlas has a transparent gutter. Use the encoded surface depth
    // to collapse detailed vertices onto their parent slice in the distance.
    axis[i*4+component]=1;
    axis[i*4+3]=(slab-xyz[3*i+component])*(a===2?1:.66);
    xyz[i*3]*=.66;xyz[i*3+2]*=.66;
  }
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  const tones=new Float32Array(n*3);
  for(let i=0;i<n;i++){
    const light= .67+.14*xyz[3*i+1];
    tones.set([light*.94,light,light],3*i);
  }
  g.setAttribute('color',new T.BufferAttribute(tones,3));
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setAttribute('sliceAxis',new T.BufferAttribute(axis,4));
  g.setIndex(new T.BufferAttribute(faces,1));
  g.computeBoundingSphere();
  return g;
}

// Sample the close mesh once. Keep only opaque foliage, grouped into
// horizontal slices so a rider only checks branches within their height.
function foliageSlices(){
  const {attributes:{position:p,uv},index}=winterCrown(true);
  const slices=new Map();
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
    const n=1+Math.ceil(160*Math.max(...[[a,b],[b,c],[c,a]].map(([j,k])=>
      Math.hypot(p.getX(j)-p.getX(k),p.getY(j)-p.getY(k),p.getZ(j)-p.getZ(k)))));
    for(let j=0;j<=n;j++)for(let k=0;k<=n-j;k++){
      const at=(attr,d)=>((n-j-k)*attr.array[a*attr.itemSize+d]+j*attr.array[b*attr.itemSize+d]+k*attr.array[c*attr.itemSize+d])/n;
      if(!atlas[Math.floor(at(uv,1)*height)*width+Math.floor(at(uv,0)*width)])continue;
      const x=Math.round(at(p,0)*160),y=Math.round(at(p,1)*160),z=Math.round(at(p,2)*160);
      if(!slices.has(y))slices.set(y,new Map());
      slices.get(y).set(x*512+z,[x/160,z/160]);
    }
  }
  return Array.from(slices,([y,points])=>[y,new Float32Array(Array.from(points.values()).flat())]);
}

export function branchDetector(trees){
  const slices=foliageSlices(),touching=new Set();
  const wave=v=>2*(v-Math.floor(v))-1;
  function touches(t,s){
    const dx=s.x-t.x,dz=s.z-t.z,w=t.h*t.width;
    if(dx*dx+dz*dz>(w*.35+.6)**2)return false;
    // Invert the near spruce instance rotation and the fir shader's taper.
    const c=Math.cos(t.yaw),r=Math.sin(t.yaw);
    const x=c*dx-r*dz,z=r*dx+c*dz;
    const taper=.35*wave(.1027*t.x+.0593*t.z);
    const shift=.054*wave(.1741*t.x+.0851*t.z);
    const feet=s.y+s.air-t.y+.4;
    for(const [key,points] of slices){
      const y=key/160,h=(y+shift*(1-y))*1.06*t.h-feet;
      if(h<0||h>1.85)continue;
      const scale=w*(1+taper*(y-.48));
      const radius=(h<.7?.32:.52)+scale/160;
      for(let i=0;i<points.length;i+=2)
        if((x-scale*points[i])**2+(z-scale*points[i+1])**2<=radius*radius)return true;
    }
    return false;
  }
  return s=>{
    const col=Math.floor(s.x/12),row=Math.floor(s.z/12);
    let entered=false;
    for(const t of touching)if(!touches(t,s))touching.delete(t);
    for(let j=Math.max(0,row-2);j<=Math.min(499,row+2);j++)
      for(let i=Math.max(0,col-2);i<=Math.min(499,col+2);i++){
        const t=trees[j*500+i];
        if(t&&!touching.has(t)&&touches(t,s)){
          touching.add(t);
          entered=true;
        }
      }
    return entered;
  };
}
