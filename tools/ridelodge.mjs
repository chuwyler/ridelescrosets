import {readFileSync,statSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {readPack} from '../tools/pack.mjs';
import {parseArgs} from 'node:util';
const {positionals,values:{route,search,recommend,seconds,defaultStart}}=parseArgs({allowPositionals:true,options:{
  defaultStart:{type:'boolean'},route:{type:'string'},seconds:{type:'string'},search:{type:'boolean'},recommend:{type:'boolean'}
}});
if(defaultStart && (search || recommend))throw Error('Check the default start separately from start selection');
if(!positionals.length||positionals.length>2)throw Error('Expected mountain id and optional preview directory');
const [id,project='.']=positionals;
const duration=Number(seconds??300);
if(!Number.isInteger(duration)||duration<1||duration>900||(seconds!==undefined&&route===undefined))throw Error('Use --seconds 1–900 with --route');
process.chdir(project);
const pack=readPack(id);
const hooks=registerHooks({resolve(name,context,next){
  if(name.startsWith('#mountain/'))return next(pathToFileURL(resolve('mountains',id,name.slice(10))).href,context);
  return next(name,context);
}});
const {terrain,rad,full}=await import('../src/world/terrain.js');
const {features,mountain,pisteLayer}=await import('../src/world/region.js');
const {starts,pistes}=await import('../src/world/pistes.js');
const {stepSled}=await import('../src/physics/sled.js');
const {stepRatrac,snowWorks}=await import('../src/physics/ratrac.js');
const {start}=await import('../src/physics/physics.js');
const {stepRun}=await import('../src/physics/run.js');
const {startFlight,stepFlight}=await import('../src/physics/flight.js');
const {startSpeed,stepSpeed}=await import('../src/physics/speed.js');
const {alpineAir}=await import('../src/physics/air.js');
const {forestFill}=await import('../src/rendering/forest-fill.js');
const {settings}=await import('../src/rendering/look.js');
hooks.deregister();
if(mountain.id!==id)throw Error('Incorrect mountain binding');
const arrays=['height','horizon','water','trees'].map((key,i)=>{
  const bytes=gunzipSync(readFileSync(pack.layers[key].path));
  return i<2?new Int16Array(bytes.buffer,bytes.byteOffset,bytes.length/2):bytes;
});
const land=terrain(...arrays,features,world=>forestFill(world,settings.forestFill),new Int16Array(Uint8Array.from(gunzipSync(readFileSync('src/world/border.gz'))).buffer));
{
  const {createHash}=await import('node:crypto');
  const hash=data=>createHash('sha256').update(data).digest('hex');
  // Golden values captured from the 6 km release 1c45af1, before adding the border.
  if(hash(land.dem)!=='933be4526719eabf388896f8e4ddcf7223b198a083b9c49d7d193bb3f171fd19')throw Error('Original shaped heights changed');
  const objects=[mountain.starts,land.lifts,land.roofs,land.trees.map(t=>t&&[t.x,t.z,t.h])];
  // Compare the rest of the forest against the original, allowing only the track clearance.
  if(land.trees[334*500+430])throw Error('Tree on Champéry switch');
  objects[3][334*500+430]=[5168.633187772706,4014.7659074887633,7.625638784281909];
  // Two trunks now inside the Les Crosets parking structure.
  for(const [i,x,z,h] of [[130196,2360.1030882466584,3122.8523129299283,7.934116345457732],[130197,2368.9083898477256,3123.4998292867094,8.666001896560191]]){
    if(land.trees[i]||land.obstacle(x,z)!=="Building")throw Error("Parking deck clearance");
    objects[3][i]=[x,z,h];
  }
  if(hash(JSON.stringify(objects))!=='6afa01bf83c925a11d06fecb563a05238b5fc431d32835194fd24161d2f28f85')throw Error('Start, lift, roof or tree changed');
  const grid=land.expanded;
  if(grid.length!==3500**2)throw Error('Unexpected terrain size');
  let seam=0,join=0;
  for(let j=0;j<3500;j++)for(let i=0;i<3500;i++){
    const k=j*3500+i,y=grid[k];
    if(y<5000||y>30000)throw Error('Invalid terrain at '+k);
    if(i>=250&&i<3250&&j>=250&&j<3250&&y!==land.dem[(j-250)*3000+i-250])throw Error('Core moved at '+k);
    if((i===250||i===3250)&&j>=250&&j<3250)join=Math.max(join,Math.abs(y-grid[k-1]));
    if((j===250||j===3250)&&i>=250&&i<3250)join=Math.max(join,Math.abs(y-grid[k-3500]));
    if(i&&(i<=250||i>=3250||j<250||j>=3250))seam=Math.max(seam,Math.abs(y-grid[k-1]));
    if(j&&(j<=250||j>=3250||i<250||i>=3250))seam=Math.max(seam,Math.abs(y-grid[k-3500]));
  }
  // The core has real cliff faces with up to 22 m relief between adjacent cells.
  if(join>48||seam>140)throw Error('Unexpected border discontinuity');
  console.log('Largest step across old boundary (dm)',join);
  const {move}=await import('../src/physics/physics.js');
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const s=start(land,{x:3000+2999*dx,z:3000+2999*dz,heading:0});
    s.air=4000;
    move(land,full,s,500*dx,500*dz,5000,true);
    if(s.end||!Number.isFinite(s.y))throw Error('Old boundary blocked');
    move(land,full,s,10*dx,10*dz,5000,true);
    if(s.end!=='Area boundary'||s.x!==3000+3500*dx||s.z!==3000+3500*dz)throw Error('New boundary missed');
  }
  const copy={expanded:grid.slice(),packed:()=>0},works=snowWorks(copy);
  for(const x of [-250,6250])for(const z of [-250,6250]){
    const cat={x,z,heading:0,advance:8,blade:true};
    works.stamp(cat);
    if(!copy.packed(x,z)||!cat.pile.length)throw Error('Border grooming failed');
    for(const [k,n] of cat.pile)if(copy.expanded[k]!==grid[k]+n||Math.abs(k%3500*2-499-x)>9||Math.abs(Math.floor(k/3500)*2-499-z+7.5)>9)throw Error('Misplaced heap');
  }
}
{
  const {shapeMur,mogulScale}=await import('../src/world/mur-suisse.js');
  const bumps=new Int16Array(land.dem.length);
  const length=shapeMur(bumps,pistes);
  if(mogulScale(50,length)!==1||Math.abs(mogulScale(25+.4*length,length)-.5)>1e-6||mogulScale(.8*length,length)!==0)throw Error("Incorrect mogul taper");
  if(Math.abs(length-852)>1)throw Error('Incomplete Mur Suisse route');
  for(const side of [-1,1]){
    if(land.packed(201,4230+side*37)<.95||land.packed(201,4230+side*45)>.05)throw Error('Incorrect piste width');
  }
  const runs=pistes.filter(r=>r.name.includes('Mur Suisse'));
  let along=0,peaks=0,troughs=0;
  for(const run of runs)for(let i=1;i<run.points.length;i++){
    const [x,z]=run.points[i-1],[u,v]=run.points[i],len=Math.hypot(u-x,v-z);
    for(let j=0;j<len;j+=2){
      const a=Math.floor((x+(u-x)*j/len)/2),b=Math.floor((z+(v-z)*j/len)/2);
      const rise=bumps[b*3000+a];
      if(along+j>.8*length+2&&rise)throw Error('Mogul in lower runout');
      if(rise>=6)peaks++;
      if(rise<0)troughs++;
    }
    along+=len;
  }
  if(peaks<20||troughs<40)throw Error('Missing moguls');
  console.log('Mur Suisse',length,peaks,troughs);
}
for(const sport of ['ski','board']){
  const [cx,cz]=land.planachaux;
  for(const [dx,dz] of [[8,-8],[-8,8],[8,8],[-8,-8]]){
    const x=cx+dx,z=cz+dz;
    const s={...start(land,{x,z,heading:land.slope(x,z).bearing}),sport,v:.32};
    const advance=tuck=>stepRun(land,full,s,{turn:0,tuck,brake:false,jump:false},1/120);
    for(let i=0;i<600;i++)advance(false);
    if(s.v!==0||Math.hypot(s.x-x,s.z-z)>.2)throw Error('Drift at hut '+sport+' '+dx+' '+dz+' '+s.v);
    for(let i=0;i<120;i++)advance(true);
    if(s.travel<.3)throw Error('Cannot push off at hut');
  }
}
const {boardChair,stepChair}=await import('../src/world/chairs.js');
if(land.chairs.length!==13)throw Error('Missing chairlift');
for(const line of land.chairs)for(const sport of ['ski','board']){
  const {x,z,h}=line.path(1);
  const s={...start(land,{x,z,heading:h}),sport,t:12.7};
  if(land.obstacle(x,z)||boardChair(land,{...s,sport:'sled'})||!boardChair(land,s)||s.chair.id!==line.id)throw Error('Cannot board '+line.name);
  let lifted=false;
  for(let i=0;i<50000&&s.chair;i++){
    stepChair(land,s,1/120);
    if(s.air>2){
      lifted=true;
      const p=line.carrier(s.t*4.8-s.chair.index*line.spacing);
      if(Math.hypot(p.x-s.x,p.z-s.z,p.y-s.y-s.air-3.6)>.001)throw Error('Detached rider '+line.name);
    }
  }
  if(!lifted||s.chair||s.air||land.obstacle(s.x,s.z))throw Error('Blocked exit '+line.name);
  for(let i=0;i<120;i++)stepRun(land,full,s,{turn:0,tuck:true,brake:false,jump:false},1/120);
  if(s.crashes||s.end||!Number.isFinite(s.y))throw Error('Failed runout '+line.name);
  console.log(line.name,sport,'unloaded');
}
const {tows,pickup,hook,stepTow,unhook}=await import('../src/world/ripaille.js');
for(const line of tows)for(const sport of ['ski','board']){
  const [x,z]=line.point(-3);
  const s={...start(land,{x,z,heading:line.heading+2}),sport};
  if(pickup(s)!==line||pickup({...s,sport:'sled'})||pickup({...s,air:1}))throw Error('Incorrect lift selection');
  hook(s,line);stepTow(land,s,.1);unhook(s);
  if(s.tow)throw Error('Release failed');
  hook(s,line);
  const bottom=s.y;
  for(let i=0;s.tow&&i<50000;i++){
    stepTow(land,s,1/120);
    if(i%30===0&&(s.y!==land.height(s.x,s.z)||land.obstacle(s.x,s.z)))throw Error('Blocked tow path');
  }
  if(s.tow||s.y-bottom<230)throw Error('Tow did not reach summit');
  for(let i=0;i<120;i++)stepRun(land,full,s,{turn:1,brake:false,tuck:true,jump:false},1/120);
  if(s.end||s.crashes||!Number.isFinite(s.x))throw Error('Blocked unload');
  console.log(line.name,sport,'climb',Math.round(s.y-bottom),'m');
}
const {holdsSnow,powderDepth}=await import('../src/rendering/snow-contact.js');
let covered=0;
for(let x=1950;x<=2070;x++)for(let z=4020;z<=4140;z++){
  if(land.streets.sample(x,z)<0||land.packed(x,z)>.01||land.slope(x,z).degrees>30||land.lake(x,z))continue;
  const rider={x,z,v:8,edge:0,brake:0,landing:0,sport:'ski'};
  const depth=powderDepth(land,rider,0);
  if(!holdsSnow(land,x,z)||!(depth>=.048&&depth<=.06))throw Error('Missing powder on hut road');
  covered++;
}
if(!covered)throw Error('No hut road samples');
console.log('Snow-covered road samples near Planachaux',covered);
for(const d of mountain.starts.slice(0,5))for(const sport of ['ski','board']){
const s={...start(land,{...d,heading:d.heading*rad}),sport};
for(let i=0;i<960;i++)stepRun(land,full,s,{turn:0,brake:false,tuck:true,jump:false},1/120)
console.log(d.name,sport,land.obstacle(d.x,d.z),s.end,s.crashes,s.travel.toFixed(1))
if(land.obstacle(d.x,d.z)||s.end||s.crashes||!(s.travel>10))throw Error(d.name+" failed for "+sport);
}
for(const d of mountain.starts.slice(0,5)){
  const s={...start(land,{...d,heading:d.heading*rad}),sport:'sled'};
  for(let i=0;i<600;i++)stepSled(land,full,s,{turn:0,tuck:true},1/120);
  console.log(d.name,'snowmobile',s.travel.toFixed(1),s.v.toFixed(1));
  if(!(s.travel>10)||s.end||!Number.isFinite(s.v))throw Error(d.name+' snowmobile launch');
}
const hill={height:(x,z)=>-.35*z,slope:()=>({gx:0,gz:-.35}),sweep:()=>null,packed:()=>1};
const motor=start(hill,{x:1000,z:1000,heading:0});
function ride(seconds,controls){
  for(let i=0;i<seconds*120;i++)stepSled(hill,full,motor,{turn:0,...controls},1/120);
}
ride(3,{tuck:true});
if(!(motor.y>-342&&motor.v>10))throw Error('Uphill throttle');
ride(4,{brake:true});
if(!motor.reverse||motor.v!==5)throw Error('Brake to reverse');
ride(1,{jump:true});
if(motor.v>.1)throw Error('Handbrake');
ride(2,{tuck:true,turn:1});
if(!(motor.heading>0))throw Error('Steering');

