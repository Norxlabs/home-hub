/* ===== Fixes loaded just before main.js: loading indicators, chores edit/delete, sign out, login form, weather location name ===== */
(function(){
/* Loading indicators: a spinner on whichever button was tapped while it waits on the network. */
const st=document.createElement('style');
st.textContent='@keyframes hubspin{to{transform:rotate(360deg)}}'+
 '.busy{pointer-events:none;cursor:progress}'+
 '.btn.busy{opacity:.75}'+
 '.btn.busy::after{content:"";display:inline-block;width:.95em;height:.95em;margin-left:.55em;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:hubspin .7s linear infinite;vertical-align:-.15em}'+
 '[data-act].busy:not(.btn){opacity:.55}'+
 '#lge.ld{color:var(--mut)!important}'+
 '#lge.ld::before{content:"";display:inline-block;width:.95em;height:.95em;margin-right:.55em;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:hubspin .7s linear infinite;vertical-align:-.15em}';
document.head.appendChild(st);
let pending=0,cur=null,seen=false,clickAt=0,t1=0,t2=0;
const clear=()=>{if(cur){cur.classList.remove('busy');cur=null}seen=false;clearTimeout(t1);clearTimeout(t2)};
const _f=window.fetch.bind(window);
window.fetch=function(){
 pending++;
 if(cur&&!seen&&Date.now()-clickAt<1500){seen=true;cur.classList.add('busy');clearTimeout(t1);t1=setTimeout(clear,20000)}
 return _f.apply(null,arguments).finally(()=>{pending--;if(!pending&&cur&&seen){clearTimeout(t2);t2=setTimeout(()=>{if(!pending)clear()},300)}})};
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('button[data-act],button[type=submit]');
 if(!b||b.classList.contains('busy'))return;
 if(['close','tab','rback','showlogin','who','tm','tmx'].includes(b.dataset.act))return;
 clear();cur=b;clickAt=Date.now();
 if(b.dataset.act==='loc'){seen=true;b.classList.add('busy');t1=setTimeout(clear,12000)}
 else t1=setTimeout(()=>{if(!seen)clear()},1500)},true);

/* Chores: edit and delete. */
sbApi.updateChore=async function(c,f){chk(await sb.from('chores').update({title:f.title,who:f.who||''}).eq('id',c.id))};
sbApi.delChore=async function(c){chk(await sb.from('chores').delete().eq('id',c.id))};
mock.updateChore=async function(c,f){c.title=f.title;c.who=f.who||'';c.ts=Date.now();this.save()};
mock.delChore=async function(c){S.chores=S.chores.filter(x=>x!==c);this.save()};
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act,id=b.dataset.id,c=S.chores.find(x=>x.id===id);
 if(a==='editChore'){if(c)sheetChoreEdit(c)}
 else if(a==='saveChoreEdit'){const t=$('#f1').value.trim();if(t&&c){closeSheet();run(()=>api.updateChore(c,{title:t,who:pick}))}}
 else if(a==='delChoreAsk'){if(c)sheetConfirm('Delete \u201c'+c.title+'\u201d?','delChore',id)}
 else if(a==='delChore'){if(c){closeSheet();run(()=>api.delChore(c))}}});

/* Sign out: clear this device's session, then reload so nothing stale stays on screen. */
document.addEventListener('click',async e=>{
 const b=e.target.closest&&e.target.closest('[data-act=signout]');if(!b)return;
 e.stopImmediatePropagation();e.preventDefault();b.classList.add('busy');b.textContent='Signing out';
 try{await sb.auth.signOut({scope:'local'})}catch(x){}
 try{Object.keys(localStorage).filter(k=>/^sb-.*-auth-token/.test(k)).forEach(k=>localStorage.removeItem(k));localStorage.removeItem('hubSkip')}catch(x){}
 location.reload()},true);

/* Login: a real form so Keeper and other password managers can fill and save it. */
document.addEventListener('submit',e=>{if(e.target.id==='lgf'){e.preventDefault();signIn()}});
const _si=signIn;let busy=false;
signIn=async function(){
 if(busy)return;busy=true;
 const m=$('#lge'),b=$('#lgf button[type=submit]');m.classList.add('ld');b.classList.add('busy');
 try{await _si();
  if(m.textContent===''){m.textContent='Signing you in\u2026';const t0=Date.now();while(!$('#lg').hidden&&Date.now()-t0<15000)await new Promise(r=>setTimeout(r,200));m.textContent=''}}
 finally{m.classList.remove('ld');b.classList.remove('busy');busy=false}};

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
