import {boarding,elapsed} from '../world/shared-lifts.js';
import {wardrobe} from "./wardrobe.js";
import {multiplayer} from "./online.js";
import {boardTram,stepTram,platform} from '../world/tram.js';
import {boardChair,stepChair} from "../world/chairs.js";
import {pickup,hook,unhook,stepTow} from "../world/ripaille.js";
import flagArt from './flag.js';
import {beginTransfer,advanceTransfer,walk as walkDriver} from '../physics/parking.js';
import {stepRatrac} from '../physics/ratrac.js';
import {stepSled} from '../physics/sled.js';
import {branchDetector} from '../rendering/winter-spruce.js';
import {raceAction,raceMenu} from '../race/menu.js';
import {forestFill} from '../rendering/forest-fill.js';
import {settings} from '../rendering/look.js';
import {defaultDate,defaultHour} from '../rendering/daylight.js';
import {summitPreview} from './summit.js';
import {alpineAir} from '../physics/air.js';
import {renderBudget} from '../rendering/resolution.js';
import {stepLanding} from '../physics/landing.js';
import {gamepad} from './gamepad.js';
import {controllerMenu} from './controller-menu.js';
import {controls,frameClock} from './controls.js';
import {touchControls} from './touch.js';
import {load,LayerError} from '../world/load.js';
import {relief,miniPistes,compass,planner,selectSport,el} from './map.js';
import {view} from '../rendering/view.js';
import {startSpeed,stepSpeed} from '../physics/speed.js';
import {startFlight,stepFlight} from '../physics/flight.js';
import {start} from '../physics/physics.js';
import {stepRun} from '../physics/run.js';
import {sound} from './sound.js';
import {count,setupCounts} from './count.js';

