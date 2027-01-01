import {rail,loop,crossing,siding,platform,village} from '../world/rail.js';

const zinc=0x89949a,steel=0x555960,iron=0x252a33,snow=0xe5edf5,blue='#153978';
export function railway(scene,land,assembly){
  // Use short batches so distant sleepers and overhead lines are culled together.
  function rails(path,main){
    let batch,wire,spacing=0;
    for(let i=1;i<path.length;i++){
      if((i-1)%14===0){batch?.finish();batch=assembly(scene)}
      const {beam,box}=batch;
      const [x,z]=path[i-1],[u,v]=path[i],len=Math.hypot(u-x,v-z);
      const dx=(u-x)/len,dz=(v-z)/len,n=Math.ceil(len/3);
      const point=(s,d,h)=>{
        const a=x+dx*s+dz*d,b=z+dz*s-dx*d;
        return [a,land.height(a,b)+h,b];
      };
      for(let j=0;j<n;j++){
        const a=len*j/n,b=len*(j+1)/n;
        for(const side of [-.5,.5]){
          beam(steel,point(a,side,.14),point(b,side,.14),.105);
          beam(zinc,point(a,side,.203),point(b,side,.203),.05);
        }
        if(z>4030)for(let d=a;d<b;d+=.78)beam(0x756b64,point(d,-.81,.04),point(d,.81,.04),.093);
      }
      if(main){
        for(;spacing<len;spacing+=31){
          const p=point(spacing,0,5.48),post=point(spacing,2.8,0);
          box(zinc,post[0],post[1]+3.45,post[2],.15,7.3,.15);
          box(steel,post[0],post[1]+.36,post[2],.42,.82,.42);
          beam(zinc,point(spacing,2.8,6.4),point(spacing,-.6,6.4),.09);
          beam(steel,point(spacing,2.8,5),point(spacing,.65,6.4),.065);
          beam(iron,p,point(spacing,0,6.5),.06);
          if(wire){
            beam(iron,wire,p,.035);
            beam(steel,[wire[0],wire[1]+.86,wire[2]],[p[0],p[1]+.86,p[2]],.03);
          }
          wire=p;
        }
        spacing-=len;
      }
    }
    batch.finish();
  }
  for(const path of [rail,loop,crossing,siding])rails(path,path===rail||path===loop);
  const {box,beam,label,finish}=assembly(scene);
  for(const path of [platform.slice(1,12),village]){
    for(let i=1;i<path.length;i++){
      const p=path[i-1],q=path[i];
      const at=([x,z],d,h)=>[x-d,land.height(x,z)+h,z];
      for(let j=0;j<4;j++)beam(0xa8a9a7,at(p,.42+j*.82,.07),at(q,.42+j*.82,.07),.81);
      beam(0xffed9b,at(p,.38,.5),at(q,.38,.5),.09);
    }
  }
  for(const [x,z] of [[5174.25,4185.72],[5168.73,4183.93],[5188.9,4053.86]]){
    const y=land.height(x,z);
    for(const d of [-.52,.52])box(iron,x+d,y+.51,z,.17,1,.18);
    box(0xc73626,x,y+.95,z,1.76,.3,.24);
    box(snow,x,y+1.13,z,1.8,.08,.27);
  }
  for(const [x,z,name] of [[5191,4110,'Champéry'],[5414,3409,'Champéry-Village']]){
    const y=land.height(x,z)+.4;
    box(zinc,x,y+1.45,z,.09,3,.09);
    for(const a of [-1,1])label(name,x+a*.07,y+2.7,z,3.8,.67,a*Math.PI/2,blue);
    for(const side of [-1,1]){
      box(iron,x,y+.28,z+side*.87,.12,.54,.12);
      box(0x794c33,x,y+.56,z,.51,.08,2.2);
      box(0x794c33,x-.23,y+.84,z,.07,.48,2.2);
    }
  }
  // Ticket office and cantilevered striped awning on the railway façade.
  box(0xc4c3b9,5188.2,1038.2,4116,1.1,5.8,6.5);
  for(let i=0;i<5;i++)box(0x223443,5188.8,1037.25,4113.8+i*1.1,.1,2.42,1);
  label('Champéry',5188.82,1040,4116,4.25,.76,Math.PI/2,blue);
  for(let i=0;i<24;i++)box(i%2?snow:0xddb471,5189.5,1038.83,4113+i*.26,1.7,.1,.26,-.25);
  finish();
  train(scene,land,assembly);
}

function train(scene,land,assembly){
  const x=5197.46,z=4115,y=land.height(x,z)+.22;
  const {box,beam,label,finish}=assembly(scene,x,y,z);
  const red=0xce192e,glass=0x192f3c;
  box(iron,0,.52,0,2.17,.45,17.5);
  for(const a of [-1,1]){
    beam(zinc,[-1.24,3.3,a*9],[1.24,3.3,a*9],.14);
    for(const b of [-1,1]){
      beam(zinc,[b*.88,2.22,a*9.14],[b*.58,3.06,a*9.14],.033);
      box(iron,b*.87,.4,a*6,.25,.26,2.8);
    }
    box(0xffeab1,0,3.48,a*8.98,.2,.19,.11);
  }
  box(snow,0,2.03,0,2.62,2.72,18);
  box(zinc,0,3.53,0,2.54,.36,17.88);
  box(snow,0,3.75,0,2.47,.12,17.72);
  for(const a of [-1,1]){
    box(red,0,.83,a*9.02,2.65,.49,.09);
    box(red,0,1.48,a*9.03,2.65,.34,.09);
    box(iron,0,.45,a*9.22,.43,.28,.57);
    box(glass,0,2.47,a*9.08,.36,1.26,.065);
    label('501',0,1.48,a*9.09,.51,.28,a>0?0:Math.PI,'#c51529');
    box(red,a*1.32,1.48,0,.06,.34,18);
    for(let j=-4;j<=4;j++)box(glass,a*1.326,2.47,j*1.86,.052,1.24,1.62);
    for(const b of [-1,1]){
      box(glass,b*.75,2.47,a*9.07,.91,1.26,.07);
      beam(zinc,[b*.45,2.28,a*9.13],[b*.91,3.05,a*9.13],.033);
      box(0xfff5c8,b*.93,1.18,a*9.13,.23,.19,.12);
      box(iron,b*.55,.22,a*6.3,.24,.46,2.3);
      box(red,b*1.35,1.97,a*5.56,.09,2.43,1.24);
      box(glass,b*1.41,2.35,a*5.56,.04,1.29,.9);
      beam(iron,[b*.44,3.8,0],[b*.44,4.53,a*1.2],.063);
      beam(iron,[b*.44,4.53,a*1.2],[b*.44,5.26,0],.063);
    }
  }
  box(iron,0,5.26,0,1.87,.07,.13);
  finish();
}
