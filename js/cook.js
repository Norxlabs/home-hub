/* ===== Cooking tools: a simple timer, a keep-screen-on switch, and the New recipe sheet (photo, pasted image or link) ===== */
(function(){
UI.tmMin=10;
const arr=v=>Array.isArray(v)?v:[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const st=document.createElement('style');
st.textContent='.mawk{display:flex;align-items:center;justify-content:space-between;gap:12px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:10px 16px;min-height:60px;flex:none}'+
 '.mawk b{display:block}'+
 '.mtm{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:10px 12px;flex:none}'+
 '.mtc{display:flex;align-items:center;gap:8px}'+
 '.mtmi{width:76px;min-height:48px;padding:0;text-align:center;font-size:22px;font-weight:700}'+
 '.mtm .btn{min-height:48px}'+
 '#cfacts{display:flex;flex-direction:column;gap:10px}'+
 '.mnrb{display:flex;gap:8px}.mnrb .btn.p{flex:1}.mnrb input{flex:1;min-width:0}'+
 '#cfst{min-height:22px;margin:4px 0 8px;line-height:1.4;font-size:14px}';
document.head.appendChild(st);

/* ---------- New recipe: stays open while the AI reads a photo, a pasted image or a link ---------- */
let nrBusy=false,nrTok=0;
const nrOpen=()=>!!document.getElementById('cfnru');
const okAI=()=>api===sbApi&&!!ME;
function nrWork(on,msg,err){
 const a=document.getElementById('cfacts');
 if(a){a.style.opacity=on?'.5':'';a.style.pointerEvents=on?'none':''}
 const s=document.getElementById('cfst');if(!s)return;
 s.classList.toggle('warn',!!err);
 s.innerHTML=on?'<span class="mtrow"><span class="mdots"><i></i><i></i><i></i></span><span>'+esc(msg)+'</span></span>':esc(msg)}

sheetRecipe=function(){
 nrTok++;nrBusy=false;
 sheet('<h2>New recipe</h2><div id="cfacts"><div class="mnrb"><button type="button" class="btn p" data-act="cfnrimg">Photo or screenshot</button><button type="button" class="btn" data-act="cfnrpaste">Paste</button></div><div class="mnrb"><input id="cfu1" inputmode="url" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Or paste a recipe link"><button type="button" class="btn" data-act="cfnrurl">Read</button></div></div>'+
  '<div id="cfst" class="csub">The AI reads it, names it, and fills in the details below. You check everything before saving.</div><input type="hidden" id="cfnru" value="">'+
  '<input id="f1" placeholder="Recipe name" aria-label="Recipe name"><div class="add"><input id="cfm" inputmode="numeric" placeholder="Minutes"><input id="cfs" placeholder="Source"></div><textarea id="f2" placeholder="Ingredients, one per line"></textarea><textarea id="f3" placeholder="Steps, one per line"></textarea>'+
  '<div class="row"><button class="btn p" data-act="cfnrsave">Save recipe</button><button class="btn" data-act="close">Cancel</button></div>')};

function shrink(file){
 return new Promise((res,rej)=>{
  const u=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{
   const s=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');
   c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));
   c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
   res({mime:'image/jpeg',data:c.toDataURL('image/jpeg',.82).split(',')[1]})};
  im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('Could not open that image.'))};
  im.src=u})}
