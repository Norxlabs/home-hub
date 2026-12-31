/* ===== Private lists: choose Everyone or Only me, see who can view a list, change it later ===== */
(function(){
let newPriv=false;
const cur=()=>S.lists.find(x=>x.id===UI.list);
const LOCK='<svg class="lk" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const on=()=>api===sbApi&&!!ME;

/* ---------- Data: load who owns each list and whether it is private ---------- */
const _l=sbApi.load;
sbApi.load=async function(){
 await _l.apply(this,arguments);
 try{
  const r=await sb.from('lists').select('id,private,created_by');
  const m=new Map(((r.error?[]:r.data)||[]).map(x=>[x.id,x]));
  S.lists.forEach(l=>{const x=m.get(l.id);l.priv=!!(x&&x.private);l.owner=x?x.created_by:null})
 }catch(e){}};
sbApi.addList=async function(n,priv){chk(await sb.from('lists').insert({name:n,private:!!priv}))};
sbApi.setPrivate=async function(l,v){chk(await sb.from('lists').update({private:!!v}).eq('id',l.id))};

const seg=(a,v,cur1,t)=>'<button type="button" class="'+(cur1?'on':'')+'" data-act="'+a+'" data-v="'+v+'">'+t+'</button>';
const HINT=['Everyone in your home can see and edit this list.','Only you can see this list and its items.'];

/* ---------- New list sheet ---------- */
function newSheet(){
 newPriv=false;
 sheet('<h2>New list</h2><input id="nl1" placeholder="List name, for example Groceries" enterkeyhint="done" autocomplete="off"><div class="lab">Who can see it</div><div class="mseg" id="nlv">'+seg('nlvis',0,true,'Everyone')+seg('nlvis',1,false,'Only me')+'</div><small class="csub" id="nlh">'+HINT[0]+'</small><div class="row"><button type="button" class="btn p" data-act="nlsave">Create list</button><button type="button" class="btn" data-act="close">Cancel</button></div>');
 setTimeout(()=>{const i=document.getElementById('nl1');if(i)i.focus()},60)}

/* ---------- Edit list sheet gets a Who can see it row ---------- */
function visHtml(l){
 if(l.owner&&ME&&l.owner!==ME.id)return '<small class="csub">Shared with everyone in your home. Only the person who made this list can make it private.</small>';
 return '<div class="lab">Who can see this list</div><div class="mseg">'+seg('lvset',0,!l.priv,'Everyone')+seg('lvset',1,!!l.priv,'Only me')+'</div><small class="csub">'+HINT[l.priv?1:0]+'</small>'}
const _sm=sheetManage;
sheetManage=function(l){
 _sm.apply(this,arguments);
 if(!on())return;
 const row=document.querySelector('#ov .mlist');
 if(!row||document.getElementById('lvbox'))return;
 const box=document.createElement('div');
 box.id='lvbox';box.style.cssText='display:flex;flex-direction:column;gap:8px';
 box.innerHTML=visHtml(l);
 row.parentNode.insertBefore(box,row)};

/* ---------- Lists page: lock on private tabs and a line saying who can see the list ---------- */
const _vl=viewLists;
viewLists=function(){
 let h=_vl.apply(this,arguments);
 if(!on()||!S.lists.length)return h;
 S.lists.forEach(x=>{
  if(x.priv)h=h.replace('data-act="pick" data-id="'+x.id+'">',()=>'data-act="pick" data-id="'+x.id+'">'+LOCK+' ')});
 const l=cur()||S.lists[0];
 const line='<div class="lvis">'+(l.priv?LOCK+'<span>Only you can see this list</span>':'<span>Shared with everyone in your home</span>')+'</div>';
 return h.replace('<div class="items">',()=>line+'<div class="items">')};

/* ---------- Taps ---------- */
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act;
 if(a==='addList'){
  if(!on())return;
  e.stopImmediatePropagation();e.preventDefault();newSheet()}
 else if(a==='nlvis'){
  newPriv=b.dataset.v==='1';
  document.querySelectorAll('#nlv button').forEach(x=>x.classList.toggle('on',x===b));
  const h=document.getElementById('nlh');if(h)h.textContent=HINT[newPriv?1:0]}
 else if(a==='nlsave'){
  const i=document.getElementById('nl1'),n=i?i.value.trim():'';
  if(!n){toast('Give the list a name');return}
  closeSheet();
  run(()=>api.addList(n,newPriv));
  toast(newPriv?'Private list created':'List created');
  setTimeout(()=>{const l=S.lists.filter(x=>x.name===n).pop();if(l){UI.list=l.id;render()}},1500)}
 else if(a==='lvset'){
  const l=cur();if(!l)return;
  const v=b.dataset.v==='1';
  if(!!l.priv===v)return;
  if(!v){
   sheet('<h2>Share this list?</h2><div class="csub">Everyone in your home will see "'+esc(l.name)+'" and everything on it.</div><div class="row"><button type="button" class="btn p" data-act="lvyes" data-id="'+esc(l.id)+'">Share</button><button type="button" class="btn" data-act="close">Cancel</button></div>');
   return}
  l.priv=true;closeSheet();render();
  run(()=>api.setPrivate(l,true));toast('Only you can see this list now')}
 else if(a==='lvyes'){
  const l=S.lists.find(x=>x.id===b.dataset.id);if(!l)return;
  l.priv=false;closeSheet();render();
  run(()=>api.setPrivate(l,false));toast('Shared with everyone in your home')}},true);
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target&&e.target.id==='nl1'){e.preventDefault();const b=document.querySelector('[data-act=nlsave]');if(b)b.click()}});

const st=document.createElement('style');
st.textContent='.lvis{display:flex;align-items:center;gap:6px;color:var(--mut);font-size:14px;flex:none}.lk{flex:none;vertical-align:-2px}.tabs .lk{margin-right:2px}';
document.head.appendChild(st);
})();
