import {roadsLayer} from './region.js';
import {vectorGrid} from './vector-grid.js';
export const roads=roadsLayer.roads;
export const widths={secondary:6.8,residential:4.8,unclassified:4.4,service:3.6};
export function roadsOnMap(ctx){
  ctx.save();ctx.lineJoin=ctx.lineCap='round';
  for(const casing of [true,false])for(const {kind,points} of roads){
    ctx.strokeStyle=casing?'#35404c98':'#fff9e8';
    ctx.lineWidth=widths[kind]+(casing?5:0);
    ctx.beginPath();for(const p of points)ctx.lineTo(...p);ctx.stroke();
  }
  ctx.restore();
}
// One continuous distance field draped directly on the terrain triangles.
// Avoid z-fighting and ensure that intersections merge without seams.
// Retain the original sub-texel alignment for road shoulders.
const {width:W,height:H,left,top,dx,dz}=vectorGrid(roads,1.25,1.125,.5,.25);
export function roadField(trees){
  // Keep only blocks touched by roads for vegetation queries.
  // The renderer needs the full raster only while uploading the texture.
  const cols=Math.ceil(W/32),blocks=new Array(cols*Math.ceil(H/32));
  function at(i,j){
    const tile=blocks[(j>>5)*cols+(i>>5)];
    return tile?tile[(j&31)*32+(i&31)]:0;
  }
  function raster(){
    const data=new Uint8Array(W*H);
    blocks.forEach((tile,index)=>{
      const x=index%cols*32,y=Math.floor(index/cols)*32;
      const width=Math.min(32,W-x);
      for(let j=0;j<32&&j+y<H;j++){
        data.set(tile.subarray(j*32,j*32+width),(j+y)*W+x);
      }
    });
    return data;
  }
  for(const {kind,points} of roads)for(let k=1;k<points.length;k++){
    const [x,z]=points[k-1],[u,v]=points[k],a=u-x,b=v-z,l=a*a+b*b;
    const r=widths[kind]*.5,pad=r+4;
    const west=Math.min(x,u)-pad,east=Math.max(x,u)+pad;
    const north=Math.min(z,v)-pad,south=Math.max(z,v)+pad;
    function margin(X,Z){
      const t=l?Math.max(0,Math.min(1,((X-x)*a+(Z-z)*b)/l)):0;
      const tx=X-x-t*a,tz=Z-z-t*b;
      // Outside the four metre falloff even the rounded byte is zero.
      if(tx*tx+tz*tz>pad*pad)return -4;
      return r-Math.hypot(tx,tz);
    }
    for(let j=Math.max(0,Math.floor((north-top)/dz));j<H&&j<(south-top)/dz;j++){
      for(let i=Math.max(0,Math.floor((west-left)/dx));i<W&&i<(east-left)/dx;i++){
        const m=margin(left+(i+.5)*dx,top+(j+.5)*dz);
        if(m<=-4)continue;
        const tile=blocks[(j>>5)*cols+(i>>5)]??=new Uint8Array(1024);
        const pixel=(j&31)*32+(i&31);
        tile[pixel]=Math.max(tile[pixel],Math.round(128+32*m));
      }
    }
    for(let j=Math.max(0,Math.floor(north/12));j<500&&j<south/12;j++){
      for(let i=Math.max(0,Math.floor(west/12));i<500&&i<east/12;i++){
        const t=trees[j*500+i];
        if(t&&margin(t.x,t.z)>-.78)trees[j*500+i]=undefined;
      }
    }
  }
  function sample(x,z){
    const a=(x-left)/dx-.5,b=(z-top)/dz-.5;
    if(a<0||a>=W-1||b<0||b>=H-1)return -4;
    const i=Math.floor(a),j=Math.floor(b),u=a%1,v=b%1;
    return (((1-u)*at(i,j)+u*at(i+1,j))*(1-v)+((1-u)*at(i,j+1)+u*at(i+1,j+1))*v-128)/32;
  }
  return {raster,width:W,height:H,sample};
}
