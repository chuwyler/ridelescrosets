// Both OSM ways run downhill, joining just above the runout.
const ways=[29287628,1153913044];
export const isMur=run=>ways.includes(run.id);
const fade=x=>{const t=Math.min(1,Math.max(0,x));return t*t*(3-2*t)};

export function shapeMur(dem,pistes){
  const spans=[];
  let length=0;
  for(const id of ways){
    const points=pistes.find(r=>r.id===id)?.points;
    if(!points)return;
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[u,v]=points[i],dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
      if(!len)continue;
      spans.push({x,z,dx,dz,len,start:length});
      length+=len;
    }
  }
  // Project once onto the nearest segment so overlapping bends don't
  // build double-height moguls. Coordinates are metres on the 2 m grid.
  const left=Math.floor((spans[0].x-42)/2),right=Math.ceil((spans.at(-1).x+spans.at(-1).dx+42)/2);
  const top=Math.floor((Math.min(...spans.map(p=>p.z))-42)/2);
  const bottom=Math.ceil((Math.max(...spans.map(p=>p.z))+42)/2);
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
    const x=2*i+1,z=2*j+1;
    let nearest=40**2,along=0;
    for(const p of spans){
      const a=x-p.x,b=z-p.z;
      const t=Math.max(0,Math.min(1,(a*p.dx+b*p.dz)/(p.len*p.len)));
      const d=(a-t*p.dx)**2+(b-t*p.dz)**2;
      if(d<nearest){nearest=d;along=p.start+t*p.len}
    }
    const weight=fade((40-Math.sqrt(nearest))/6)*fade(along/22)*mogulScale(along,length);
    if(!weight)continue;
    // Warp staggered rows in world space so troughs flow across bends.
    const u=(x+1.4*Math.sin(z*.22)+2*Math.sin(x*.083+z*.09))/7.8;
    const v=(z+1.8*Math.sin(x*.15)+1.1*Math.sin(z*.18-x*.07))/7.2;
    const row=Math.round(u),a=u-row,b=v-row*.5;
    const mound=fade(1-3.9*(a*a+(b-Math.round(b))**2));
    const amplitude=1.18+.24*Math.sin(x*.39+z*.22)+.16*Math.cos(z*.53-x*.14);
    dem[j*3000+i]+=Math.round(10*weight*(amplitude*mound-.23));
  }
  return length;
}

// Preserve the original summit profile, then taper linearly by route distance.
export function mogulScale(along,length){
  return Math.min(1,Math.max(0,(.8*length-along)/(.8*length-50)));
}