// A released load must survive a restart and change the next rider's footing.
for(const d of mountain.starts.slice(0,5)){
  const cat={...start(land,{...d,heading:d.heading*rad}),sport:'ratrac'};
  const drive=jump=>stepRatrac(land,full,cat,{turn:0,tuck:true,jump},1/120);
  for(let i=0;i<600;i++)drive(i===0);
  console.log(d.name,'Ratrac',cat.travel.toFixed(1),cat.load,cat.pile?.length);
  if(!(cat.travel>8&&cat.blade&&cat.pile?.length))throw Error('Blade loading');
  const [index,n]=cat.pile.reduce((a,b)=>a[1]>b[1]?a:b);
  const x=index%3500*2-499,z=Math.floor(index/3500)*2-499,y=land.height(x,z);
  drive(true);
  for(let i=0;i<180;i++)drive(false);
  const rider=start(land,{x,z,heading:0});
  if(cat.blade||n<4||rider.y!==y||land.packed(...cat.pass[1])<.99)throw Error('Groomed terrain lost');
}

// Sum decimetre samples over equal-area grid cells. A half unit can round up.
for(const d of mountain.starts.slice(0,5)){
  const a=d.heading*rad,c=Math.cos(a),s=Math.sin(a);
  for(const advance of [5,12,20,30]){
    const trial={x:d.x,z:d.z,heading:a,blade:true,advance};
    const field={dem:new Int16Array(3000*3000)};
    snowWorks(field).stamp(trial);
    const cx=d.x+7.5*s,cz=d.z-7.5*c;
    let previous=0;
    for(let x=2*Math.floor(cx/2)-9;x<cx+9;x+=2)
      for(let z=2*Math.floor(cz/2)-9;z<cz+9;z+=2){
        const u=x-cx,v=z-cz;
        previous+=Math.round(10*Math.min(2.6,.13*advance)*
          Math.max(0,1-((u*c+v*s)/6.45)**2-((u*s-v*c)/5.55)**2)**2);
      }
    const actual=trial.pile.reduce((sum,[,n])=>sum+n,0);
    if(actual!==Math.round(previous*1.5))throw Error('Unexpected snow volume');
    if(advance===20)console.log(d.name,'heap m³',previous*.4,actual*.4);
  }
}

