/* ===== Cooking tools: a simple timer (set minutes, press Go), a keep-screen-on switch, and the New recipe sheet ===== */
(function(){
UI.tmMin=10;
const st=document.createElement('style');
st.textContent='.mawk{display:flex;align-items:center;justify-content:space-between;gap:12px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:10px 16px;min-height:60px;flex:none}'+
 '.mawk b{display:block}'+
 '.mtm{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:10px 12px;flex:none}'+
 '.mtc{display:flex;align-items:center;gap:8px}'+
 '.mtmi{width:76px;min-height:48px;padding:0;text-align:center;font-size:22px;font-weight:700}'+
 '.mtm .btn{min-height:48px}'+
 '.mscan{min-height:60px;font-size:18px;width:100%}';
document.head.appendChild(st);

/* ---------- New recipe: start from a photo, or type it in ---------- */
sheetRecipe=function(){
 const imp=CONFIG.IMPORT_URL?'<span class="ms-l">Or paste links</span><div class="row"><textarea id="f0" placeholder="Paste Half Baked Harvest or Magnolia links, one per line" style="flex:1;min-width:220px;min-height:90px"></textarea><button class="btn p" data-act="import">Import</button></div>':'';
 sheet('<h2>New recipe</h2><button type="button" class="btn p mscan" data-act="cfscan" data-id="recipe">Add from a photo or screenshot</button><small class="csub">The AI reads it, names it, and fills in the ingredients and steps. You check it before it is saved.</small>'+imp+'<span class="ms-l">Or type it in</span><input id="f1" placeholder="Recipe name"><textarea id="f2" placeholder="Ingredients, one per line"></textarea><textarea id="f3" placeholder="Steps, one per line"></textarea><div class="row"><button class="btn p" data-act="saveRecipe">Save recipe</button><button class="btn" data-act="close">Cancel</button></div>')};

/* ---------- Keep the screen on ---------- */
let wl=null,wlP=null;
const awakeOn=()=>{try{return localStorage.getItem('hubAwake')==='1'}catch(e){return false}};
const wlWant=()=>awakeOn()&&UI.tab==='meals'&&UI.msub==='recipes'&&!!UI.recipe&&!document.hidden;
function wlGet(){
 if(!('wakeLock' in navigator))return Promise.resolve(false);
 if(wl&&!wl.released)return Promise.resolve(true);
 if(wlP)return wlP;
 wlP=(async()=>{
  try{
   const s=await navigator.wakeLock.request('screen');
   if(!wlWant()){try{await s.release()}catch(e){}return false}
   wl=s;s.addEventListener('release',()=>{if(wl===s)wl=null});
   return true
  }catch(e){return false}
  finally{wlP=null}
 })();
 return wlP}
function wlDrop(){if(wl){try{wl.release()}catch(e){}wl=null}}
function wlSync(){if(wlWant())wlGet();else wlDrop()}
document.addEventListener('visibilitychange',wlSync);

/* ---------- Recipe screen: swap the old timer for the new one ---------- */
const OLD=/<div class="tmr">[\s\S]*?<span id="tm"><\/span><\/div>/;
function cookHtml(){
 const on=awakeOn()&&('wakeLock' in navigator);
 return '<div class="mawk"><div><b>Keep screen on</b><small class="csub">Stays awake while a recipe is open</small></div><button type="button" class="sw'+(on?' on':'')+'" role="switch" aria-checked="'+on+'" aria-label="Keep screen on" data-act="cfawake"></button></div>'+
  '<div class="mtm"><div class="mtc"><button type="button" class="btn sq" data-act="cftm" data-n="-1" aria-label="Less time">\u2212</button><input id="cft1" class="mtmi" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="'+UI.tmMin+'" aria-label="Minutes"><span class="csub">min</span><button type="button" class="btn sq" data-act="cftm" data-n="1" aria-label="More time">+</button></div><button type="button" class="btn p" data-act="cftmgo">Go</button><button type="button" class="btn" data-act="cftmx">Clear</button><span id="tm"></span></div>'}
const _v=viewRecipes;
viewRecipes=function(){
 const h=_v();
 if(UI.tab!=='meals'||!UI.recipe)return h;
 return h.replace(OLD,()=>cookHtml())};

const _r=render;
render=function(){_r();wlSync()};

/* ---------- Actions ---------- */
const clamp=n=>Math.max(1,Math.min(600,n));
const val=()=>{const i=document.getElementById('cft1'),n=parseInt(i&&i.value,10);return n>0?clamp(n):UI.tmMin};
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act;
 if(a==='cftm'){
  const v=val(),up=+b.dataset.n>0,s=up?(v<10?1:5):(v<=10?1:5),n=clamp(v+(up?s:-s));
  UI.tmMin=n;const i=document.getElementById('cft1');if(i)i.value=n}
 else if(a==='cftmgo'){
  const n=val();UI.tmMin=n;
  try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(err){}
  timer=Date.now()+n*6e4;tmTick();toast('Timer set for '+n+' min')}
 else if(a==='cftmx'){timer=0;tmTick()}
 else if(a==='cfawake'){
  if(!('wakeLock' in navigator))return toast('This device cannot keep the screen on from the app.',5000);
  const on=!awakeOn();
  try{localStorage.setItem('hubAwake',on?'1':'0')}catch(err){}
  render();
  if(on)wlGet().then(ok=>{if(!ok)toast('The device would not allow it. On iPhone and iPad the Home Screen app needs iOS 18.4 or newer.',7000)})}});
document.addEventListener('input',e=>{
 if(e.target.id==='cft1'){const n=parseInt(e.target.value,10);if(n>0)UI.tmMin=clamp(n)}});

/* Do not redraw the screen while the minutes box is being edited. */
const _s=sync;
sync=async function(){
 const a=document.activeElement;
 if(a&&a.id==='cft1'){try{await api.load()}catch(e){}return}
 return _s()};
})();
