/* ===== Avatar menu on every screen, consistent headers, responsive icon buttons, and collapsible Google accounts in Settings ===== */
(function(){
const st=document.createElement('style');
st.textContent='button.av{border:0;cursor:pointer;font:inherit;font-weight:700;color:#1c2b36;width:44px;height:44px;border-radius:50%;flex:none;margin-left:auto;display:grid;place-items:center}'+
 '.foot{display:none!important}'+
 '#main>.hd{min-height:56px;align-items:center;flex:none}'+
 '.hd h1{line-height:1.15}.hd .sub{margin-top:0;line-height:1.2}'+
 '.btn.ico .ic1{font-weight:600}'+
 '@media(max-width:700px){#main>.hd h1{flex:1 1 120px}#main>.hd .btn{padding:0 12px}#main>.hd .btn.sq{width:44px;padding:0}.btn.ico .lb{display:none}.btn.ico .ic1{font-size:26px;line-height:1}#main>.hd .btn.ico{width:44px;padding:0}}';
document.head.appendChild(st);

/* Header buttons: icon only on phones, icon plus word on large screens. */
const ICONS={addEv:['+','Event','Add event'],addChore:['+','Chore','Add chore'],addList:['+','List','Add list'],addRecipe:['+','Recipe','Add recipe'],editList:['\u270e','Edit','Edit list']};
function icons(){
 document.querySelectorAll('#main .hd [data-act]').forEach(b=>{
  const m=ICONS[b.dataset.act];if(!m||b.dataset.ic)return;
  b.dataset.ic='1';b.classList.add('ico');
  b.innerHTML='<span class="ic1">'+m[0]+'</span><span class="lb"> '+m[1]+'</span>';
  b.setAttribute('aria-label',m[2])})}
let raf=0;
new MutationObserver(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(icons)}).observe(document.body,{childList:true,subtree:true});

function sheetMenu(){
 sheet(`<h2>${esc(ME.name)}</h2><small style="color:var(--mut)">${esc((SESSION&&SESSION.user.email)||'')}</small><div class="row"><button class="btn p" data-act="mset">Settings</button><button class="btn" data-act="signout">Sign out</button><button class="btn" data-act="close">Close</button></div>`)}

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
 else if(a==='mset'){closeSheet();UI.tab='settings';render()}
 else if(a==='gfold'){
  const body=b.closest('.hc').querySelector('.gbody');if(!body)return;
  UI.gOpen=UI.gOpen||{};UI.gOpen[b.dataset.id]=body.hidden;
  body.hidden=!body.hidden;b.textContent=body.hidden?'\u25be':'\u25b4';b.setAttribute('aria-expanded',String(!body.hidden))}});

avatar();icons();
})();