const {beginTransfer,advanceTransfer,toggleVehicle,walk}=await import('../src/physics/parking.js');
for(const sport of ['sled','ratrac']){
  for(const d of mountain.starts.slice(0,5)){
    const vehicle={...start(land,{...d,heading:d.heading*rad}),sport};
    let state=vehicle;
    for(const exiting of [true,false]){
      state=beginTransfer(land,state);
      if(!state.transfer)throw Error('Cannot start transfer '+state);
      let opened=false;
      for(let i=0;i<500&&state.transfer;i++){
        opened||=state.transfer.door>.99;
        state=advanceTransfer(land,state,1/120);
        if(!Number.isFinite(state.y))throw Error('Invalid step height');
      }
      if(!opened||state.transfer||!!state.parked!==exiting)throw Error('Incomplete transfer');
    }
    const driver=toggleVehicle(land,vehicle);
    if(!driver.parked)throw Error(sport+' exit at '+d.name+': '+driver);
    if(toggleVehicle(land,driver).sport!==sport)throw Error('Remount failed');
    for(let i=0;i<30;i++)walk(land,full,driver,{turn:0,tuck:true},1/120);
    if(!Number.isFinite(driver.y)||driver.parked.x!==d.x)throw Error('Parking');
    if(typeof toggleVehicle(land,{...vehicle,v:12})!=='string')throw Error('Moving exit');
  }
}
for(const d of [...mountain.starts.slice(0,5),{x:-240,z:3400,heading:149}]){
  for(const [init,advance] of [[startFlight,stepFlight],[startSpeed,stepSpeed]]){
    const s=init(land,{...d,heading:d.heading*rad});
    for(let i=0;i<240;i++)advance(land,full,s,{turn:0,tuck:true},1/120);
    if(!Number.isFinite(s.y+s.air+s.v)||!(s.travel>0))throw Error('Wing launch failed at '+d.x);
  }
}

