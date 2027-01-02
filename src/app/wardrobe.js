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
  for(const id of colors)if(hex.test(saved[id]))field(id).value=saved[id];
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
