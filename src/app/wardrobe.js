const hex=/^#[a-f0-9]{6}$/i;
export function wardrobe(land,invalidate){
  const field=id=>document.getElementById(id);
  const nickname=field('nickname'),hat=field('redHat');
  const colors=['coat','pants','helmetColor'];
  const presets=[...document.querySelectorAll('#jackets input')];
  const key='crosetsRider';
  let saved={};
  try{
    const cookie=document.cookie.split('; ').find(c=>c.startsWith(key+'='));
    if(cookie)saved=JSON.parse(decodeURIComponent(cookie.slice(key.length+1)))||{};
  }catch{}
  if(typeof saved.name==='string')nickname.value=saved.name.slice(0,20);
  else try{nickname.value=localStorage.rideName||''}catch{}
  // Separate the hues and vary brightness so the silhouette stays readable.
  const hue=Math.random()*360;
  const swatch=(h,v,s)=>'#'+[0,4,2].map(n=>{
    const k=(n+h/60)%6;
    return Math.round(255*v*(1-s*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0');
  }).join('');
  const random=[swatch(hue,.72+.28*Math.random(),.62+.35*Math.random()),
    swatch(hue+100+160*Math.random(),.27+.37*Math.random(),.35+.6*Math.random()),
    swatch(hue+45+270*Math.random(),Math.random()<.5?.25:.98,.18+.75*Math.random())];
  colors.forEach((id,i)=>field(id).value=hex.test(saved[id])?saved[id]:random[i]);
  hat.checked=saved.hat===true;
  function save(){
    const look={hat:hat.checked};
    for(const id of colors)look[id]=field(id).value;
    for(const radio of presets)radio.checked=radio.style.getPropertyValue('--swatch').trim()===look.coat;
    land.look=look;
    try{
      const value=encodeURIComponent(JSON.stringify({...look,name:nickname.value.trim()}));
      document.cookie=key+'='+value+'; Path='+location.pathname.replace(/[^/]*$/,'')+'; Max-Age=31536000; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');
    }catch{}
    invalidate();
  }
  for(const radio of presets)radio.addEventListener('change',()=>{
    field('coat').value=radio.style.getPropertyValue('--swatch').trim();save();
  });
  for(const id of [...colors,'redHat','nickname'])field(id).addEventListener('input',save);
  save();
}
