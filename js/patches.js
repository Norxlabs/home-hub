/* ===== Fixes loaded just before main.js: sign out, login form, weather location name ===== */
(function(){
/* Sign out: clear this device's session, then reload so nothing stale stays on screen. */
document.addEventListener('click',async e=>{
 const b=e.target.closest&&e.target.closest('[data-act=signout]');if(!b)return;
 e.stopImmediatePropagation();e.preventDefault();
 try{await sb.auth.signOut({scope:'local'})}catch(x){}
 try{Object.keys(localStorage).filter(k=>/^sb-.*-auth-token/.test(k)).forEach(k=>localStorage.removeItem(k));localStorage.removeItem('hubSkip')}catch(x){}
 location.reload()},true);

/* Login: a real form so Keeper and other password managers can fill and save it. */
document.addEventListener('submit',e=>{if(e.target.id==='lgf'){e.preventDefault();signIn()}});
const _si=signIn;let busy=false;
signIn=async function(){if(busy)return;busy=true;try{await _si()}finally{busy=false}};

/* Weather: look up the place name for a device location. */
async function nameLoc(){
 const L=getLoc();if(!L||L.name||CONFIG.WEATHER_DEMO)return;
 try{const r=await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude='+L.lat+'&longitude='+L.lon+'&localityLanguage=en');
  const j=await r.json(),n=[j.city||j.locality,j.principalSubdivision].filter(Boolean).join(', ');
  if(n){saveLoc(Object.assign({},L,{name:n}));if((UI.tab==='home'||UI.tab==='weather')&&!$('#ov .ov')&&!['wxc','ni','rq','nn'].includes(document.activeElement.id))render()}}
 catch(x){}}
const _lw=loadWx;loadWx=async function(){await _lw();await nameLoc()};
const _cw=cardWx;cardWx=function(){const h=_cw(),n=(getLoc()||{}).name;return n&&!CONFIG.WEATHER_DEMO?h.replace('<h3>Weather</h3>','<h3>Weather \u00b7 '+esc(n)+'</h3>'):h};
})();