function timeLabel(hour){
  const minutes=Math.round(hour*60)%1440;
  return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
}
function error(e){
  document.body.dataset.mode='loading';
  el('loading').classList.add('failed');
  el('message').textContent='Could not load the mountain. Use a recent browser with WebGL 2 enabled.';
  console.error(e);
}
function retryDownload(){
  document.body.dataset.mode='loading';
  el('loading').classList.add('failed');
  el('message').textContent='Could not download the mountain. Check your connection.';
  const retry=document.createElement('button');
  retry.textContent='Retry';
  el('loading').append(retry);
  return new Promise(resolve=>{
    retry.onclick=()=>{
      retry.remove();
      el('loading').classList.remove('failed');
      resolve();
    };
  });
}
async function init(){
  for(const logo of document.querySelectorAll('.hutLogo'))logo.src=flagArt;
  const about=el('credits');
  if(COUNT_RUNS)setupCounts(el('excludeCounts'));
  function showAbout(build=false){
    const creator=el('creator');
    for(const panel of about.querySelectorAll('details'))panel.open=build&&panel===creator;
    about.showModal();
    about.scrollTop=0;
    if(build){
      creator.querySelector('summary').focus();
      creator.scrollIntoView({block:'start'});
    }
  }
  el('creditsButton').onclick=()=>showAbout();
  el('makeMountain').onclick=()=>showAbout(true);
  const hour=el('hour');
  hour.value=defaultHour;
  function showHour(){
    const text=timeLabel(hour.valueAsNumber);
    el('timeLabel').value=text;
    hour.setAttribute('aria-valuetext',text);
  }
  hour.oninput=showHour;
  showHour();
  const ride=el('mapToggle'),label=ride.textContent;
  const jacket='Ember';
  selectSport();
  const friends=RACE_ROUTES&&['https:','http:'].includes(location.protocol)?raceAction(ride):null;
  el('planner').inert=false;
  // Let players choose the rider and time before the terrain arrives.
  // Keep these choices across retries and unlock the map only when safe.
  let land,cache;
  while(!land){
    const requests=new AbortController();
    let slow,restart=false;
    document.body.dataset.mode='map';
    if(COUNT_RUNS){
      ride.disabled=true;
      ride.setAttribute('aria-live','polite');
      ride.setAttribute('aria-busy','true');
      ride.textContent=label;
      // A slow connection can still finish. Never discard its progress
      // just because a download took longer than expected.
      slow=setTimeout(()=>{
        ride.removeAttribute('aria-busy');
        ride.textContent='Still loading · Retry';
        ride.disabled=false;
        ride.onclick=()=>{restart=true;requests.abort()};
      },20000);
    }
    try{
      land=await load(cache,world=>forestFill(world,settings.forestFill),requests);
    }catch(e){
      if(!(e instanceof LayerError))throw e;
      clearTimeout(slow);
      if(!restart)await retryDownload();
      cache='reload';
    }finally{
      clearTimeout(slow);
      ride.onclick=null;
      ride.disabled=true;
    }
  }
  land.crownWidth=settings.crownWidth;
  const mapImage=relief(land),fx=sound(land),brush=branchDetector(land.trees);
  const inputs=controls(),clock=frameClock({steadyMotion:true}),budget=renderBudget(),ctx=el('mini').getContext('2d');
  const alpine=new URLSearchParams(location.search).get("look")==="alpine";
  let sport,mode,drop,area,draw,s,points=[];
  const resetTouch=touchControls(el('touch'),inputs,()=>mode==='ski');
  const poll=gamepad();
  let usingPad=false,padJump=false,padDescend=false;
  let lastPad,waitForRelease={};
  function resetPad(){
    padJump=padDescend=false;
    const {turn,tuck,brake}=lastPad??{};
    waitForRelease={turn,tuck,brake};
  }
  let captionTimer,trick=false;
  const held=new Set(),button=el('spin');
  function spin(angle){
    if(mode==='ski'&&!s.tram&&!s.chair&&!s.tow&&!s.fall&&!s.air&&(sport==='ski'||sport==='board'))trick=angle;
  }
  button.onpointerdown=e=>{
    if(e.button!==0)return;
    button.setPointerCapture(e.pointerId);held.add(e.pointerId);spin(360);
  };
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>held.delete(e.pointerId);
  button.oncontextmenu=e=>e.preventDefault();
  button.onclick=e=>{if(!e.detail)spin(360)};
  el('halfSpin').onclick=()=>spin(180);
  function park(){
    if(mode==="ski"&&!race?.active&&(sport==="ski"||sport==="board")){
      if(s.tram){if(s.tram.exit!=null)return;
        if(s.tram.ticket){
          if(!s.tram.ticket.leader)return;
          s.tram.fast=!(s.tram.fast??s.tram.speed===10);
        }else s.tram.speed=s.tram.speed===1?10:1;hud();return}
      if(boardTram(land,s)){trick=false;fx.stopGulp();release();hud();return}
      const line=pickup(s);
      if(s.tow)unhook(s);else if(line)hook(s,line);else return;
      trick=false;release();hud();return;
    }
    if(mode!=='ski'||s.transfer||!['sled','ratrac'].includes(sport))return;
    const next=beginTransfer(land,s);
    if(typeof next==='string'){
      clearTimeout(captionTimer);el('voiceLine').textContent=next;
      captionTimer=setTimeout(()=>el('voiceLine').textContent='',2100);
      return;
    }
    s=next;
    release();clock.reset(performance.now());setControls();addPoint();hud();
  }
  el('park').onclick=park;
  el('blade').onclick=()=>{if(mode==='ski'&&sport==='ratrac')s.toggleBlade=true};
  window.addEventListener('keyup',e=>{if(e.code==='PageUp')held.delete('key')});
  function shout(key){
    if(mode!=='ski')return;
    if(key==='KeyH'){s.saluteAt=performance.now();s.drinkTime=s.sip=0}
    fx.shout(key);
    el('voiceLine').textContent=key==='KeyH'?'Hack the planet!':'Arr Harr!';
    clearTimeout(captionTimer);
    captionTimer=setTimeout(()=>el('voiceLine').textContent='',key==='KeyH'?1800:2600);
  }
  el('hack').onclick=()=>shout('KeyH');
  el('arr').onclick=()=>shout('KeyA');
  function set(next){
    held.clear();trick=false;fx.quiet();el('voiceLine').textContent='';
    resetPad();
    mode=document.body.dataset.mode=next;
    resetTouch();inputs.reset();fx.update({lean:0},false);
    clock.reset(performance.now());
  }
  const preview=summitPreview(land,fx,(state,frame)=>{
    draw??=view(land,el('mountain'),alpine,undefined,hour.valueAsNumber);
    draw({...state,date:defaultDate},0,2,frame);
  });
  set('map');
  function spawn(){
    const state=sport==='flight'?startFlight(land,drop):sport==='speed'?startSpeed(land,drop):start(land,drop);
    const day=defaultDate;
    if(sport==='flight'||sport==='speed')state.wind=alpineAir(hour.valueAsNumber,day);
    Object.assign(state,{sport,jacket,hour:hour.valueAsNumber,date:day});
    if(drop.tram)boardTram(land,state);
    return state;
  }
  let waiting=false,flying=false;
  function setControls(walking=false,announce=true){
    el('altitude').hidden=false;
    el('park').disabled=!!s.transfer;
    el('park').title='Get off or back on (E)';
    el('park').hidden=sport!=='sled'&&sport!=='ratrac';
    el('park').textContent=s.parked?'Get on · E':'Get off · E';
    el('blade').hidden=sport!=='ratrac'||!!s.parked;
    el('blade').textContent=s.blade?'Raise blade':'Lower blade';
    el('blade').setAttribute('aria-pressed',String(!!s.blade));
    el('halfSpin').hidden=el('spin').hidden=sport!=='ski'&&sport!=='board';
    const flight=sport==='flight',board=sport==='board',speed=sport==='speed';
    el('finish').hidden=!walking;
    el('journey').textContent=flight?'Flown':'Distance';
    el('measure').textContent=walking?'Walked':flight?'Clearance':'Descent';
    waiting=speed&&!s.launched;
    flying=speed&&!!s.air;
    const [turn,drive,brake,action]=s.parked?['Turn','Walk','Back','']:sport==='ratrac'?['Steer','Drive','Brake / Reverse',s.blade?'Raise blade':'Lower blade']:sport==='sled'?['Steer','Throttle','Brake / Reverse','Handbrake']:walking?['Turn','Walk','Back','Finish']:
      flight?['Bank','Speed','Brake','Descend']:
      flying?['Bank','Dive','Flare','Descend']:
      ['Carve',speed?(waiting?'Boost':'Tuck'):board?'Pump':'Push','Brake','Jump'];
    for(const [key,label] of [['KeyS',brake],['KeyW',drive],['Space',action]])
      document.querySelector('[data-key='+key+']').textContent=s.parked?label:sport==='ratrac'?({KeyW:'Drive',KeyS:'Brake/R',Space:s.blade?'Raise':'Lower'})[key]:sport==='sled'?({KeyW:'Gas',KeyS:'Brake/R',Space:'Slide'})[key]:label;
    document.querySelector('[data-key=Space]').hidden=!!s.parked;
    const actions=[['← / →',turn],['W',drive],['S',brake],['Space',action],['R','Restart'],['Esc','Pause']];
    if(!el('park').hidden&&!usingPad)actions[3]=['E',s.parked?'Get on':'Get off'];
    if(usingPad){
      const buttons=['Stick','RT','LT','A / ×','Y / △','Esc'];
      actions.forEach((a,i)=>a[0]=buttons[i]);
      actions.push(['X / □','Map']);
    }
    el('help').replaceChildren(...actions.map(([key,action])=>{
      const pair=document.createElement('span'),kbd=document.createElement('kbd');
      kbd.textContent=key;pair.append(kbd,' '+action);return pair;
    }));
    if(!announce)return;
    // Briefly show new bindings on launch and again when the pilot can walk.
    el('help').getAnimations().forEach(animation=>animation.cancel());
    el('help').hidden=flight&&!walking;
    el('help').style.opacity=waiting?'1':'';
    if(!waiting&&!el('help').hidden)el('help').animate([{opacity:1,offset:0},{opacity:1,offset:.88},{opacity:0}],7500);
  }
  const online=multiplayer(land,fx,()=>s);
  wardrobe(land,preview.invalidate);
  ride.addEventListener("click",e=>{if(!online.valid())e.stopImmediatePropagation()},true);
  el("nickname").onkeydown=e=>{e.stopPropagation();if(e.key==="Enter")ride.click()};
  const plannerUI=planner(land,mapImage,(point,region,activity)=>{
    if(!online.valid()){el("mapBack").click();el("nickname").reportValidity();return}
    sport=activity;drop=point;area=region;
    try{
      draw??=view(land,el('mountain'),alpine,undefined,hour.valueAsNumber);
      go();
    }catch(e){error(e)}
  });
  miniPistes(mapImage,land);
  ride.textContent=label;
  ride.removeAttribute('aria-busy');
  ride.disabled=false;
  ride.removeAttribute('aria-live');
  const miniButton=el('miniButton');
  const marks=new Path2D();
  for(let i=1;i<24;i++){
    if(i%6===0)continue;
    const angle=i*Math.PI/12,length=155;
    marks.moveTo(168*Math.sin(angle),-168*Math.cos(angle));
    marks.lineTo(length*Math.sin(angle),-length*Math.cos(angle));
  }
  // The planner needs the full point list. The live minimap can
  // retain the same path and append just the newest segment.
  let routeInk;
  function addPoint(){
    routeInk.lineTo(s.x,s.z);
    points.push([s.x,s.z]);
  }
  function release(){
    resetTouch();inputs.reset();resetPad();
  }
  function launch(state){
    delete document.body.dataset.walk;
    preview.unlock();fx.unlock();s=state;setControls();points=[[s.x,s.z]];
    routeInk=new Path2D();routeInk.moveTo(s.x,s.z);
    set('ski');budget();draw(s);hud();
    // Do not advance the new run by the time spent compiling shaders.
    clock.reset(performance.now());
  }
  const race=RACE_ROUTES&&friends?raceMenu({
    home:back,release,invalidate:preview.invalidate,freeze:()=>set('waiting'),
    launch(session,pose){
      sport=session.sport;area=[-500,-500,6500,6500];
      draw??=view(land,el('mountain'),alpine,undefined,session.hour);
      launch({...start(land,pose),...pose,sport,jacket:session.id,hour:session.hour,date:defaultDate,race:session});
    },
    reset(pose){
      s={...s,...start(land,pose),...pose};
      routeInk.moveTo(s.x,s.z);
      if(mode==='waiting')set('ski');
      clock.reset(performance.now());
    }
  },RACE_ROUTES,plannerUI.relief,friends):null;
  function go(){
    if(race?.active)return;
    launch(spawn());
    online.join();
    if(COUNT_RUNS)count(sport);
  }
  function stop(){
    if(race?.active)return race.pause();
    const paused=!s.end;
    set(paused?'paused':'end');
    el('title').textContent=paused?'Paused':s.end;
    el('resume').hidden=!paused;
    const distance={ski:'Skied',board:'Ridden',flight:'Flown',speed:'Distance',sled:'Ridden',ratrac:'Groomed'}[sport];
    const stats=[['Time',timeLabel(s.hour)],[distance,Math.round(s.travel)+' m'],
      ['Descent',Math.round(s.descent)+' m'],['Top speed',Math.round(3.6*s.top)+' km/h']];
    if(s.walk?.anchor)stats.push(['Walked',Math.round(s.walk.travel)+' m']);
    el('summary').replaceChildren(...stats.map(([label,value])=>{
      const cell=document.createElement('div'),key=document.createElement('dt'),amount=document.createElement('dd');
      key.textContent=label;amount.textContent=value;cell.append(key,amount);
      return cell;
    }));
  }
  function back(){
    online.leave();
    if(mode==='route')plannerUI.closeRoute();
    set('map');plannerUI.home(points);preview.enter();
  }
  function reading(id,value){
    const label=el(id);
    if(label.textContent!==value)label.textContent=value;
  }
  function hud(){
    const speed=s.tram?s.tram.velocity||0:s.walk?.onFoot?s.walk.speed||0:s.v;
    const metrics=land.room.status+" · "+Math.round(s.y+s.air)+' m ASL · '+Math.round(3.6*Math.abs(speed||0))+' km/h';
    let status='';
    if(s.tram){
      const t=Math.ceil(s.tram.remaining);
      status=s.tram.exit!=null?(s.tram.fit>0?'Fastening bindings':'Walking to the snow'):
        (s.tram.up?'Croix de Culet':'Champéry')+' · '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
    }else if(s.chair){
      status=land.chairs[s.chair.id].name;
      if(s.t<s.chair.start)status+=' · Next chair in '+Math.ceil(s.chair.start-s.t)+' s';
    }
    const [,ride]=boarding(s);
    if(ride?.ticket){
      const ticket=ride.ticket;
      const count=1+[...land.room.players.values()].filter(p=>p.to.ticket?.trip===ticket.trip).length;
      const wait=Math.ceil(-elapsed(ticket,ride.clock()));
      if(s.chair)status=land.chairs[s.chair.id].name;
      if(s.tow)status='Ripaille T-bar';
      status+=' · '+count+' aboard'+(wait>0?' · Leaves in '+wait+' s':'');
    }
    let nearest='',best=Infinity;
    for(const {to:p} of land.room.players.values()){
      const dx=p.x-s.x,dz=p.z-s.z,d=Math.hypot(dx,dz,p.y+p.air-s.y-s.air);
      if(d>=best)continue;
      best=d;
      const turn=Math.atan2(dx,-dz)-s.heading;
      const arrow='↑↗→↘↓↙←↖'[Math.round(turn*4/Math.PI)&7];
      nearest=p.name+' · '+(d<2?'Right here':arrow+' '+Math.round(d)+' m');
    }
    reading('altitude',[status,metrics,nearest].filter(Boolean).join('\n'));
    if(sport==='ski'||sport==='board')el('halfSpin').hidden=el('spin').hidden=!!s.tram;
    if(sport==="ski"||sport==="board"){
      const line=pickup(s),button=el("park");
      const stop=platform(s);
      button.hidden=s.tram?.exit!=null||s.tram?.ticket?.leader===false||!!race?.active||!(line||s.tow||s.tram||stop);
      if(!button.hidden){reading("park",s.tram?(s.tram.speed===1?'10× · E':'1× · E'):stop?(stop==='up'?'Ride up · E':'Ride down · E'):s.tow?"Let go · E":line.type+" · E");button.title=button.textContent}
    }

    if(s.walk){
      const phase=!s.walk.anchor?'landing':s.walk.onFoot?'walking':'ready';
      if(document.body.dataset.walk!==phase){
        document.body.dataset.walk=phase;
        if(s.walk.anchor)setControls(true);
      }
    }
    if(sport==='speed'){
      if(waiting&&s.launched)setControls();
      else if(flying!==!!s.air)setControls(false,false);
    }
    reading('down',Math.round(s.walk?.travel??(sport==='flight'?s.air:s.descent))+' m');
    reading('length',Math.round(s.travel)+' m');
    const [x,z]=points.at(-1);
    if(!s.walk&&(Math.hypot(x-s.x,z-s.z)>4||s.end))addPoint();
    const label=compass(s.heading);
    if(miniButton.ariaDescription!==label)miniButton.ariaDescription=label;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,360,360);
    // The map uses east +x and south +z. Rotate the world underneath
    // the rider, using the unrounded heading even across grid north.
    ctx.translate(180,180);ctx.rotate(-s.heading);
    ctx.save();ctx.scale(.37,.37);ctx.translate(-s.x,-s.z);
    ctx.globalAlpha=.81;
    ctx.drawImage(mapImage,-500,-500,7000,7000);
    ctx.globalAlpha=1;ctx.lineWidth=6;ctx.strokeStyle='#ffffffbf';
    ctx.strokeRect(area[0],area[1],area[2]-area[0],area[3]-area[1]);
    ctx.strokeStyle='#dc3619';ctx.stroke(routeInk);
    race?.map(ctx);
    ctx.restore();
    ctx.strokeStyle='#ffffffb3';ctx.lineWidth=3;ctx.stroke(marks);
    // Rotate the four points with the map while keeping letters upright.
    const nx=-149*Math.sin(s.heading),ny=-149*Math.cos(s.heading);
    ctx.setTransform(1,0,0,1,180,180);
    ctx.font='bold 36px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.strokeStyle='#101b34';ctx.lineWidth=8;ctx.lineJoin='round';
    ctx.fillStyle='white';
    ctx.strokeText('N',nx,ny);ctx.fillText('N',nx,ny);
    ctx.strokeText('E',-ny,nx);ctx.fillText('E',-ny,nx);
    ctx.strokeText('S',-nx,-ny);ctx.fillText('S',-nx,-ny);
    ctx.strokeText('W',ny,-nx);ctx.fillText('W',ny,-nx);
    for(const {to:p} of land.room.players.values()){
      const dx=p.x-s.x,dz=p.z-s.z,d=Math.hypot(dx,dz);
      ctx.save();
      ctx.rotate(Math.atan2(dx,-dz)-s.heading);
      ctx.translate(0,-Math.min(121,Math.max(45,d*.37)));
      ctx.beginPath();
      if(d>327){ctx.moveTo(0,-15);ctx.lineTo(12,10);ctx.lineTo(-12,10);ctx.closePath()}
      else ctx.arc(0,0,11,0,2*Math.PI);
      ctx.stroke();ctx.fillStyle='#39ffe1';ctx.fill();ctx.restore();
    }
    ctx.beginPath();ctx.moveTo(0,-31);ctx.lineTo(21,23);ctx.lineTo(0,14);ctx.lineTo(-21,23);ctx.closePath();
    ctx.lineJoin='round';ctx.lineWidth=11;ctx.strokeStyle='#101b34';ctx.stroke();
    ctx.fillStyle='#ff6937';ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='white';ctx.stroke();
  }
  function usePad(enabled){
    if(enabled===usingPad)return;
    usingPad=enabled;
    document.body.toggleAttribute('data-controller',enabled);
    if(mode==='ski'||mode==='paused')setControls(!!s.walk?.anchor);
  }
  for(const event of ['keydown','pointerdown'])window.addEventListener(event,()=>usePad(false),true);
  function controller(pad){
    const previous=lastPad;
    lastPad=pad;
    if(!pad){
      if(!previous)return;
      resetPad();
      usePad(false);
      return;
    }
    if(pad.active)usePad(true);
    // Menu navigation and the landing runout must not initiate movement.
    for(const key of ['turn','tuck','brake']){
      if(!pad[key])waitForRelease[key]=false;
    }
    // An opposite input releases the old direction between polls.
    if(pad.turn*waitForRelease.turn<0)waitForRelease.turn=false;
    const {press}=pad;
    if(mode!=='ski'){
      if(press.size)controllerMenu(mode,press,plannerUI);
      return;
    }
    if(press.has(2))return openRoute();
    if(press.has(3))return go();
    // A launch or resume press must be released before it can descend.
    if(press.has(0))padJump=padDescend=true;
    if(!pad.action)padDescend=false;
  }
  // Rebuild from a clean page after GPU loss. Restoring WebGL alone
  // does not restore the contents of our cached shadow and snow maps.
  let lost=false;
  el('mountain').addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    lost=true;
    race?.close();
    set('loading');
    if(about.open)about.close();
    el('loading').classList.add('failed');
    el('message').textContent='Graphics interrupted. Reload to start a new run.';
    const reload=document.createElement('button');
    reload.textContent='Reload game';
    reload.onclick=()=>location.reload();
    el('loading').append(reload);
    reload.focus();
  },{once:true});
  function frame(now){
    if(lost)return;
    requestAnimationFrame(frame);
    if(document.hidden)return;
    const before=mode,pad=poll();
    if(!race?.open)controller(pad);
    else lastPad=pad;
    if(before!==mode)return;
    if(mode==='map')return preview.frame(now);
    if(mode!=='ski')return;
    if(race?.active&&!race.tick(s,clock))return;
    simulate(now,false,pad);
  }
  function simulate(now,background,pad=null){
    const dt=clock.advance(now,time=>{
      const hits=s.objectHits;
      const input=inputs.sample(time,sport==='speed'&&!s.launched);
      input.repeatSpin=held.size>0;
      if(input.repeatSpin&&!trick&&!s.jumpHeld)spin(360);
      if(trick){input.spin=trick;input.jump=true;trick=false}
      if(pad&&!race?.open){
        if(!waitForRelease.turn)input.turn||=pad.turn;
        if(!waitForRelease.tuck)input.tuck||=pad.tuck;
        if(!waitForRelease.brake)input.brake||=pad.brake;
        input.jump||=padJump;
        input.descend||=padDescend;
        padJump=false;
      }
      if(s.transfer){
        const next=advanceTransfer(land,s,1/120);
        if(next!==s){s=next;release();setControls();return false}
        return true;
      }
      if(s.tram){stepTram(land,s,1/120);return true}
      if(!race?.active&&boardChair(land,s)){trick=false;fx.stopGulp();release()}
      if(s.chair){stepChair(land,s,1/120);return true}
      if(s.tow)stepTow(land,s,1/120);
      else if(s.parked)walkDriver(land,area,s,input,1/120);
      else if(sport==='flight'){
        const walk=s.walk,ready=walk?.anchor;
        if(!walk)stepFlight(land,area,s,input,1/120);
        // Ground contact starts a runout for either grade of landing.
        // Only stepLanding decides which outcomes permit a walk.
        if(walk||s.end)stepLanding(land,area,s,1/120,input);
        if(!walk&&s.walk)addPoint();
        if(!ready&&s.walk?.anchor){resetTouch();inputs.reset();resetPad()}
      }else if(sport==='speed')stepSpeed(land,area,s,input,1/120);
      else if(sport==='ratrac'){
        const prior=s.blade;stepRatrac(land,area,s,input,1/120);
        if(prior!==s.blade)setControls();
      }else if(sport==='sled')stepSled(land,area,s,input,1/120);
      else stepRun(land,area,s,input,1/120);
      const impact=s.objectHits!==hits||['Tree','Building','Lift tower','Lift cable','Wing contact'].includes(s.end);
      if(impact)fx.shout('ouch');
      if(brush(s))fx.shout('rustle');
      const grounded=!s.air&&!s.fall&&!s.end&&!s.tumble&&!s.launched;
      const pace=s.walk?Math.abs(s.walk.speed||0):s.v;
      if(sport!=='ratrac'&&sport!=='sled'&&grounded&&pace>1.65)s.sipReady=true;
      const beat=fx.danceBeat(s);
      const dancing=beat!==null&&!s.fall&&!s.end;
      s.dance=Math.max(0,Math.min(1,(s.dance||0)+(dancing?1:-1)/30));
      if(dancing)s.beat=beat;
      if(dancing||impact||!grounded||pace>1.25||input.jump||performance.now()-(s.saluteAt??-Infinity)<1700){
        if(s.drinkTime)fx.stopGulp();
        s.stillTime=s.drinkTime=0;
        if(impact||s.fall)s.sipReady=false;
      }else{
        s.stillTime=pace<.75?(s.stillTime||0)+1/120:0;
        if(s.sipReady&&s.stillTime>.35){s.sipReady=false;s.drinkTime=1/120}
        if(s.drinkTime){
          const previous=s.drinkTime;
          s.drinkTime+=1/120;
          if(previous<.56&&s.drinkTime>=.56)fx.shout('gulp');
          if(previous<3.48&&s.drinkTime>=3.48)shout('KeyA');
          if(s.drinkTime>=4)s.drinkTime=0;
        }
      }
      s.sip=s.drinkTime||0;
      return !s.end;
    },s,background?60000:120);
    if(background){
      if(s.end)stop();
      return;
    }
    const elapsed=(now-(s.saluteAt??-Infinity))/1000;
    const w=Math.max(0,Math.min(1,elapsed/.24,(1.7-elapsed)/.35));
    s.fist=s.fall?0:w*w*(3-2*w);
    draw(clock.present(s,land),clock.displayDt,budget(dt));hud();
    const crash=s.fall?s.fall.speed*s.landing:0;
    fx.update({...s,v:s.v+crash,lean:Math.abs(s.edge)+.8*s.skid+s.tumble},true);
    if(s.end){
      if(race?.active)race.recover();
      else stop();
    }
  }
  el('retry').onclick=go;
  el('finish').onclick=()=>{
    if(mode==='ski'&&s.walk?.anchor){s.end=s.walk.outcome;stop()}
  };
  el('resume').onclick=()=>set('ski');
  el('backToStart').onclick=el('newRun').onclick=back;
  function openRoute(){
    if(race?.active)return;
    set('route');
    plannerUI.openRoute(s,points);
  }
  function resumeRoute(){
    plannerUI.closeRoute();
    set('ski');
    el('openRoute').focus({preventScroll:true});
  }
  el('openRoute').onclick=el('miniButton').onclick=openRoute;
  el('continueRun').onclick=resumeRoute;
  el('setup').onclick=e=>{
    if(mode==='route'&&e.target===el('setup'))resumeRoute();
  };
  window.addEventListener('keydown',e=>{
    if(race?.open||mode==='map'||mode==='loading'||e.metaKey||e.ctrlKey||e.altKey)return;
    const k=e.code;
    if(mode==='route'){
      if(k==='Escape'||k==='KeyM'){
        e.preventDefault();if(!e.repeat)resumeRoute();
      }
      return;
    }
    if(k==='KeyE'&&mode==='ski'&&!e.repeat){park();return}
    if((k==='PageUp'||k==='PageDown')&&mode==='ski'&&(sport==='ski'||sport==='board')){
      e.preventDefault();if(!e.repeat){if(k==='PageUp')held.add('key');spin(k==='PageUp'?360:180)}return;
    }
    if(k==='KeyH'||k==='KeyA'){
      if(mode==='ski'){e.preventDefault();if(!e.repeat)shout(k)}
      return;
    }
    if(k==='Enter'&&e.target.closest?.('#calls button,#tools button,#miniButton,#result button'))return;
    if(k==='Space'&&(mode==='paused'||mode==='end')&&e.target.closest?.('#result button'))return;
    if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyW','KeyQ','KeyS','KeyD','Space','Escape','Enter','KeyR','KeyM'].includes(k))return;
    e.preventDefault();
    if(e.repeat)return;
    if(k==='KeyM'){if(mode==='ski')openRoute();return}
    if(k==='KeyR')go();
    else if(mode==='ski'){
      if(k==='Escape')stop();
      else inputs.change(k,true,e.timeStamp);
    }else if(mode==='paused'&&(k==='Escape'||k==='Enter'))set('ski');
    else if(mode==='end'&&k==='Escape')back();
  });
  window.addEventListener('keyup',e=>{if(mode==='ski')inputs.change(e.code,false,e.timeStamp)});
  // A hidden tab stops receiving animation frames. Keep the fixed-step
  // simulation running without drawing, and flush the last gap on return.
  let timer;
  function clearControls(){
    held.clear();trick=false;
    if(mode==='ski')release();
  }
  function backgroundTick(){
    if(!lost&&mode==='ski'&&!race?.active)simulate(performance.now(),true);
  }
  window.addEventListener('blur',clearControls);
  window.addEventListener('pagehide',clearControls);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      clearControls();
      timer??=setInterval(backgroundTick,250);
    }else if(timer!=null){
      clearInterval(timer);timer=null;
      backgroundTick();
    }
  });
  // During play the next animation frame resizes with the interpolated
  // pose. Drawing the raw state here can rewind the trail on that frame.
  window.addEventListener('resize',()=>{if(!lost&&s&&draw&&mode!=='map'&&mode!=='ski')draw(s)});
  // Paint the working menu before constructing the WebGL scene.
  requestAnimationFrame(()=>requestAnimationFrame(frame));
  if(COUNT_RUNS)count('play');
}
init().catch(error);
