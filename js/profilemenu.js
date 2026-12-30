/* ===== Profile menu (tap your initial in the top corner), redesigned to match Settings ===== */
(function(){
const P={
 gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
 user:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
 bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21a2 2 0 0 0 4 0"/>',
 refresh:'<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/>'};
const svg=n=>'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+P[n]+'</svg>';
const tile=(n,c)=>'<span class="si" style="background:'+c+'">'+svg(n)+'</span>';
const go=(id,icon,color,label)=>'<button class="sr" data-act="pmgo" data-id="'+id+'">'+tile(icon,color)+'<span class="st">'+label+'</span><span class="sc" aria-hidden="true">\u203a</span></button>';

const st=document.createElement('style');
st.textContent='.pmh{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding-top:2px}'+
 '.pmh h2{margin:8px 0 0;max-width:80%;text-align:center;overflow-wrap:anywhere}'+
 '.pmh small{color:var(--mut);max-width:80%;text-align:center;overflow-wrap:anywhere}'+
 '.sav.pma{width:76px;height:76px;font-size:32px}'+
 '.pmx{position:absolute;top:0;right:0;width:40px;min-height:40px;height:40px;border-radius:50%;font-size:22px;padding:0}'+
 '.pmf{text-align:center;color:var(--mut);font-size:13px}';
document.head.appendChild(st);

function open(){
 if(!ME)return;
 let th='auto';try{th=localStorage.getItem('hubTheme')||'auto'}catch(e){}
 const em=(SESSION&&SESSION.user&&SESSION.user.email)||'',v=($('#ver')?$('#ver').textContent:'').replace(/^Build\s*/,'');
 sheet('<div class="pmh"><button class="btn sq pmx" data-act="close" aria-label="Close">\u00d7</button><span class="sav pma" style="background:'+pcol(ME.id)+'">'+esc(initial(ME.name))+'</span><h2>'+esc(ME.name)+'</h2><small>'+esc(em)+'</small></div>'+
  '<div class="sg">'+go('','gear','#6b7a83','Settings')+go('account','user','#0f8b8d','Account')+go('notif','bell','#e5484d','Notifications')+'</div>'+
  '<div class="sg"><div class="sb"><div class="sgm">'+[['auto','Auto'],['light','Light'],['dark','Dark']].map(([k,l])=>'<button type="button" class="'+(th===k?'on':'')+'" data-act="theme" data-id="'+k+'">'+l+'</button>').join('')+'</div></div></div>'+
  '<div class="sg"><button class="sr" data-act="refreshApp">'+tile('refresh','#3b82f6')+'<span class="st">Refresh app</span></button></div>'+
  '<div class="sg"><button class="sr red ctr" data-act="signout">Sign out</button></div>'+
  (v?'<div class="pmf">Build '+esc(v)+'</div>':''))}

document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act=menu]');
 if(!b||!ME)return;
 e.stopImmediatePropagation();e.preventDefault();open()},true);

document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act;
 if(a==='pmgo'){closeSheet();UI.tab='settings';UI.sset=b.dataset.id||'';render();const m=$('#main');if(m)m.scrollTop=0}
 else if(a==='theme'){document.querySelectorAll('#ov .sgm button').forEach(x=>x.classList.toggle('on',x===b))}});
})();
