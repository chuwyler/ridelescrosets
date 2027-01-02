const $=q=>document.querySelector(q);
let password='',timer,runs=[];
fetch('../pistes.json').then(r=>r.json()).then(d=>runs=d.runs).catch(()=>{});
function row(parent,values){
  const tr=parent.insertRow();
  for(const v of values)tr.insertCell().textContent=v;
  return tr;
}
const modes={ski:'Ski',board:'Snowboard',flight:'Paraglider',speed:'Speed flyer',sled:'Snowmobile',ratrac:'Ratrac',foot:'On foot'};
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Zurich',dateStyle:'medium',timeStyle:'medium'});
function duration(seconds){
  const n=Math.max(0,Math.floor(seconds));
  return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':');
}
let visits=[];
function renderVisits(){
  const query=$('#find').value.trim().toLowerCase();
  const matches=visits.filter(v=>v.name.toLowerCase().includes(query));
  const body=document.createElement('tbody');
  let total=0;
  for(const v of matches){
    total+=v.end-v.start;
    row(body,[v.name,modes[v.mode]??v.mode,clock.format(v.start*1000),clock.format(v.end*1000),duration(v.end-v.start),v.status]);
  }
  body.id='visits';
  $('#visits').replaceWith(body);
  $('#summary').textContent=matches.length+' session'+(matches.length===1?'':'s')+' · '+duration(total)+' total rider time (hh:mm:ss)';
}
$('#find').oninput=renderVisits;
async function refresh(op='list',id){
  clearTimeout(timer);
  try{
    const r=await fetch('../api/',{method:'POST',headers:{'Content-Type':'application/json','X-Ride':'1'},
      body:JSON.stringify({password,op,id}),redirect:'error',signal:AbortSignal.timeout(7000)});
    if(!r.ok)throw Error(r.status===403?'Check your admin password and data/admin.hash.':'Dashboard unavailable ('+r.status+').');
    const d=await r.json();
    visits=d.sessions??[];
    renderVisits();
    $('main').hidden=false;$('#login').hidden=true;$('#message').textContent='';
    $('#stats').textContent=d.online.length+' online · '+(d.bytes/1048576).toFixed(2)+' MB stored';
    $('tbody').replaceChildren();$('#days').replaceChildren();
    const c=$('canvas').getContext('2d'),xy=n=>(n+500)*900/7000;
    c.fillStyle='#e0edf8';c.fillRect(0,0,900,900);c.strokeStyle='#7196b9';c.lineWidth=2;
    for(const line of runs){
      c.beginPath();for(const [x,z] of line.points)c.lineTo(xy(x),xy(z));c.stroke();
    }
    for(const p of d.online){
      const tr=row($('tbody'),[p.name,modes[p.sport]??p.sport,Math.round(p.y+p.air)+' m',Math.round(p.v*3.6)+' km/h',duration(p.seen-p.since)]);
      const kick=document.createElement('button');kick.textContent='Kick';
      kick.onclick=()=>{if(confirm('Disconnect '+p.name+' for 15 minutes?'))refresh('kick',p.id)};
      tr.insertCell().append(kick);
      c.fillStyle='#c93244';c.beginPath();c.arc(xy(p.x),xy(p.z),8,0,7);c.fill();
      c.fillStyle='#122642';c.font='bold 21px system-ui';c.fillText(p.name,xy(p.x)+10,xy(p.z));
    }
    for(const [date,s] of Object.entries(d.days).reverse())row($('#days'),[date,s.sessions,(s.metres/1000).toFixed(1)+' km']);
    timer=setTimeout(()=>refresh(),4000);
  }catch(e){$('#message').textContent=e.message;$('#login').hidden=false;$('main').hidden=true}
}
$('#login').onsubmit=e=>{e.preventDefault();password=$('input').value;$('input').value='';refresh()};
$('#reset').onclick=()=>{if(confirm('Erase shared tracks, grooming and snow piles for everyone?'))refresh('reset')};
$('#logout').onclick=()=>location.reload();