const {boardTram,stepTram,cabin,cable,length,half,valley,platform}=await import('../src/world/tram.js');
for(const lane of [-1,1]){
  for(let d=0;d<=length;d++){
    const {x,y,z}=cable(d,lane);
    for(const a of [-4,0,4])for(const b of [-1.75,1.75]){
      if(!(y-8>land.height(x+a,z+b)))throw Error('Cable car hits terrain at '+x);
    }
  }
  for(const t of land.trees)if(t&&t.x>=3217&&t.x<=5172){
    const p=cable(5172-t.x,lane);
    if(Math.abs(t.z-p.z)<4&&t.y+t.h>p.y-9)throw Error('Tree in cableway');
  }
}
for(const sport of ['ski','board'])for(const speed of [1,10]){
  const s={...start(land,valley),sport,t:speed===1?0:half+50};
  for(const up of [true,false]){
    if(!boardTram(land,s)||s.tram.up!==up||platform(s))throw Error('Boarding failed');
    s.tram.speed=speed;
    let ticks=0,walked=false,fastened=false;
    while(s.tram&&ticks++<40000){
      const before=[s.x,s.y+s.air,s.z];
      stepTram(land,s,1/120);
      if(s.tram?.exit!=null||!s.tram){
        if(!(Math.hypot(s.x-before[0],s.y+s.air-before[1],s.z-before[2])<.05))throw Error('Exit discontinuity');
        if(!s.tram)break;
        walked||=s.tram.stride>0;
        fastened||=s.tram.fit>.95;
        continue;
      }
      const t=s.t+s.tramOffset,p=cabin(t,s.tram.lane),q=cabin(t,-s.tram.lane);
      if(Math.abs(p.d+q.d-length)>1e-6||Math.abs(s.y+s.air-p.y+7.85)>1e-6||s.x!==p.x||s.z!==p.z||!(s.air>0))throw Error('Tram synchronisation');
    }
    if(!walked||!fastened||s.tram||s.sport!==sport||s.air||land.obstacle(s.x,s.z)||platform(s)!==(up?'down':'up'))throw Error('Tram exit');
  }
  console.log('Champéry round trip',sport,speed+'×');
}

const {rail,loop,crossing,siding}=await import('../src/world/rail.js');
const joins=(line,p)=>line.some(([x,z])=>x===p[0]&&z===p[1]);
if(!joins(rail,loop[0])||!joins(loop,crossing[0])||!joins(rail,crossing.at(-1))||!joins(loop,siding.at(-1)))throw Error('Disconnected railway');
if(!land.obstacle(5197.46,4115)||!land.sweep(5194,4115,6,0,1036,0,true))throw Error('Train collision');
