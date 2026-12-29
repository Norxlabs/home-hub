/* ===== Avatar menu on every screen, refresh/update, consistent headers, icon buttons, and collapsible Google accounts in Settings ===== */
(function(){
const st=document.createElement('style');
st.textContent='button.av{border:0;cursor:pointer;font:inherit;font-weight:700;color:#1c2b36;width:44px;height:44px;border-radius:50%;flex:none;margin-left:auto;display:grid;place-items:center}'+
 '.foot{display:none!important}'+
 '#main>.hd{min-height:56px;align-items:center;flex:none}'+
 '.hd h1{line-height:1.15}.hd .sub{margin-top:0;line-height:1.2}'+
 '.btn.sq.ic{font-size:26px;font-weight:500;line-height:1}'+
 '@media(max-width:700px){#main>.hd h1{flex:1 1 120px}#main>.hd .btn{padding:0 12px}#main>.hd .btn.sq{width:44px;padding:0}}';
document.head.appendChild(st);

/* Tidy the address after a refresh. */
try{const q=new URLSearchParams(location.search);if(q.has('r')){q.delete('r');history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash)}}catch(e){}

/* Header buttons become icons: + to add, a pencil to edit. */
const ICONS={addEv:['+','Add event'],addChore:['+','Add chore'],addList:['+','Add list'],addRecipe:['+','Add recipe'],editList:['\u270e','Edit list']};
function icons(){
 document.querySelectorAll('#main .hd [data-act]').forEach(b=>{
  const m=ICONS[b.dataset.act];if(!m||b.dataset.ic)return;
  b.dataset.ic='1';b.textContent=m[0];b.classList.add('sq','ic');b.setAttribute('aria-label',m[1])})}
let raf=0;
new MutationObserver(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(icons)}).observe(document.body,{childList:true,subtree:true});

/* ---------- Refresh: fetch the newest code and clear saved copies (your sign-in and data stay) ---------- */
async function refreshApp(){
 toast('Updating\u2026',6000);
 try{if('serviceWorker' in navigator){const rs=await navigator.serviceWorker.getRegistrations();for(const r of rs){try{await r.update()}catch(e){}}}}catch(e){}
 try{if(window.caches){const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)))}}catch(e){}
 const u=new URL(location.href);u.searchParams.set('r',Date.now());
 location.replace(u.toString())}

/* ---------- Update prompt: notice when a newer build is published ---------- */
let nagged=false;
async function checkUpdate(){
 if(nagged||!navigator.onLine)return;
 try{
  const r=await fetch(location.pathname+'?c='+Date.now(),{cache:'no-store'});
  const t=await r.text(),m=t.match(/id="ver">([^<]+)</),cur=$('#ver')&&$('#ver').textContent;
  if(!m||!cur||m[1]===cur)return;
  nagged=true;
  const old=$('#utoast');if(old)old.remove();
  const d=document.createElement('div');d.id='utoast';d.setAttribute('role','status');
  d.innerHTML='<span>A new version is ready</span><button type="button">Update</button>';
  d.lastChild.onclick=refreshApp;
  document.body.appendChild(d)}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdate()});
setTimeout(checkUpdate,8000);setInterval(checkUpdate,6e5);

function sheetMenu(){
 const v=$('#ver')?$('#ver').textContent:'';
 sheet(`<h2>${esc(ME.name)}</h2><small style="color:var(--mut)">${esc((SESSION&&SESSION.user.email)||'')}</small><div class="row"><button class="btn p" data-act="mset">Settings</button><button class="btn" data-act="refreshApp">Refresh app</button><button class="btn" data-act="signout">Sign out</button><button class="btn" data-act="close">Close</button></div>${v?`<small style="color:var(--mut)">${esc(v)}</small>`:''}`)}

function avatar(){
 if(!ME)return;
 const hd=document.querySelector('#main .hd');if(!hd)return;
 hd.querySelectorAll('.av').forEach(x=>x.remove());
 const b=document.createElement('button');
 b.className='av';b.type='button';b.dataset.act='menu';b.style.background=pcol(ME.id);
 b.setAttribute('aria-label','Account menu');b.textContent=initial(ME.name);
 hd.appendChild(b)}

function fold(){
 if(UI.tab!=='settings')return;
 document.querySelectorAll('#main .hc').forEach(c=>{
  const d=c.querySelector('[data-act=gDisc]');if(!d||c.dataset.fold)return;
  c.dataset.fold='1';
  const id=d.dataset.id,row=c.firstElementChild,kids=[...c.children].slice(1);
  const need=!!c.querySelector('small[style*="--hi"]')||/Needs attention/.test(c.textContent);
  const open=UI.gOpen&&UI.gOpen[id]!==undefined?UI.gOpen[id]:need;
  const body=document.createElement('div');
  body.className='gbody';body.hidden=!open;body.style.cssText='display:flex;flex-direction:column;gap:8px';
  kids.slice(1).forEach(k=>body.appendChild(k));
  d.remove();
  const dw=document.createElement('div');dw.className='row';dw.appendChild(d);body.appendChild(dw);
  const t=document.createElement('button');
  t.className='btn sq';t.type='button';t.dataset.act='gfold';t.dataset.id=id;t.textContent=open?'\u25b4':'\u25be';
  t.setAttribute('aria-label','Show or hide this account');t.setAttribute('aria-expanded',String(open));
  row.appendChild(t);c.appendChild(body)})}

const _r=render;
render=function(){_r();avatar();fold();icons()};

document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act;
 if(a==='menu'&&ME)sheetMenu();
 else if(a==='refreshApp')refreshApp();
 else if(a==='mset'){closeSheet();UI.tab='settings';render()}
 else if(a==='gfold'){
  const body=b.closest('.hc').querySelector('.gbody');if(!body)return;
  UI.gOpen=UI.gOpen||{};UI.gOpen[b.dataset.id]=body.hidden;
  body.hidden=!body.hidden;b.textContent=body.hidden?'\u25be':'\u25b4';b.setAttribute('aria-expanded',String(!body.hidden))}});

avatar();icons();
})();
