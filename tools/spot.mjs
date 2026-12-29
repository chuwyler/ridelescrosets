// Run from the checkout with a validated pack, including in a creator preview.
// npm run check:runs -- schwarzsee --route=named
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
const land=terrain(...arrays,features,world=>forestFill(world,settings.forestFill));
for(const t of land.scatter){let x=t.x-2010.38,z=t.z-4078.29;if(Math.hypot(x,z)<18)console.log(t.x,t.z,t.h,'local', (x-z)*.707,(x+z)*.707, land.trees.includes(t))}
if(land.trees.some(t=>t && Math.hypot(t.x-2010.38,t.z-4078.29)<12))throw Error('tree remains');console.log(land.trees.filter(Boolean).length)