async function post(route,body){
 let r;
 try{r=await fetch(CONFIG.SUPABASE_URL+'/functions/v1/ai/'+route,{method:'POST',headers:{Authorization:'Bearer '+SESSION.access_token,apikey:CONFIG.SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify(body)})}
 catch(e){throw new Error('Could not reach the AI helper. Check your connection.')}
 const j=await r.json().catch(()=>null);
 if(!r.ok)throw new Error((j&&j.error)||'The AI helper could not start that (server code '+r.status+').');
 return j||{}}
async function jobRow(id){
 try{const x=await sb.from('ai_jobs').select('status,result,error,created_at').eq('id',id).maybeSingle();return x.error?null:x.data}catch(e){return null}}
async function waitJob(id){
 let miss=0;
 for(;;){
  const d=await jobRow(id);
  if(d){
   miss=0;
   if(d.status==='done')return d.result;
   if(d.status==='error')throw new Error(d.error||'The AI helper could not read that.');
   if(Date.now()-new Date(d.created_at).getTime()>240000)throw new Error('That took too long. Try again in a minute.')
  }else if(++miss>40)throw new Error('Lost contact with the server. Check your connection and try again.');
  await sleep(2000)}}
async function aiCall(route,body){const j=await post(route,body);return j.job?waitJob(j.job):j}

async function nrRun(msg,src,fn){
 if(nrBusy)return;
 if(!okAI())return toast('Sign in to use this');
 const t=nrTok;nrBusy=true;nrWork(true,msg);
 try{
  const j=await fn();
  if(t!==nrTok||!nrOpen())return;
  if(!j.found){nrWork(false,'I could not find a recipe there. Try a clearer photo or another link.',true);return}
  const v=(id,x)=>{const e=document.getElementById(id);if(e)e.value=x};
  v('f1',j.title);v('cfm',j.time||'');v('cfs',j.source||src);v('f2',arr(j.ing).join('\n'));v('f3',arr(j.steps).join('\n'));v('cfnru',j.url||'');
  nrWork(false,'Done. Check the details below, then save.')
 }catch(e){
  if(t===nrTok&&nrOpen())nrWork(false,e.message||'Could not read that.',true)
 }finally{if(t===nrTok)nrBusy=false}}
const readImage=f=>nrRun('Reading your recipe image','Photo',async()=>{const im=await shrink(f);return aiCall('recipe-image',{image:im.data,mime:im.mime})});
function readUrl(){
 const i=document.getElementById('cfu1');let u=((i&&i.value)||'').trim();
 if(!u)return toast('Paste a recipe link first');
 if(!/^https?:\/\//i.test(u))u='https://'+u;
 nrRun('Reading that page','',()=>aiCall('recipe-url',{url:u}))}
function nrText(t){
 const m=String(t||'').match(/https?:\/\/\S+/);
 if(!m)return toast('Copy an image or a recipe link first.');
 const i=document.getElementById('cfu1');if(i)i.value=m[0];
 readUrl()}
async function nrClip(){
 try{
  const items=await navigator.clipboard.read();
  for(const it of items){const ty=it.types.find(x=>/^image\//.test(x));if(ty){readImage(await it.getType(ty));return}}
  for(const it of items){if(it.types.includes('text/plain')){nrText(await(await it.getType('text/plain')).text());return}}
  toast('Nothing to paste. Copy an image or a link first.')
 }catch(e){
  try{nrText(await navigator.clipboard.readText())}
  catch(e2){toast('Could not read the clipboard. Press and hold in the link box and choose Paste.',6000)}}}
function nrPick(){
 let f=document.getElementById('cfnf');
 if(!f){f=document.createElement('input');f.type='file';f.accept='image/*';f.id='cfnf';f.hidden=true;f.addEventListener('change',()=>{const x=f.files&&f.files[0];if(x)readImage(x)});document.body.appendChild(f)}
 f.value='';f.click()}

document.addEventListener('paste',e=>{
 if(!nrOpen())return;
 const cd=e.clipboardData;if(!cd)return;
 const f=[...(cd.files||[])].find(x=>/^image\//.test(x.type));
 if(f){e.preventDefault();readImage(f);return}
 if(e.target&&e.target.id==='cfu1')setTimeout(()=>{const v=(e.target.value||'').trim();if(/^https?:\/\/\S+$/i.test(v))readUrl()},60)});
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target&&e.target.id==='cfu1'){e.preventDefault();readUrl()}});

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
  if(on)wlGet().then(ok=>{if(!ok)toast('The device would not allow it. On iPhone and iPad the Home Screen app needs iOS 18.4 or newer.',7000)})}
 else if(a==='cfnrimg')nrPick();
 else if(a==='cfnrpaste')nrClip();
 else if(a==='cfnrurl')readUrl();
 else if(a==='cfnrsave'){
  const g=id=>{const x=document.getElementById(id);return x?x.value.trim():''};
  const ln=id=>g(id).split('\n').map(x=>x.trim()).filter(Boolean);
  const title=g('f1'),steps=ln('f3');
  if(!title)return toast('Add a recipe name');
  if(!steps.length)return toast('Add at least one step');
  const url=g('cfnru'),r={title,ing:ln('f2'),steps,src:g('cfs')||'Mine',url:/^https:\/\//.test(url)?url:'',img:'',time:Math.max(0,Math.min(1440,parseInt(g('cfm'),10)||0)),fav:false,ts:Date.now()};
  closeSheet();UI.tab='meals';UI.msub='recipes';UI.recipe=null;
  run(async()=>{await api.addRecipe(r);toast('Recipe saved')})}});
document.addEventListener('input',e=>{
 if(e.target.id==='cft1'){const n=parseInt(e.target.value,10);if(n>0)UI.tmMin=clamp(n)}});

/* Do not redraw the screen while the minutes box is being edited. */
const _s=sync;
sync=async function(){
 const a=document.activeElement;
 if(a&&a.id==='cft1'){try{await api.load()}catch(e){}return}
 return _s()};
})();
